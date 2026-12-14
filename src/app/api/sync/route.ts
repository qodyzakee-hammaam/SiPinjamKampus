import { NextResponse } from "next/server";
import { AuthorizationError } from "@/lib/auth/rbac";
import { requireApiRole } from "@/lib/auth/session";
import { parseSyncChannels, readSyncVersion } from "@/lib/realtime-sync";

export async function GET(request: Request) {
  try {
    await requireApiRole();
    const channels = parseSyncChannels(
      new URL(request.url).searchParams.get("channels"),
    );
    const version = await readSyncVersion(channels);
    return NextResponse.json(
      { version },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal memeriksa pembaruan data." },
      { status: 500 },
    );
  }
}
