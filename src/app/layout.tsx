import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SiPinjam Kampus",
  description: "Layanan peminjaman barang fasilitas umum kampus.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
