import { ItemManagement } from "@/components/master/item-management";
import { requireRole } from "@/lib/auth/session";
import { listCategories } from "@/server/services/category-service";
import { listItemsForManagement } from "@/server/services/item-service";

export default async function BarangPage() {
  await requireRole("OFFICER", "ADMIN");
  const [items, categories] = await Promise.all([
    listItemsForManagement(),
    listCategories(),
  ]);

  return (
    <ItemManagement
      items={items}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}
