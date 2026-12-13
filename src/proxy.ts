import { NextResponse, type NextRequest } from "next/server";

function hasAuthSessionCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some(
      (cookie) =>
        cookie.name === "authjs.session-token" ||
        cookie.name === "__Secure-authjs.session-token" ||
        cookie.name.startsWith("authjs.session-token.") ||
        cookie.name.startsWith("__Secure-authjs.session-token."),
    );
}

export function proxy(request: NextRequest) {
  // An optimistic cookie check; requireRole verifies the session and current DB role.
  if (!hasAuthSessionCookie(request)) {
    const loginUrl = new URL("/login", request.url);
    const callbackPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    if (callbackPath.startsWith("/") && !callbackPath.startsWith("//")) {
      loginUrl.searchParams.set("callbackUrl", callbackPath);
    }
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/|_next/|favicon\\.ico$|(?:login|daftar)$|akses-ditolak$|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$|$).*)",
  ],
};
