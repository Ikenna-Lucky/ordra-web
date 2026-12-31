import "server-only";
export const TENANT_COOKIE = "ordra_tenant_session";
export const PLATFORM_COOKIE = "ordra_platform_session";
export const backendUrl = () =>
  (
    process.env.API_INTERNAL_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    "http://localhost:4000/api"
  ).replace(/\/$/, "");
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
