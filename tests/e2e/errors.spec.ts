import { expect, test } from "@playwright/test";

test("unknown pages return 404 with a route back to the catalog", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Email kampus").fill("peminjam1@paramadina.ac.id");
  await page.getByLabel("Kata sandi").fill(process.env.SEED_PASSWORD!);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL("**/katalog");
  const response = await page.goto("/halaman-yang-tidak-ada");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Halaman tidak ditemukan" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Kembali ke katalog" }),
  ).toHaveAttribute("href", "/katalog");
});
