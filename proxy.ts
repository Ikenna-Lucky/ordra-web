import { NextRequest, NextResponse } from "next/server";
import { backendUrl, cookieOptions, TENANT_COOKIE } from "@/lib/server-session";
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(TENANT_COOKIE)?.value;
  const signIn = () => {
    const url = new URL("/login", request.url);
    url.searchParams.set(
      "next",
      request.nextUrl.pathname + request.nextUrl.search,
    );
    const response = NextResponse.redirect(url);
    response.cookies.set(TENANT_COOKIE, "", { ...cookieOptions, maxAge: 0 });
    return response;
  };
  if (!token) return signIn();
  try {
    const result = await fetch(`${backendUrl()}/auth/me`, {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (result.status === 401) return signIn();
    if (!result.ok)
      return new NextResponse(
        "Your workspace is temporarily unavailable. Please try again.",
        {
          status: result.status === 403 ? 403 : 503,
          headers: { "Cache-Control": "no-store" },
        },
      );
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    return new NextResponse(
      "We couldn’t verify your session. Please try again.",
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
export const config = {
  matcher: [
    "/account/:path*",
    "/dashboard/:path*",
    "/sales/:path*",
    "/orders/:path*",
    "/customers/:path*",
    "/returns/:path*",
    "/inventory/:path*",
    "/products/:path*",
    "/purchases/:path*",
    "/suppliers/:path*",
    "/finance/:path*",
    "/reports/:path*",
    "/settings/:path*",
  ],
};
