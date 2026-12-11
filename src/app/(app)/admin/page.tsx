import { AdminTabs } from "@/components/master/admin-tabs";
import { requireRole } from "@/lib/auth/session";
import { formatJakartaDateTime } from "@/lib/date";
import { listRecentAuditLogs } from "@/server/services/audit-service";
import { listCategories } from "@/server/services/category-service";
import { listUsers } from "@/server/services/user-service";

export default async function AdminPage() {
  const user = await requireRole("ADMIN");
  const [users, categories, auditLogs] = await Promise.all([
    listUsers(),
    listCategories(),
    listRecentAuditLogs(50),
  ]);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Administrasi</h1>
        <p className="mt-1 text-sm text-slate-600">
          Pengelolaan akun pengguna, aturan kategori barang, serta audit sistem.
        </p>
      </div>
      <AdminTabs
        users={users}
        categories={categories}
        auditLogs={auditLogs.map((log) => ({
          id: log.id,
          actorId: log.actorId,
          action: log.action,
          entity: log.entity,
          entityId: log.entityId,
          createdAt: formatJakartaDateTime(log.createdAt),
        }))}
        currentUserId={user.id}
      />
    </div>
  );
}
