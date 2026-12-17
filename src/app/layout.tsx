import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SiPinjam Kampus",
  description: "Layanan peminjaman barang fasilitas umum kampus.",
};

export const viewport: Viewport = {
  themeColor: "#166395",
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
