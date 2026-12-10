import { Suspense } from "react";
import { logout } from "@/app/login/actions";
import { AppShell } from "@/components/app-shell";
import { requireRole } from "@/lib/auth/session";

async function Workspace({ children }: { children: React.ReactNode }) {
  const user = await requireRole();
  return (
    <AppShell user={user} logoutAction={logout}>
      {children}
    </AppShell>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-6 text-slate-700">
          Memuat ruang kerja…
        </p>
      }
    >
      <Workspace>{children}</Workspace>
    </Suspense>
  );
}
