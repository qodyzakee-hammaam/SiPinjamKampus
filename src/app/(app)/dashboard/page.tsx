import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { getDashboard } from "@/server/services/dashboard";

const titles = {
  pickups: "Pengambilan hari ini",
  returns: "Pengembalian hari ini",
  overdue: "Terlambat",
  pending: "Menunggu persetujuan",
} as const;

export default async function Dashboard() {
  const user = await requireRole("APPROVER", "OFFICER", "ADMIN");
  const groups = await getDashboard();
  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-bold">Ringkasan Peminjaman</h1>
      <p>Jadwal fasilitas kampus dalam Waktu Indonesia Barat.</p>
      <div className="flex flex-wrap gap-4">
        {user.role !== "APPROVER" && (
          <Link className="underline" href="/petugas">
            Buka serah terima
          </Link>
        )}
        {user.role !== "OFFICER" && (
          <Link className="underline" href="/persetujuan">
            Buka antrean persetujuan
          </Link>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {(Object.keys(titles) as (keyof typeof titles)[]).map((key) => (
          <section key={key} className="rounded-xl border bg-white p-4">
            <h2 className="font-semibold">
              {titles[key]} ({groups[key].length})
            </h2>
            {!groups[key].length && (
              <p className="mt-2 text-slate-600">Tidak ada peminjaman.</p>
            )}
            <ul className="divide-y">
              {groups[key].map((row) => (
                <li className="py-2" key={row.id}>
                  <b>{row.code}</b> · {row.borrower.name}
                  <p>
                    {key === "pickups" || key === "pending"
                      ? "Ambil"
                      : "Kembali"}
                    :{" "}
                    {formatJakartaDateTime(
                      key === "pickups" || key === "pending"
                        ? row.pickupAt
                        : row.dueAt,
                    )}{" "}
                    WIB
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
