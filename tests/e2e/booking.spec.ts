import { test, expect, type Page } from "@playwright/test";
import { wibMinute } from "../../src/lib/catalog-dates";

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email kampus").fill("peminjam1@paramadina.ac.id");
  await page.getByLabel("Kata sandi").fill(process.env.SEED_PASSWORD!);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(/\/katalog/);
}
async function fillSchedule(page: Page, start: number) {
  await page
    .getByLabel("Waktu pengambilan (WIB)")
    .fill(wibMinute(new Date(start)));
  await page
    .getByLabel("Waktu kembali (WIB)")
    .fill(wibMinute(new Date(start + 3600000)));
  await page.getByLabel("Tujuan peminjaman").fill("Pengujian peminjaman");
  await page.getByLabel("Nama kegiatan").fill("Seminar kampus");
  await page.getByLabel("Nomor kontak").fill("08123456789");
}
test("books multiple items, rejects excess and conflicting stock, then cancels the reservation", async ({
  page,
}) => {
  const start = Date.now() + 5 * 86400000;
  await login(page);
  await page.goto("/katalog/seed-kabel-roll");
  await page.getByRole("link", { name: "Ajukan barang ini" }).click();
  await page.getByRole("combobox", { name: "Pilih barang" }).click();
  await page.getByRole("option", { name: /Kursi lipat/ }).click();
  await page.getByRole("button", { name: "Tambah barang" }).click();
  await fillSchedule(page, start);
  await page.getByLabel("Jumlah Kabel roll").fill("6");
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "Jumlah maksimal",
  );
  await page.getByLabel("Jumlah Kabel roll").fill("5");
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  const code = await page.getByRole("heading", { name: /PJM-/ }).innerText();
  await expect(
    page.getByText("Menunggu persetujuan", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Kursi lipat · 1 unit")).toBeVisible();
  await page.goto("/pengajuan?item=seed-kabel-roll");
  await fillSchedule(page, start);
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "Stok Kabel roll tidak cukup",
  );
  await page.goto("/peminjaman-saya");
  await page.getByRole("combobox", { name: "Status peminjaman" }).click();
  await page.getByRole("option", { name: "Menunggu persetujuan" }).click();
  await page.getByRole("button", { name: "Terapkan" }).click();
  await page.getByRole("link", { name: code }).click();
  await page.getByRole("button", { name: "Batalkan peminjaman" }).click();
  await expect(
    page.getByText("Dibatalkan", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
});
test("submits a category requiring a private document for approval", async ({
  page,
}) => {
  await login(page);
  await page.goto("/pengajuan?item=seed-proyektor");
  await fillSchedule(page, Date.now() + 6 * 86400000);
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "dokumen",
  );
  await page.locator("#loan-document").setInputFiles({
    name: "surat.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\nSurat kegiatan\n%%EOF\n"),
  });
  await expect(
    page.getByRole("button", { name: "Hapus berkas" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(
    page.getByText("Menunggu persetujuan", { exact: true }),
  ).toBeVisible();
  const url = await page
    .getByRole("link", { name: "Buka dokumen pendukung" })
    .getAttribute("href");
  expect((await page.request.get(url!)).headers()["content-type"]).toBe(
    "application/pdf",
  );
  await page.getByRole("button", { name: "Batalkan peminjaman" }).click();
  await expect(
    page.getByText("Dibatalkan", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
});
