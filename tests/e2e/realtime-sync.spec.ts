import { expect, test, type Page } from "@playwright/test";

const seedPassword = process.env.SEED_PASSWORD;
if (!seedPassword) {
  throw new Error("SEED_PASSWORD wajib diatur untuk menjalankan tes E2E.");
}

async function loginAs(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email kampus").fill(email);
  await page.getByLabel("Kata sandi").fill(seedPassword!);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(/\/katalog/);
}

test("perubahan CRUD admin muncul otomatis di katalog peminjam tanpa refresh manual", async ({
  browser,
  baseURL,
}) => {
  const itemName = `Barang Realtime ${Date.now()}`;
  const borrowerCtx = await browser.newContext({ baseURL });
  const adminCtx = await browser.newContext({ baseURL });
  const borrowerPage = await borrowerCtx.newPage();
  const adminPage = await adminCtx.newPage();

  try {
    await loginAs(borrowerPage, "peminjam1@paramadina.ac.id");
    await expect(
      borrowerPage.getByRole("link", { name: itemName, exact: true }),
    ).toHaveCount(0);

    await loginAs(adminPage, "admin@paramadina.ac.id");
    await adminPage.goto("/barang");
    await adminPage.getByRole("button", { name: "Tambah Barang" }).click();
    await adminPage.getByLabel("Nama barang").fill(itemName);
    await adminPage.getByLabel("Total stok").fill("2");
    await adminPage.getByRole("button", { name: "Simpan Barang" }).click();
    await expect(
      adminPage.locator("tr", { hasText: itemName }).first(),
    ).toBeVisible();

    // Borrower never reloads manually — RealtimeSync updates the catalog automatically.
    await expect(
      borrowerPage.getByRole("link", { name: itemName, exact: true }),
    ).toBeVisible({ timeout: 12_000 });

    // Cleanup temporary item and confirm automatic removal on borrower's page.
    await adminPage
      .locator("tr", { hasText: itemName })
      .first()
      .getByRole("button", { name: "Hapus" })
      .click();
    await expect(
      borrowerPage.getByRole("link", { name: itemName, exact: true }),
    ).toHaveCount(0, { timeout: 12_000 });
  } finally {
    await borrowerCtx.close();
    await adminCtx.close();
  }
});
