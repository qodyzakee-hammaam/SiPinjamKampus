import { afterAll, expect, it } from "vitest";
import { compare } from "bcryptjs";
import { db } from "../lib/db";

afterAll(() => db.$disconnect());

it("provides the four campus roles and a usable hashed seed password", async () => {
  const users = await db.user.findMany({
    where: {
      email: {
        in: [
          "admin",
          "penyetuju",
          "petugas",
          "peminjam1",
          "peminjam2",
          "peminjam3",
        ].map((name) => `${name}@paramadina.ac.id`),
      },
    },
  });
  expect(users.map((user) => user.role).sort()).toEqual([
    "ADMIN",
    "APPROVER",
    "BORROWER",
    "BORROWER",
    "BORROWER",
    "OFFICER",
  ]);
  expect(
    await compare(process.env.SEED_PASSWORD!, users[0].passwordHash!),
  ).toBe(true);
});

it("loads the specified category rules and fifteen example items", async () => {
  const categories = await db.category.findMany({
    where: {
      name: {
        in: [
          "Audio/Visual",
          "Elektronik",
          "Peralatan Umum",
          "Perlengkapan Acara",
        ],
      },
    },
    orderBy: { name: "asc" },
  });
  expect(
    categories.map((c) => [
      c.name,
      c.maxDurationDays,
      c.maxQuantity,
      c.requiresApproval,
      c.requiresDocument,
    ]),
  ).toEqual([
    ["Audio/Visual", 3, 3, true, true],
    ["Elektronik", 3, 2, true, true],
    ["Peralatan Umum", 2, 5, true, false],
    ["Perlengkapan Acara", 5, 20, true, false],
  ]);
  expect(await db.item.count({ where: { id: { startsWith: "seed-" } } })).toBe(
    15,
  );
});
