import { expect, test, type Page } from "@playwright/test";
import { wibMinute } from "../src/lib/catalog-dates";

async function login(page: Page, account: string) {
  await page.goto("/login");
  await page.getByLabel("Email kampus").fill(`${account}@kampus.ac.id`);
  await page.getByLabel("Kata sandi").fill(process.env.SEED_PASSWORD!);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(/\/katalog/);
}

for (const outcome of ["Setujui", "Tolak"] as const) {
  test(`borrower revises a request and sees the final decision: ${outcome}`, async ({
    page,
    browser,
    baseURL,
  }) => {
    const reviewer = await browser.newPage({ baseURL });
    try {
      await login(page, "peminjam1");
      await login(reviewer, "penyetuju");
      await page.goto("/pengajuan?item=seed-kamera");
      const start = Date.now() + 9 * 86400000;
      await page
        .getByLabel("Waktu pengambilan (WIB)")
        .fill(wibMinute(new Date(start)));
      await page
        .getByLabel("Waktu kembali (WIB)")
        .fill(wibMinute(new Date(start + 3600000)));
      await page.getByLabel("Tujuan peminjaman").fill("Dokumentasi");
      await page.getByLabel("Nama kegiatan").fill("Seminar");
      await page.getByLabel("Nomor kontak").fill("08123456789");
      await page
        .locator("#loan-document")
        .setInputFiles({
          name: "surat.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.4\nSurat\n%%EOF\n"),
        });
      await expect(
        page.getByRole("button", { name: "Hapus berkas" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Kirim pengajuan" }).click();
      const code = await page
        .getByRole("heading", { name: /PJM-/ })
        .innerText();
      await reviewer.goto("/persetujuan");
      const card = reviewer
        .getByRole("article")
        .filter({ has: reviewer.getByRole("heading", { name: code }) });
      await card.getByLabel(/Alasan/).fill("Sebutkan lokasi");
      await card.getByRole("button", { name: "Minta revisi" }).click();
      await expect(card).toHaveCount(0);
      await page.reload();
      await expect(
        page.getByText(/Diminta revisi: Sebutkan lokasi/),
      ).toBeVisible();
      await expect(page.getByLabel("Tujuan peminjaman")).toHaveValue(
        "Dokumentasi",
      );
      await page.getByLabel("Tujuan peminjaman").fill("Dokumentasi di aula");
      await page.getByRole("button", { name: "Ajukan ulang" }).click();
      await expect(
        page.getByText("Menunggu persetujuan", { exact: true }),
      ).toBeVisible();
      await reviewer.reload();
      await expect(card.getByText("Tujuan: Dokumentasi di aula")).toBeVisible();
      if (outcome === "Tolak") {
        await card.getByRole("button", { name: outcome }).click();
        await expect(card.getByRole("alert")).toContainText("Alasan penolakan");
        await card.getByLabel(/Alasan/).fill("Kegiatan dibatalkan");
      }
      await card.getByRole("button", { name: outcome }).click();
      await expect(card).toHaveCount(0);
      await page.reload();
      if (outcome === "Tolak") {
        await expect(
          page.getByText(/Ditolak: Kegiatan dibatalkan/),
        ).toBeVisible();
      } else {
        await expect(
          page.getByText("Disetujui", { exact: true }),
        ).toBeVisible();
        await page.getByRole("button", { name: "Batalkan peminjaman" }).click();
        await expect(
          page.getByText("Dibatalkan", { exact: true }),
        ).toBeVisible();
      }
    } finally {
      await reviewer.close();
    }
  });
}
