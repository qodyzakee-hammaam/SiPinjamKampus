import { expect, test } from "@playwright/test";
test("borrower filters the catalog and opens the monthly stock calendar", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Email kampus").fill("peminjam1@paramadina.ac.id");
  await page.getByLabel("Kata sandi").fill(process.env.SEED_PASSWORD!);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.getByLabel("Cari barang").fill("Proyektor");
  await page.getByLabel("Kategori").selectOption({ label: "Audio/Visual" });
  await page.getByLabel("Mulai (WIB)").fill("2032-02-01T00:00");
  await page.getByLabel("Selesai (WIB)").fill("2032-02-02T00:00");
  await page.getByLabel("Ketersediaan").selectOption("available");
  await page.getByRole("button", { name: "Terapkan" }).click();
  await expect(
    page.getByRole("article").filter({
      has: page.getByRole("link", { name: "Proyektor", exact: true }),
    }),
  ).toContainText("3 dari 3 unit tersedia");
  await page.getByRole("link", { name: "Proyektor", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Februari 2032" }),
  ).toBeVisible();
  await expect(page.getByLabel("29 Februari: 3 unit tersedia")).toBeVisible();
  await page.getByRole("link", { name: "Bulan berikutnya" }).click();
  await expect(page.getByRole("heading", { name: "Maret 2032" })).toBeVisible();
  await page.getByLabel("Pilih bulan kalender").selectOption("08");
  await expect(
    page.getByRole("heading", { name: "Agustus 2032" }),
  ).toBeVisible();
});
