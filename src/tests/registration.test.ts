import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { registerUser } from "@/server/services/user-service";

const tempEmails: string[] = [];

afterAll(async () => {
  if (tempEmails.length > 0) {
    await db.user.deleteMany({ where: { email: { in: tempEmails } } });
  }
  await db.$disconnect();
});

describe("self registration", () => {
  it("creates an active borrower account with a hashed password", async () => {
    const email = `pendaftar-${Date.now()}@paramadina.ac.id`;
    tempEmails.push(email);

    const created = await registerUser({
      name: "Pendaftar Baru",
      email,
      password: "password-aman-1234",
      confirmPassword: "password-aman-1234",
    });

    expect(created).toMatchObject({
      email,
      role: "BORROWER",
      isActive: true,
    });
    const stored = await db.user.findUniqueOrThrow({ where: { email } });
    expect(stored.passwordHash).not.toBe("password-aman-1234");

    const audit = await db.auditLog.findFirst({
      where: { entity: "User", entityId: created.id },
    });
    expect(audit?.action).toBe("USER_CREATED");
    expect(audit?.actorId).toBeNull();
  });

  it("rejects a duplicate email and a password confirmation mismatch", async () => {
    await expect(
      registerUser({
        name: "Peminjam Satu",
        email: "peminjam1@paramadina.ac.id",
        password: "password-aman-1234",
        confirmPassword: "password-aman-1234",
      }),
    ).rejects.toMatchObject({ code: "EMAIL_EXISTS", status: 409 });

    await expect(
      registerUser({
        name: "Pendaftar Baru",
        email: `beda-${Date.now()}@paramadina.ac.id`,
        password: "password-aman-1234",
        confirmPassword: "password-aman-5678",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
