import { Skeleton } from "@/components/ui/skeleton";

/*
 * Route-level loading skeletons. Each mirrors the rough shape of its page so
 * the layout does not jump when data arrives. The wrapper exposes a single
 * polite status message for screen readers; the shapes are aria-hidden.
 */

function SkeletonRegion({
  label,
  className = "grid gap-6",
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={className}
    >
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

function HeadingSkeleton({ action = true }: { action?: boolean }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="grid gap-2">
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {action ? <Skeleton className="h-11 w-36" /> : null}
    </div>
  );
}

function BackLinkSkeleton() {
  return <Skeleton className="h-11 w-48 rounded-full" />;
}

export function ListPageSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label}>
      <HeadingSkeleton />
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-3">
          <Skeleton className="h-11 w-full sm:w-56" />
          <Skeleton className="h-11 w-full sm:w-40" />
          <Skeleton className="h-11 w-full sm:w-40" />
        </div>
      </div>
      <ul className="grid gap-3">
        {Array.from({ length: 4 }, (_, index) => (
          <li
            key={index}
            className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-[1fr_auto] sm:items-center"
          >
            <div className="grid gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-5 w-40 max-w-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="h-4 w-64 max-w-full" />
              <Skeleton className="h-4 w-36" />
            </div>
            <Skeleton className="h-11 w-28" />
          </li>
        ))}
      </ul>
    </SkeletonRegion>
  );
}

export function CardPageSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label}>
      <HeadingSkeleton />
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-11" />
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4"
          >
            <Skeleton className="h-36 w-full rounded-lg" />
            <Skeleton className="h-5 w-40 max-w-full" />
            <div className="flex gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-11 w-full" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

export function DetailPageSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label}>
      <BackLinkSkeleton />
      <div className="grid gap-2">
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <Skeleton className="h-6 w-48 max-w-full" />
          <Skeleton className="h-48 w-full rounded-lg" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <div className="grid h-fit gap-3 rounded-xl border border-slate-200 bg-white p-5">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function TablePageSkeleton({
  label,
  tabs = 0,
}: {
  label: string;
  tabs?: number;
}) {
  return (
    <SkeletonRegion label={label}>
      <HeadingSkeleton />
      {tabs > 0 ? (
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {Array.from({ length: tabs }, (_, index) => (
            <Skeleton key={index} className="h-11 w-36" />
          ))}
        </div>
      ) : null}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="hidden grid-cols-[2fr_1fr_1fr_8rem] gap-4 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:grid">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="ml-auto h-4 w-12" />
        </div>
        <ul className="divide-y divide-slate-100">
          {Array.from({ length: 5 }, (_, index) => (
            <li
              key={index}
              className="grid items-center gap-3 px-4 py-4 sm:grid-cols-[2fr_1fr_1fr_8rem] sm:gap-4"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 shrink-0 rounded-lg" />
                <div className="grid flex-1 gap-2">
                  <Skeleton className="h-4 w-44 max-w-full" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </div>
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <div className="flex gap-1 sm:justify-end">
                <Skeleton className="h-9 w-20 rounded-lg" />
                <Skeleton className="size-9 rounded-lg" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </SkeletonRegion>
  );
}

export function FormPageSkeleton({
  label,
  back = false,
}: {
  label: string;
  back?: boolean;
}) {
  return (
    <SkeletonRegion label={label}>
      {back ? <BackLinkSkeleton /> : null}
      <HeadingSkeleton action={false} />
      <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <Skeleton className="h-4 w-32" />
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="grid gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-11 w-full" />
            </div>
          ))}
        </div>
        <div className="grid gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-11 w-40" />
      </div>
    </SkeletonRegion>
  );
}

export function DashboardSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label}>
      <HeadingSkeleton action={false} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4"
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-14" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <section
            key={index}
            className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4"
          >
            <Skeleton className="h-5 w-40" />
            {Array.from({ length: 3 }, (_, row) => (
              <div key={row} className="grid gap-1.5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            ))}
          </section>
        ))}
      </div>
    </SkeletonRegion>
  );
}

/** Fallback while an auth page (login / register) loads. */
export function AuthPageSkeleton({ label }: { label: string }) {
  return (
    <div className="flex min-h-svh flex-col justify-center bg-linear-to-b from-primary-50/75 via-white to-white px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 lg:max-w-5xl">
        <BackLinkSkeleton />
        <SkeletonRegion label={label} className="w-full">
          <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[1.02fr_0.98fr]">
            <div className="grid gap-4 p-6 sm:p-8 lg:p-10">
              <Skeleton className="h-9 w-44" />
              <div className="grid gap-2 pt-1">
                <Skeleton className="h-7 w-52" />
                <Skeleton className="h-4 w-full" />
              </div>
              <div className="grid gap-4 pt-2">
                <div className="grid gap-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-11 w-full" />
                </div>
                <div className="grid gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-11 w-full" />
                </div>
                <Skeleton className="h-11 w-full" />
              </div>
              <Skeleton className="mx-auto mt-2 h-4 w-48" />
            </div>
            <div className="hidden flex-col justify-between bg-primary-950 p-8 lg:flex xl:p-10">
              <div className="flex items-center justify-between">
                <Skeleton className="h-6 w-32 rounded-full bg-white/10" />
                <Skeleton className="h-6 w-24 rounded-full bg-white/10" />
              </div>
              <div className="flex flex-1 items-center justify-center py-6">
                <Skeleton className="size-64 rounded-full bg-white/10" />
              </div>
              <div className="grid gap-2 border-t border-white/10 pt-5">
                <Skeleton className="h-5 w-64 bg-white/10" />
                <Skeleton className="h-4 w-80 max-w-full bg-white/10" />
              </div>
            </div>
          </div>
        </SkeletonRegion>
      </div>
    </div>
  );
}

/** Fallback while the public landing page loads. */
export function LandingPageSkeleton() {
  return (
    <div className="flex min-h-svh flex-col bg-linear-to-b from-primary-50/75 via-white to-white">
      <div className="border-b border-primary-100/80 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          <Skeleton className="h-9 w-44" />
          <Skeleton className="hidden h-10 w-64 rounded-full md:block" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24 rounded-full" />
            <Skeleton className="hidden h-10 w-24 rounded-full sm:block" />
          </div>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 py-6 sm:px-8 sm:py-10 lg:py-12">
        <SkeletonRegion label="Memuat beranda…" className="w-full">
          <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[1.08fr_0.92fr]">
            <div className="grid gap-5 p-6 sm:p-10 lg:p-12">
              <Skeleton className="h-7 w-48 rounded-full" />
              <div className="grid gap-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-4/5" />
              </div>
              <Skeleton className="h-5 w-full max-w-lg" />
              <Skeleton className="h-5 w-3/4 max-w-md" />
              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Skeleton className="h-12 w-full sm:w-56" />
                <Skeleton className="h-12 w-full sm:w-36" />
              </div>
              <div className="flex flex-wrap gap-4 border-t border-slate-100 pt-5">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-4 w-36" />
              </div>
            </div>
            <div className="grid gap-5 border-t border-slate-200 bg-slate-50/80 p-6 sm:p-8 lg:border-t-0 lg:border-l lg:p-10">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
              <div className="grid gap-3">
                <Skeleton className="h-9 w-full rounded-full" />
                <Skeleton className="h-9 w-full rounded-full" />
                <Skeleton className="h-9 w-full rounded-full" />
              </div>
              <div className="grid grid-cols-1 gap-2.5 border-t border-slate-200 pt-5 sm:grid-cols-3">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            </div>
          </div>
        </SkeletonRegion>
      </div>
    </div>
  );
}

/** Fallback while the authenticated workspace (session + shell) resolves. */
export function AppShellSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 md:hidden">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="size-11" />
      </div>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:grid-cols-[16rem_1fr] md:px-6 md:py-8">
        <div className="hidden h-fit gap-4 rounded-xl border border-slate-200 bg-white p-5 md:grid">
          <Skeleton className="h-7 w-44" />
          <div className="grid gap-2 rounded-lg bg-slate-50 p-3">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <div className="grid gap-2 pt-2">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
          <Skeleton className="mt-2 h-11 w-full" />
        </div>
        <ListPageSkeleton label="Memuat ruang kerja…" />
      </div>
    </div>
  );
}
