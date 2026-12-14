import { ArrowUpRight, Camera } from "lucide-react";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { PrintReceipt } from "@/components/print-receipt";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { conditionNames } from "@/lib/handover";
import { handoverReceipt } from "@/server/services/handover-service";

export default async function Receipt({
  params,
}: {
  params: Promise<{ id: string; handoverId: string }>;
}) {
  const actor = await requireRole();
  const { id, handoverId } = await params;
  const officer = actor.role === "OFFICER" || actor.role === "ADMIN";
  const h = await handoverReceipt(
    handoverId,
    id,
    officer ? undefined : actor.id,
  );
  if (!h) notFound();
  const rows = h.lines.length
    ? h.lines
    : h.loan.items.map((row) => ({
        itemId: row.itemId,
        itemName: row.item.name,
        quantity: row.quantity,
        condition: h.condition,
      }));
  const photos = h.photoUrls.filter((url) => url.startsWith("/api/uploads/"));

  return (
    <article className="handover-receipt grid max-w-2xl gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <BackLink
        href={officer ? `/petugas/${id}` : `/peminjaman-saya/${id}`}
        className="print:hidden"
      >
        Kembali ke peminjaman
      </BackLink>
      <div>
        <p className="text-sm font-medium text-primary-800">
          SiPinjam Kampus · {h.loan.code}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Bukti {h.type === "CHECKOUT" ? "pengambilan" : "pengembalian"}
        </h1>
      </div>
      <div className="grid gap-1 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
        <p>
          <span className="font-medium text-slate-900">Peminjam:</span>{" "}
          {h.loan.borrower.name} {h.loan.borrower.identityNo}
        </p>
        <p>
          <span className="font-medium text-slate-900">Petugas:</span>{" "}
          {h.officer.name}
        </p>
        <p>
          <span className="font-medium text-slate-900">Waktu:</span>{" "}
          {formatJakartaDateTime(h.createdAt)} WIB
        </p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Kondisi barang</caption>
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
            <tr>
              <th className="px-4 py-2.5">Barang</th>
              <th className="px-4 py-2.5">Kondisi</th>
              <th className="px-4 py-2.5 text-right">Jumlah</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={`${row.itemId}-${row.condition}`}>
                <td className="px-4 py-2.5 font-medium text-slate-900">
                  {row.itemName}
                </td>
                <td className="px-4 py-2.5 text-slate-700">
                  {conditionNames[row.condition]}
                </td>
                <td className="px-4 py-2.5 text-right text-slate-700 tabular-nums">
                  {row.quantity}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {h.notes ? (
        <p className="rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-700">
          <span className="font-medium text-slate-900">Catatan:</span> {h.notes}
        </p>
      ) : null}
      {photos.length > 0 ? (
        <div className="grid gap-2.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-600 uppercase">
            <Camera aria-hidden="true" className="size-3.5" />
            <span>Foto kondisi ({photos.length})</span>
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((url, i) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:border-primary-300 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt=""
                      className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                  </div>
                  <span className="flex items-center justify-between gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 group-hover:text-primary-900">
                    <span>Foto kondisi {i + 1}</span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-slate-400 group-hover:text-primary-800 print:hidden"
                    />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <PrintReceipt />
    </article>
  );
}
