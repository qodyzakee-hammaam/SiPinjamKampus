import { NextResponse } from "next/server";
import { AuthorizationError } from "@/lib/auth/rbac";
import { requireApiRole } from "@/lib/auth/session";
import { readLocalUpload } from "@/lib/storage/provider";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> },
) {
  try {
    await requireApiRole();
    const { key } = await context.params;
    if (key.length !== 2 || key[0] !== "items") return new Response(null, {status: 404});
    const file = await readLocalUpload(key);
    if (!file) {
      return NextResponse.json(
        { error: "Berkas tidak ditemukan." },
        { status: 404 },
      );
    }

    return new NextResponse(new Uint8Array(file.data), {
      status: 200,
      headers: {
        "Content-Type": file.contentType,
        "Content-Length": String(file.data.byteLength),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Gagal membaca berkas." },
      { status: 500 },
    );
  }
}
