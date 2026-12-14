import { requireRole } from "@/lib/auth/session";
import { listBookableItems } from "@/server/services/booking-service";
import { BookingForm } from "@/components/booking-form";

export default async function ApplicationPage({
  searchParams,
}: PageProps<"/pengajuan">) {
  await requireRole();
  const { item } = await searchParams;
  const inventory = await listBookableItems();
  return (
    <>
      <h1 className="text-3xl font-bold">Ajukan Pinjaman</h1>
      {inventory.length ? (
        <BookingForm
          inventory={inventory}
          initialId={typeof item === "string" ? item : ""}
        />
      ) : (
        <p>Belum ada barang aktif untuk dipinjam.</p>
      )}
    </>
  );
}
