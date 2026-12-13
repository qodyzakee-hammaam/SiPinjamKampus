import { AuthorizationError, requireApiRole } from "@/lib/auth/session";
import { ServiceError } from "@/server/services/errors";
import { exportLoanCsv } from "@/server/services/loan-report";

export async function GET(request: Request) {
  try {
    await requireApiRole("OFFICER", "ADMIN");
    const params = new URL(request.url).searchParams;
    const from = params.get("from") ?? "";
    const to = params.get("to") ?? "";
    const csv = await exportLoanCsv(from, to);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="peminjaman-${from}-${to}.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof AuthorizationError || error instanceof ServiceError) {
      return Response.json(
        { code: error.code, message: error.message },
        { status: error.status },
      );
    }
    throw error;
  }
}
