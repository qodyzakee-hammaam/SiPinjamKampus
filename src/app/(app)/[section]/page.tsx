import { notFound } from "next/navigation";
import { sections } from "@/lib/auth/rbac";
import { requireRole } from "@/lib/auth/session";

export function generateStaticParams() {
  return sections
    .filter(({ path }) => !["admin", "barang", "katalog", "pengajuan", "peminjaman-saya", "persetujuan"].includes(path))
    .map(({ path }) => ({ section: path }));
}
export default async function SectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section: path } = await params;
  const section = sections.find((s) => s.path === path);
  if (!section) notFound();
  await requireRole(...section.roles);
  return (
    <>
      <h1 className="text-3xl font-bold">{section.title}</h1>
      <p className="mt-4 text-slate-700">Modul ini sedang disiapkan.</p>
    </>
  );
}
