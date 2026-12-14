import { expect, test } from "@playwright/test";

const seedPassword = process.env.SEED_PASSWORD;
if (!seedPassword) {
  throw new Error("SEED_PASSWORD wajib diatur untuk menjalankan tes E2E.");
}

async function loginAs(
  page: import("@playwright/test").Page,
  email: string,
  password: string,
) {
  await page.goto("/login");
  await page.getByLabel("Email kampus").fill(email);
  await page.getByLabel("Kata sandi").fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(/\/katalog/);
}

test.describe("Autentikasi dan RBAC per peran", () => {
  test("mengalihkan pengguna belum masuk ke halaman login dan menolak kredensial salah", async ({
    page,
  }) => {
    await page.goto("/katalog");
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel("Email kampus").fill("peminjam1@paramadina.ac.id");
    await page.getByLabel("Kata sandi").fill("kata-sandi-salah");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(page.locator("form [role='alert']")).toContainText(
      "Email atau kata sandi tidak sesuai, atau akun tidak aktif.",
    );
  });

  test("menampilkan dan menyembunyikan sandi serta tombol kembali ke beranda", async ({
    page,
  }) => {
    await page.goto("/login");
    const password = page.getByLabel("Kata sandi");
    await expect(password).toHaveAttribute("type", "password");

    await page.getByRole("button", { name: "Tampilkan sandi" }).click();
    await expect(password).toHaveAttribute("type", "text");

    await page.getByRole("button", { name: "Sembunyikan sandi" }).click();
    await expect(password).toHaveAttribute("type", "password");

    await page.getByRole("link", { name: "Kembali ke beranda" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  const roleCases = [
    {
      email: "peminjam1@paramadina.ac.id",
      roleLabel: "Peminjam",
      allowedLinks: ["Katalog", "Ajukan Pinjaman", "Peminjaman Saya"],
      forbiddenLinks: [
        "Ringkasan Peminjaman",
        "Persetujuan",
        "Serah Terima",
        "Kelola Barang",
        "Administrasi",
      ],
      forbiddenRoutes: [
        "/dashboard",
        "/persetujuan",
        "/petugas",
        "/barang",
        "/admin",
      ],
    },
    {
      email: "petugas@paramadina.ac.id",
      roleLabel: "Petugas",
      allowedLinks: [
        "Katalog",
        "Ajukan Pinjaman",
        "Peminjaman Saya",
        "Ringkasan Peminjaman",
        "Persetujuan",
        "Serah Terima",
        "Kelola Barang",
      ],
      forbiddenLinks: ["Administrasi"],
      forbiddenRoutes: ["/admin"],
    },
    {
      email: "admin@paramadina.ac.id",
      roleLabel: "Admin",
      allowedLinks: [
        "Katalog",
        "Ajukan Pinjaman",
        "Peminjaman Saya",
        "Ringkasan Peminjaman",
        "Persetujuan",
        "Serah Terima",
        "Kelola Barang",
        "Administrasi",
      ],
      forbiddenLinks: [],
      forbiddenRoutes: [],
    },
  ];

  for (const roleCase of roleCases) {
    test(`login peran ${roleCase.roleLabel} menampilkan menu dan batasan akses yang sesuai`, async ({
      page,
    }) => {
      await loginAs(page, roleCase.email, seedPassword);

      const desktopNav = page.getByRole("navigation", { name: "Menu utama" });
      for (const linkText of roleCase.allowedLinks) {
        await expect(
          desktopNav.getByRole("link", { name: linkText }),
        ).toBeVisible();
      }
      for (const linkText of roleCase.forbiddenLinks) {
        await expect(
          desktopNav.getByRole("link", { name: linkText }),
        ).toHaveCount(0);
      }

      for (const route of roleCase.forbiddenRoutes) {
        await page.goto(route);
        await expect(page).toHaveURL(/\/akses-ditolak/);
      }

      await page.goto("/katalog");
      await page.getByRole("button", { name: "Keluar" }).first().click();
      await expect(page).toHaveURL(/\/login/);

      await page.goto("/katalog");
      await expect(page).toHaveURL(/\/login/);
    });
  }
});
