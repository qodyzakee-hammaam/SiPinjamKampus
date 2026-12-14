import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { wibMinute } from "../src/lib/catalog-dates";

const report = "/api/laporan/peminjaman";
const history = "/barang/seed-kursi-lipat/riwayat";

async function login(page: Page, account: string) {
  await page.goto("/login");
  await page.getByLabel("Email kampus").fill(`${account}@paramadina.ac.id`);
  await page.getByLabel("Kata sandi").fill(process.env.SEED_PASSWORD!);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(/\/katalog/);
}

for (const account of ["petugas", "admin"]) {
  test(`${account} downloads a Jakarta pickup report and opens an item's history`, async ({
    page,
  }) => {
    await login(page, account);
    const pickup = wibMinute(new Date(Date.now() + 7 * 86400000));
    const day = pickup.slice(0, 10);
    await page.goto("/pengajuan?item=seed-kursi-lipat");
    await page.getByLabel("Waktu pengambilan (WIB)").fill(pickup);
    await page
      .getByLabel("Waktu kembali (WIB)")
      .fill(wibMinute(new Date(Date.now() + 7 * 86400000 + 3600000)));
    await page.getByLabel("Tujuan peminjaman").fill("Pengujian laporan");
    await page.getByLabel("Nama kegiatan").fill("Seminar");
    await page.getByLabel("Nomor kontak").fill("08123456789");
    await page.getByRole("button", { name: "Kirim pengajuan" }).click();
    const code = await page.getByRole("heading", { name: /PJM-/ }).innerText();
    await page.getByRole("button", { name: "Batalkan peminjaman" }).click();
    await expect(page.getByText("Dibatalkan", { exact: true })).toBeVisible();
    await page
      .getByRole("navigation", { name: "Menu utama" })
      .getByRole("link", { name: "Kelola Barang" })
      .click();
    await page.getByLabel("Tanggal awal").fill(day);
    await page.getByLabel("Tanggal akhir").fill(day);
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh CSV" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe(`peminjaman-${day}-${day}.csv`);
    expect(await readFile((await file.path())!, "utf8")).toContain(code);
    expect(
      (
        await page.request.get(`${report}?from=2041-02-30&to=2041-03-01`)
      ).status(),
    ).toBe(400);
    await page
      .getByRole("link", {
        name: "Riwayat peminjaman Kursi lipat",
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(new RegExp(`${history}$`));
    await expect(
      page.getByRole("heading", { name: "Riwayat peminjaman: Kursi lipat" }),
    ).toBeVisible();
    const entry = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name: code, exact: true }) });
    await expect(entry).toContainText("1 unit");
    await expect(entry).toContainText("Dibatalkan");
  });
}

for (const account of ["penyetuju", "peminjam1"]) {
  test(`${account} cannot access item history or the CSV endpoint`, async ({
    page,
  }) => {
    expect((await page.request.get(report)).status()).toBe(401);
    await login(page, account);
    expect((await page.request.get(report)).status()).toBe(403);
    await page.goto(history);
    await expect(page).toHaveURL(/\/akses-ditolak/);
  });
}
