import { Suspense } from "react";
import { logout } from "@/app/login/actions";
import { AppShell } from "@/components/app-shell";
import { AppShellSkeleton } from "@/components/page-skeletons";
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
    <Suspense fallback={<AppShellSkeleton />}>
      <Workspace>{children}</Workspace>
    </Suspense>
  );
}
