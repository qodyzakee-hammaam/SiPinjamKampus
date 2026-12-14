"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { REALTIME_BROADCAST_CHANNEL } from "@/lib/realtime-client";
import type { SyncChannel } from "@/lib/realtime-sync";

const POLL_INTERVAL_MS = 3000;

function channelsForPath(pathname: string): SyncChannel[] {
  if (pathname.startsWith("/admin")) {
    return ["admin", "inventory", "loans"];
  }
  if (
    pathname.startsWith("/katalog") ||
    pathname.startsWith("/pengajuan") ||
    pathname.startsWith("/barang")
  ) {
    return ["inventory", "loans"];
  }
  return ["loans"];
}

/**
 * Keeps Server Component data synchronized automatically across browsers,
 * devices, and tabs without manual page reloads:
 * - Polls lightweight `/api/sync` every 3s while the tab is visible
 * - Checks immediately on window focus / tab visibility change
 * - Listens to same-browser `BroadcastChannel` pings for instant tab-to-tab refresh
 */
export function RealtimeSync() {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const lastVersionRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    const channels = channelsForPath(pathname);
    const channelQuery = channels.join(",");
    let active = true;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    // Reset baseline when switching routes so the first check establishes state.
    lastVersionRef.current = null;

    function triggerRefresh() {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (!active) return;
        startTransition(() => {
          router.refresh();
        });
      }, 150);
    }

    async function checkVersion(isInitial = false) {
      if (!active || inFlightRef.current) return;
      if (
        typeof document !== "undefined" &&
        document.visibilityState !== "visible"
      ) {
        return;
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return;
      }

      inFlightRef.current = true;
      try {
        const response = await fetch(
          `/api/sync?channels=${encodeURIComponent(channelQuery)}`,
          {
            method: "GET",
            cache: "no-store",
          },
        );
        if (!active || !response.ok) return;
        const payload = (await response.json().catch(() => null)) as {
          version?: string;
        } | null;
        if (!payload?.version) return;

        const previous = lastVersionRef.current;
        lastVersionRef.current = payload.version;
        if (!isInitial && previous !== null && previous !== payload.version) {
          triggerRefresh();
        }
      } catch {
        // Silently skip transient network errors; the next interval retries.
      } finally {
        inFlightRef.current = false;
      }
    }

    void checkVersion(true);

    const interval = setInterval(() => {
      void checkVersion(false);
    }, POLL_INTERVAL_MS);

    function handleVisibilityOrFocus() {
      if (document.visibilityState === "visible") {
        void checkVersion(false);
      }
    }

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel(REALTIME_BROADCAST_CHANNEL);
        bc.onmessage = (event: MessageEvent<{ channels?: SyncChannel[] }>) => {
          const changed = event.data?.channels;
          if (!changed || changed.some((entry) => channels.includes(entry))) {
            void checkVersion(false);
            triggerRefresh();
          }
        };
      } catch {
        bc = null;
      }
    }

    return () => {
      active = false;
      clearInterval(interval);
      if (debounceTimer) clearTimeout(debounceTimer);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      bc?.close();
    };
  }, [pathname, router, startTransition]);

  return null;
}
