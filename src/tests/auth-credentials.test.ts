import { hash } from "bcryptjs";
import { afterAll, describe, expect, it } from "vitest";
import { authenticate } from "@/lib/auth/credentials";
import { db } from "@/lib/db";

const tempEmails: string[] = [];

afterAll(async () => {
  if (tempEmails.length > 0) {
    await db.user.deleteMany({ where: { email: { in: tempEmails } } });
  }
  await db.$disconnect();
});

describe("credentials authentication", () => {
  it("authenticates an active seeded user with matching password", async () => {
    const password = process.env.SEED_PASSWORD!;
    const user = await authenticate({
      email: "  PEMINJAM1@kampus.ac.id ",
      password,
    });
    expect(user).toMatchObject({
      email: "peminjam1@kampus.ac.id",
      role: "BORROWER",
    });
  });

  it("rejects wrong password or malformed payload", async () => {
    expect(
      await authenticate({
        email: "peminjam1@kampus.ac.id",
        password: "wrong-password",
      }),
    ).toBeNull();
    expect(
      await authenticate({
        email: "not-an-email",
        password: "anything",
      }),
    ).toBeNull();
  });

  it("rejects inactive user accounts", async () => {
    const email = `nonaktif-${Date.now()}@kampus.ac.id`;
    tempEmails.push(email);
    const passwordHash = await hash("password-uji-1234", 10);
    await db.user.create({
      data: {
        name: "Pengguna Nonaktif",
        email,
        role: "BORROWER",
        isActive: false,
        passwordHash,
      },
    });

    expect(
      await authenticate({ email, password: "password-uji-1234" }),
    ).toBeNull();
  });

  it("enforces ALLOWED_EMAIL_DOMAINS when configured", async () => {
    const prev = process.env.ALLOWED_EMAIL_DOMAINS;
    process.env.ALLOWED_EMAIL_DOMAINS = "kampus.ac.id";
    try {
      const email = `luar-${Date.now()}@gmail.com`;
      tempEmails.push(email);
      const passwordHash = await hash("password-uji-1234", 10);
      await db.user.create({
        data: {
          name: "Pengguna Luar",
          email,
          role: "BORROWER",
          isActive: true,
          passwordHash,
        },
      });
      expect(
        await authenticate({ email, password: "password-uji-1234" }),
      ).toBeNull();
    } finally {
      if (prev === undefined) delete process.env.ALLOWED_EMAIL_DOMAINS;
      else process.env.ALLOWED_EMAIL_DOMAINS = prev;
    }
  });
});
