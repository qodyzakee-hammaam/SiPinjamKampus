import { hash } from "bcryptjs";
import { db } from "../src/lib/db";

const categories = [
  {
    name: "Elektronik",
    days: 3,
    limit: 2,
    approval: true,
    items: ["Laptop", "Kamera", "Tablet", "Pengisi daya laptop"],
  },
  {
    name: "Audio/Visual",
    days: 3,
    limit: 3,
    approval: true,
    items: ["Proyektor", "Layar proyektor", "Pengeras suara", "Mikrofon"],
  },
  {
    name: "Perlengkapan Acara",
    days: 5,
    limit: 20,
    approval: false,
    items: ["Kursi lipat", "Meja lipat", "Tenda", "Papan acara"],
  },
  {
    name: "Peralatan Umum",
    days: 2,
    limit: 5,
    approval: false,
    items: ["Kabel roll", "Tangga lipat", "Troli"],
  },
];

async function seed() {
  const password = process.env.SEED_PASSWORD;
  if (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL_ENV === "production"
  ) {
    throw new Error("Seed contoh tidak diizinkan di Production.");
  }
  if (!password || password.length < 12) {
    throw new Error("Isi SEED_PASSWORD dengan minimal 12 karakter.");
  }
  const passwordHash = await hash(password, 12);
  await db.$transaction(async (tx) => {
    const users = [
      ["admin", "ADMIN"],
      ["petugas", "OFFICER"],
      ["penyetuju", "APPROVER"],
      ["peminjam1", "BORROWER"],
      ["peminjam2", "BORROWER"],
      ["peminjam3", "BORROWER"],
    ] as const;
    for (const [name, role] of users) {
      const email = `${name}@kampus.ac.id`;
      await tx.user.upsert({
        where: { email },
        create: { name, email, role, passwordHash },
        update: {},
      });
    }
    for (const { name, days, limit, approval, items } of categories) {
      const category = await tx.category.upsert({
        where: { name },
        update: {},
        create: {
          name,
          maxDurationDays: days,
          maxQuantity: limit,
          requiresApproval: approval,
          requiresDocument: approval,
        },
      });
      for (const item of items) {
        const id = `seed-${item.toLowerCase().replaceAll(" ", "-")}`;
        await tx.item.upsert({
          where: { id },
          update: {},
          create: {
            id,
            name: item,
            categoryId: category.id,
            totalStock: limit,
            location: "Gudang fasilitas kampus",
          },
        });
      }
    }
  });
}

seed()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
