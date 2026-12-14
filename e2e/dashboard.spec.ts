import { expect, test } from "@playwright/test";

test("officers can reach handover from the four daily queues", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Email kampus").fill("petugas@paramadina.ac.id");
  await page.getByLabel("Kata sandi").fill(process.env.SEED_PASSWORD!);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(/\/katalog/);
  await page.goto("/dashboard");
  for (const name of [
    /Pengambilan hari ini/,
    /Pengembalian hari ini/,
    /Terlambat/,
    /Menunggu persetujuan/,
  ]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  await expect(
    page.getByRole("link", { name: "Buka serah terima" }),
  ).toHaveAttribute("href", "/petugas");
  await expect(
    page.getByRole("link", { name: "Buka antrean persetujuan" }),
  ).toHaveAttribute("href", "/persetujuan");
});
