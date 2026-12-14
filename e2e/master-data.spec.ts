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

test.describe("Fase 2 — Master Data", () => {
  test("admin mengelola kategori dan pengguna melalui UI", async ({ page }) => {
    const suffix = Date.now();
    const categoryName = `Kategori E2E ${suffix}`;
    const userEmail = `e2e-user-${suffix}@paramadina.ac.id`;

    await loginAs(page, "admin@paramadina.ac.id", seedPassword);
    await page.goto("/admin");

    await page.getByRole("button", { name: "Tambah Kategori" }).click();
    await page.getByLabel("Nama kategori").fill(categoryName);
    await page.getByLabel("Maksimal durasi (hari)").fill("4");
    await page.getByLabel("Maksimal jumlah (unit)").fill("6");
    await page.getByRole("button", { name: "Simpan Kategori" }).click();

    await expect(page.getByText(categoryName)).toBeVisible();

    await page.getByRole("tab", { name: /Pengguna/ }).click();
    await page.getByRole("button", { name: "Tambah Pengguna" }).click();
    await page.getByLabel("Nama lengkap").fill(`User E2E ${suffix}`);
    await page.getByLabel("Email kampus").fill(userEmail);
    await page.getByLabel("Kata sandi awal").fill("password-aman-1234");
    await page.getByRole("button", { name: "Simpan Pengguna" }).click();

    await expect(page.getByText(userEmail)).toBeVisible();
    const userRow = page.locator("tr", { hasText: userEmail }).first();
    await userRow.getByRole("button", { name: "Ubah" }).click();
    await expect(
      userRow.locator("xpath=following-sibling::tr[1]"),
    ).toContainText(`Ubah Pengguna: User E2E ${suffix}`);
    await page.getByRole("button", { name: "Batal" }).click();

    // Cleanup temporary category so seed stays tidy
    await page.getByRole("tab", { name: /Kategori & Aturan/ }).click();
    const catRow = page.locator("tr", { hasText: categoryName }).first();
    await catRow.getByRole("button", { name: "Ubah" }).click();
    await expect(
      catRow.locator("xpath=following-sibling::tr[1]"),
    ).toContainText(`Ubah Kategori: ${categoryName}`);
    await page.getByRole("button", { name: "Batal" }).click();
    await catRow.getByRole("button", { name: "Hapus" }).click();
    await expect(page.locator("tr", { hasText: categoryName })).toHaveCount(0);

    await page.getByRole("tab", { name: /Log Audit Terbaru/ }).click();
    await page.getByRole("button", { name: "Hapus Log Audit" }).click();
    await expect(
      page.getByText(/Hapus seluruh log audit lebih lama dari 30 hari/),
    ).toBeVisible();
    await page.getByRole("button", { name: "Ya, Hapus Log" }).click();
    await expect(
      page
        .getByText(/log audit/i)
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
  });

  test("petugas membuat barang dengan foto, menyesuaikan stok rusak, dan menghapusnya", async ({
    page,
  }) => {
    const suffix = Date.now();
    const itemName = `Barang E2E ${suffix}`;
    const tinyPng = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    );

    await loginAs(page, "petugas@paramadina.ac.id", seedPassword);
    await page.goto("/barang");

    await page.getByRole("button", { name: "Tambah Barang" }).click();
    await page.getByLabel("Nama barang").fill(itemName);
    await page.getByLabel("Total stok").fill("5");
    await page.getByLabel("Stok rusak / perbaikan").fill("1");
    await page.locator("#item-photo-upload").setInputFiles({
      name: "foto-uji.png",
      mimeType: "image/png",
      buffer: tinyPng,
    });
    await expect(page.getByText(/\/api\/uploads\/items\//)).toBeVisible();
    await page.getByRole("button", { name: "Simpan Barang" }).click();

    const row = page.locator("tr", { hasText: itemName }).first();
    await expect(row).toBeVisible();
    await expect(row).toContainText("4 / 5 total");

    await row.getByRole("button", { name: "Stok" }).click();
    await page.getByLabel("Jumlah tidak tersedia").fill("2");
    await page
      .getByLabel("Alasan penyesuaian")
      .fill("Satu unit sedang diservis");
    await page.getByRole("button", { name: "Simpan Penyesuaian" }).click();

    await expect(row).toContainText("3 / 5 total (2 rusak)");

    await row.getByRole("button", { name: "Ubah" }).click();
    await expect(row.locator("xpath=following-sibling::tr[1]")).toContainText(
      `Ubah Barang: ${itemName}`,
    );
    await page.getByRole("button", { name: "Batal" }).click();
    await expect(
      page.getByRole("heading", { name: `Ubah Barang: ${itemName}` }),
    ).toHaveCount(0);

    await row.getByRole("button", { name: "Hapus" }).click();
    await expect(page.locator("tr", { hasText: itemName })).toHaveCount(0);
  });
});
