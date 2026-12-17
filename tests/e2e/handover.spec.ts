import { expect, test, type Page } from "@playwright/test";
import { wibMinute } from "../../src/lib/catalog-dates";

async function login(page: Page, account: string) {
  await page.goto("/login");
  await page.getByLabel("Email kampus").fill(`${account}@paramadina.ac.id`);
  await page.getByLabel("Kata sandi").fill(process.env.SEED_PASSWORD!);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(/\/katalog/);
}

test("borrower and officer can view receipts for a damaged return", async ({
  page,
  browser,
  baseURL,
}) => {
  await login(page, "peminjam1");
  await page.goto("/pengajuan?item=seed-kursi-lipat");
  const start = Date.now() + 3600000;
  await page
    .getByLabel("Waktu pengambilan (WIB)")
    .fill(wibMinute(new Date(start)));
  await page
    .getByLabel("Waktu kembali (WIB)")
    .fill(wibMinute(new Date(start + 3600000)));
  await page.getByLabel("Tujuan peminjaman").fill("Seminar kampus");
  await page.getByLabel("Nama kegiatan").fill("Seminar");
  await page.getByLabel("Nomor kontak").fill("08123456789");
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  const code = await page.getByRole("heading", { name: /PJM-/ }).innerText();
  const reviewer = await browser.newPage({ baseURL });
  const officer = await browser.newPage({ baseURL });
  try {
    await login(reviewer, "petugas");
    await reviewer.goto("/persetujuan");
    await reviewer
      .getByRole("article")
      .filter({ has: reviewer.getByRole("heading", { name: code }) })
      .getByRole("button", { name: "Setujui" })
      .click();
    await login(officer, "petugas");
    for (const operation of ["pengambilan", "pengembalian"]) {
      await officer.goto("/petugas");
      await officer.getByRole("link", { name: code, exact: true }).click();
      if (operation === "pengembalian") {
        await officer.getByLabel("Baik", { exact: true }).fill("0");
        await officer.getByLabel("Rusak", { exact: true }).fill("1");
      }
      await officer.getByLabel(/Foto kondisi/).setInputFiles({
        name: "kondisi.png",
        mimeType: "image/png",
        buffer: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jFZkAAAAASUVORK5CYII=",
          "base64",
        ),
      });
      await officer
        .getByRole("button", { name: "Simpan dan lihat bukti" })
        .click();
      await expect(
        officer.getByRole("heading", { name: `Bukti ${operation}` }),
      ).toBeVisible();
      await page.goto(officer.url());
      const photo = await page
        .getByRole("link", { name: "Foto kondisi 1" })
        .getAttribute("href");
      expect((await page.request.get(photo!)).headers()["content-type"]).toBe(
        "image/png",
      );
    }
    await expect(
      page.getByRole("cell", { name: "Rusak", exact: true }),
    ).toBeVisible();
  } finally {
    await reviewer.close();
    await officer.close();
  }
});
