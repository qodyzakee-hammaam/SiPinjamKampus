"use client";

import type { SyncChannel } from "@/lib/realtime-sync";

export const REALTIME_BROADCAST_CHANNEL = "sipinjam-realtime-sync";

/**
 * Notifies other open tabs in the same browser immediately after a mutation
 * succeeds so they refresh without waiting for the next sync tick.
 */
export function notifyRealtimeMutation(
  channels: SyncChannel[] = ["inventory", "loans", "admin"],
): void {
  if (
    typeof window === "undefined" ||
    typeof BroadcastChannel === "undefined"
  ) {
    return;
  }
  try {
    const channel = new BroadcastChannel(REALTIME_BROADCAST_CHANNEL);
    channel.postMessage({ type: "mutated", channels, at: Date.now() });
    channel.close();
  } catch {
    // Ignore restricted browser contexts where BroadcastChannel is unavailable.
  }
}
