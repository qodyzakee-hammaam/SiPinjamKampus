import { NextResponse } from "next/server";
import { AuthorizationError } from "@/lib/auth/rbac";
import { requireApiRole } from "@/lib/auth/session";
import { readLocalUpload } from "@/lib/storage/provider";
import { db } from "@/lib/db";
import { getStorageDriver } from "@/lib/storage/config";
import {
  isLoanDocumentForUser,
  loanDocumentOwner,
} from "@/lib/storage/loan-document";
import { readPrivatePdf } from "@/lib/storage/private-blob";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> },
) {
  try {
    const user = await requireApiRole();
    const { key } = await context.params;
    if (key[0] === "documents" && key.length === 4) {
      const pathname = key.slice(0, 3).join("/");
      const owner = loanDocumentOwner(pathname);
      const reference = `/api/uploads/${key.join("/")}`;
      if (!owner || !/^[a-f0-9]{64}$/.test(key[3]))
        return new Response(null, { status: 404 });
      if (
        user.id !== owner &&
        !["APPROVER", "OFFICER", "ADMIN"].includes(user.role)
      )
        return new Response(null, { status: 403 });
      // Submitted references survive signing-key rotation; only the owner may preview an unattached upload.
      if (user.id !== owner || !isLoanDocumentForUser(reference, owner)) {
        const loan = await db.loan.findFirst({
          where: { borrowerId: owner, documentUrl: reference },
          select: { id: true },
        });
        if (!loan) return new Response(null, { status: 404 });
      }
      const file =
        getStorageDriver() === "local"
          ? (await readLocalUpload(key.slice(0, 3)))?.data
          : await readPrivatePdf(pathname);
      if (!file) return new Response(null, { status: 404 });
      return new Response(Buffer.isBuffer(file) ? new Uint8Array(file) : file, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="dokumen-pendukung.pdf"',
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        },
      });
    }
    if (
      key.length !== 2 ||
      key[0] !== "items" ||
      !/^[a-zA-Z0-9._-]+$/.test(key[1])
    )
      return new Response(null, { status: 404 });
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
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal membaca berkas." },
      { status: 500 },
    );
  }
}
