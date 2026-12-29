import { NextRequest, NextResponse } from "next/server";
import {
  backendUrl,
  cookieOptions,
  TENANT_COOKIE,
  PLATFORM_COOKIE,
} from "@/lib/server-session";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handle(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  if (
    path.some((p) => !/^[a-zA-Z0-9_.@%-]+$/.test(p) || p === "." || p === "..")
  )
    return new NextResponse(null, { status: 400 });
  const endpoint = path.join("/");
  // Credentials never leave this server. Public provisioning is not exposed by the web gateway.
  if (endpoint === "tenants/provision")
    return new NextResponse(null, { status: 403 });
  const platform = path[0] === "platform";
  const cookie = platform ? PLATFORM_COOKIE : TENANT_COOKIE;
  const publicRoute = [
    "auth/login",
    "auth/forgot-password",
    "auth/reset-password",
    "platform/auth/login",
    "access-requests",
    "access-requests/accept-invitation",
    "member-invitations/inspect",
    "member-invitations/accept",
  ].includes(endpoint);
  const token = req.cookies.get(cookie)?.value;
  const writes = !["GET", "HEAD", "OPTIONS"].includes(req.method);
  // Exact origin check prevents cookie-authenticated cross-site form and fetch requests.
  if (
    writes &&
    (req.headers.get("origin") !== req.nextUrl.origin ||
      req.headers.get("sec-fetch-site") === "cross-site")
  ) {
    return NextResponse.json(
      { message: "This request could not be verified." },
      { status: 403 },
    );
  }
  if (!publicRoute && !token)
    return NextResponse.json(
      { message: "Please sign in to continue." },
      { status: 401 },
    );
  const headers = new Headers();
  for (const name of ["content-type", "idempotency-key", "accept"]) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (!publicRoute && token) headers.set("authorization", `Bearer ${token}`);
  // The backend limits logins per visitor, so it needs their address, not ours.
  const secret = process.env.GATEWAY_SECRET;
  const visitorIp = req.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (publicRoute && secret && visitorIp) {
    headers.set("x-ordra-visitor-ip", visitorIp);
    headers.set("x-ordra-gateway-secret", secret);
  }
  try {
    const upstream = await fetch(
      `${backendUrl()}/${endpoint}${req.nextUrl.search}`,
      {
        method: req.method,
        headers,
        body: writes ? await req.arrayBuffer() : undefined,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(30000),
      },
    );
    const responseHeaders = new Headers({ "Cache-Control": "no-store" });
    for (const key of ["content-type", "content-disposition", "retry-after"]) {
      const value = upstream.headers.get(key);
      if (value) responseHeaders.set(key, value);
    }
    let response: NextResponse;
    if (
      ["auth/login", "platform/auth/login"].includes(endpoint) &&
      upstream.ok
    ) {
      const data = await upstream.json();
      const { accessToken, ...safe } = data;
      if (
        typeof accessToken !== "string" ||
        !Number.isFinite(Date.parse(data.expiresAt))
      )
        throw new Error("Invalid login response");
      response = NextResponse.json(
        { ...safe, accessToken: "cookie-session" },
        { headers: responseHeaders },
      );
      response.cookies.set(cookie, accessToken, {
        ...cookieOptions,
        expires: new Date(data.expiresAt),
      });
    } else
      response = new NextResponse(
        upstream.status === 204 ? null : upstream.body,
        { status: upstream.status, headers: responseHeaders },
      );
    if (
      endpoint.endsWith("auth/logout") ||
      (!publicRoute && upstream.status === 401)
    )
      response.cookies.set(cookie, "", { ...cookieOptions, maxAge: 0 });
    return response;
  } catch {
    const response = NextResponse.json(
      { message: "We couldn’t connect to your workspace. Please try again." },
      { status: 502 },
    );
    if (endpoint.endsWith("auth/logout"))
      response.cookies.set(cookie, "", { ...cookieOptions, maxAge: 0 });
    return response;
  }
}
export {
  handle as GET,
  handle as POST,
  handle as PUT,
  handle as PATCH,
  handle as DELETE,
};
