import { compare } from "bcryptjs";
import { z } from "zod";
import { db } from "../db";

const credentials = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(1).max(1024),
});

export async function authenticate(input: unknown) {
  const parsed = credentials.safeParse(input);
  if (!parsed.success) return null;
  const { email, password } = parsed.data;
  const domains = (process.env.ALLOWED_EMAIL_DOMAINS ?? "")
    .toLowerCase()
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (domains.length && !domains.includes(email.split("@")[1])) return null;
  const user = await db.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      passwordHash: true,
      isActive: true,
    },
  });
  if (
    !user?.isActive ||
    !user.passwordHash ||
    !(await compare(password, user.passwordHash))
  )
    return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
