import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";
import { GET } from "@/app/api/cron/daily/route";

const schema = `cron_${randomUUID().replaceAll("-", "")}`;
const connectionString = process.env.DATABASE_URL;
const sql = new Client({ connectionString });
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString }, { schema }),
});
vi.mock("@/lib/db", () => ({
  get db() {
    return db;
  },
}));
const smtp = vi.hoisted(() => vi.fn());
vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ sendMail: smtp }) },
}));

function request(secret?: string) {
  return GET(
    new Request("http://localhost/api/cron/daily", {
      headers: secret ? { Authorization: `Bearer ${secret}` } : {},
    }),
  );
}

beforeAll(async () => {
  // Cron scans every loan; keep its fixtures away from development data and other suites.
  await sql.connect();
  await sql.query(`CREATE SCHEMA "${schema}"`);
  await sql.query(`SET search_path TO "${schema}"`);
  for (const dir of (
    await readdir("prisma/migrations", { withFileTypes: true })
  ).sort((a, b) => a.name.localeCompare(b.name))) {
    if (dir.isDirectory())
      await sql.query(
        await readFile(`prisma/migrations/${dir.name}/migration.sql`, "utf8"),
      );
  }
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
afterAll(async () => {
  await db.$disconnect();
  await sql.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  await sql.end();
});

it("rejects missing, incorrect, or unconfigured credentials", async () => {
  vi.stubEnv("CRON_SECRET", "test");
  expect((await request()).status).toBe(401);
  expect((await request("wrong")).status).toBe(401);
  vi.stubEnv("CRON_SECRET", undefined);
  expect((await request("undefined")).status).toBe(401);
});

it("handles concurrent runs, Jakarta calendar reminders, transitions and mail retry", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-12T17:01:00Z")); // 00:01 WIB, December 13
  vi.stubEnv("CRON_SECRET", "test");
  vi.stubEnv("NO_SHOW_HOURS", "2");
  vi.stubEnv("VERCEL_ENV", "development");
  vi.stubEnv("MAIL_DRIVER", "smtp");
  vi.stubEnv("MAIL_FROM", "test@example.test");
  const { id: borrowerId } = await db.user.create({
    data: { name: "Rina", email: "rina@example.test" },
  });
  const dueAt = new Date("2026-12-13T17:00:00Z");
  const base = { borrowerId, purpose: "Test", dueAt, pickupAt: new Date() };
  await db.loan.createMany({
    data: [
      {
        ...base,
        code: "pickup",
        status: "APPROVED",
        pickupAt: dueAt,
        dueAt: new Date(+dueAt + 3600000),
      },
      { ...base, code: "return", status: "CHECKED_OUT" },
      {
        ...base,
        code: "late",
        status: "CHECKED_OUT",
        dueAt: new Date(Date.now() - 1),
      },
      {
        ...base,
        code: "absent",
        status: "APPROVED",
        pickupAt: new Date(Date.now() - 7200001),
      },
      {
        ...base,
        code: "boundary",
        status: "APPROVED",
        pickupAt: new Date(Date.now() - 7200000),
      },
    ],
  });
  const pending = await db.notification.create({
    data: {
      userId: borrowerId,
      type: "LOAN_SUBMITTED",
      message: "Pengajuan diterima.",
    },
  });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  smtp.mockImplementation(async ({ messageId }) => {
    if (messageId.includes(pending.id)) throw new Error("offline");
  });
  expect(
    (await Promise.all([request("test"), request("test")])).map(
      (r) => r.status,
    ),
  ).toEqual([200, 200]);
  expect(await db.notification.count()).toBe(5);
  expect(await db.notification.count({ where: { sentAt: null } })).toBe(1);
  expect(await db.auditLog.count()).toBe(2);
  expect(
    (await db.loan.findUniqueOrThrow({ where: { code: "late" } })).status,
  ).toBe("OVERDUE");
  expect(
    (await db.loan.findUniqueOrThrow({ where: { code: "absent" } })).status,
  ).toBe("CANCELLED");
  expect(
    (await db.loan.findUniqueOrThrow({ where: { code: "boundary" } })).status,
  ).toBe("APPROVED");
  const successful = smtp.mock.calls.filter(
    ([mail]) => !mail.messageId.includes(pending.id),
  );
  expect(successful).toHaveLength(4);
  expect(new Set(successful.map(([mail]) => mail.messageId)).size).toBe(4);
  smtp.mockResolvedValue({});
  vi.setSystemTime(dueAt);
  await request("test");
  await request("test");
  expect(
    await db.notification.count({ where: { type: "RETURN_REMINDER" } }),
  ).toBe(2);
  expect(await db.notification.count({ where: { sentAt: null } })).toBe(0);
});

it("continues past the first loan batch and does not deliver mail from Preview", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-02T01:00:00Z"));
  vi.stubEnv("CRON_SECRET", "test");
  vi.stubEnv("VERCEL_ENV", "preview");
  const { id: borrowerId } = await db.user.create({
    data: { name: "Petra", email: "petra@example.test" },
  });
  await db.loan.createMany({
    data: Array.from({ length: 30 }, (_, i) => ({
      code: `batch-${i}`,
      borrowerId,
      purpose: "Acara",
      pickupAt: new Date("2027-01-03T01:00:00Z"),
      dueAt: new Date("2027-01-04T01:00:00Z"),
      status: "APPROVED" as const,
    })),
  });
  await request("test");
  await request("test");
  const where = { userId: borrowerId, type: "PICKUP_REMINDER" };
  expect(await db.notification.count({ where })).toBe(30);
  expect(
    await db.notification.count({ where: { ...where, sentAt: null } }),
  ).toBe(30);
});
