import { hash } from "bcryptjs";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { authenticate } from "@/lib/auth/credentials";
import { db } from "@/lib/db";
import * as rateLimit from "@/lib/rate-limit";

const tempEmails: string[] = [];
const request = new Request("http://localhost/api/auth/callback/credentials", {
  headers: { "x-forwarded-for": "203.0.113.7" },
});

afterEach(() => vi.restoreAllMocks());

afterAll(async () => {
  if (tempEmails.length > 0) {
    await db.user.deleteMany({ where: { email: { in: tempEmails } } });
  }
  await db.$disconnect();
});

describe("credentials authentication", () => {
  it("authenticates an active seeded user with matching password", async () => {
    const password = process.env.SEED_PASSWORD!;
    const user = await authenticate(
      { email: "  PEMINJAM1@paramadina.ac.id ", password },
      request,
    );
    expect(user).toMatchObject({
      email: "peminjam1@paramadina.ac.id",
      role: "BORROWER",
    });
  });

  it("refuses valid credentials once the account or IP budget is exhausted", async () => {
    const check = vi
      .spyOn(rateLimit, "isRateLimited")
      .mockResolvedValueOnce(true);
    const input = {
      email: "  PEMINJAM1@paramadina.ac.id ",
      password: process.env.SEED_PASSWORD!,
    };
    await expect(authenticate(input, request)).rejects.toMatchObject({
      code: "rate_limited",
    });
    expect(check).toHaveBeenCalledWith(
      "login-email",
      "peminjam1@paramadina.ac.id",
      10,
    );
    check.mockClear().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    await expect(authenticate(input, request)).rejects.toMatchObject({
      code: "rate_limited",
    });
    expect(check).toHaveBeenCalledWith("login-ip", "203.0.113.7", 60);
  });

  it("rejects wrong password or malformed payload", async () => {
    expect(
      await authenticate(
        { email: "peminjam1@paramadina.ac.id", password: "wrong-password" },
        request,
      ),
    ).toBeNull();
    expect(
      await authenticate(
        { email: "not-an-email", password: "anything" },
        request,
      ),
    ).toBeNull();
  });

  it("rejects inactive user accounts", async () => {
    const email = `nonaktif-${Date.now()}@paramadina.ac.id`;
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
      await authenticate({ email, password: "password-uji-1234" }, request),
    ).toBeNull();
  });

  it("enforces ALLOWED_EMAIL_DOMAINS when configured", async () => {
    const prev = process.env.ALLOWED_EMAIL_DOMAINS;
    process.env.ALLOWED_EMAIL_DOMAINS = "paramadina.ac.id";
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
        await authenticate({ email, password: "password-uji-1234" }, request),
      ).toBeNull();
    } finally {
      if (prev === undefined) delete process.env.ALLOWED_EMAIL_DOMAINS;
      else process.env.ALLOWED_EMAIL_DOMAINS = prev;
    }
  });
});
