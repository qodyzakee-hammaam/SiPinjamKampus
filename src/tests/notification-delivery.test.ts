import { randomUUID } from "node:crypto";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from "vitest";
import { db } from "@/lib/db";
import { deliverNotification } from "@/server/services/notification-delivery";

const smtp = vi.hoisted(() => vi.fn());
vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ sendMail: smtp }) },
}));
const email = `notification-${randomUUID()}@example.test`;
let userId: string;
let id: string;
const message = "Pengajuan PJM-20261211-0001 diterima untuk <Acara>.";

beforeAll(async () => {
  userId = (await db.user.create({ data: { email, name: "Rina" } })).id;
});

beforeEach(async () => {
  vi.stubEnv("MAIL_DRIVER", "smtp");
  vi.stubEnv("VERCEL_ENV", "development");
  vi.stubEnv("MAIL_FROM", "SiPinjam <no-reply@example.test>");
  smtp.mockReset().mockResolvedValue({ accepted: [email] });
  id = (
    await db.notification.create({
      data: { userId, type: "LOAN_SUBMITTED", message },
    })
  ).id;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(async () => {
  if (userId) {
    await db.notification.deleteMany({ where: { userId } });
    await db.user.delete({ where: { id: userId } });
  }
  await db.$disconnect();
});

async function sentAt() {
  return (await db.notification.findUniqueOrThrow({ where: { id } })).sentAt;
}

it("delivers once for concurrent callers and renders escaped Indonesian HTML and plain text", async () => {
  await Promise.all([deliverNotification(id), deliverNotification(id)]);
  expect(smtp).toHaveBeenCalledTimes(1);
  expect(smtp.mock.calls[0][0]).toMatchObject({
    to: email,
    html: expect.stringContaining("&lt;Acara&gt;"),
    text: expect.stringContaining(message),
  });
  expect(await sentAt()).toBeInstanceOf(Date);
});

it("suppresses preview delivery without marking the notification sent", async () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  await deliverNotification(id);
  expect(smtp).not.toHaveBeenCalled();
  expect(await sentAt()).toBeNull();
});

it("leaves Resend rejection retryable and sends with the same idempotency key on retry", async () => {
  vi.stubEnv("MAIL_DRIVER", "resend");
  vi.stubEnv("RESEND_API_KEY", "test-key");
  const fetchMail = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ message: "Unavailable" }, { status: 503 }),
    )
    .mockResolvedValueOnce(Response.json({ id: "accepted" }));
  vi.stubGlobal("fetch", fetchMail);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  await deliverNotification(id);
  expect(await sentAt()).toBeNull();
  await deliverNotification(id);
  expect(await sentAt()).toBeInstanceOf(Date);
  expect(fetchMail).toHaveBeenCalledTimes(2);
  for (const [, options] of fetchMail.mock.calls) {
    expect(new Headers(options.headers).get("Idempotency-Key")).toContain(id);
  }
});
