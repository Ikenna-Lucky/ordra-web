# Workspace access and sessions

Workspace URLs are checked in `proxy.ts` before rendering. The backend verifies the tenant session on each protected navigation. Missing, expired or revoked sessions redirect to `/login`; an unavailable verification service returns 503 rather than rendering private pages. The client boundary also checks permissions before mounting page components and rechecks access periodically.

Browser requests use the same-origin `/api/backend` gateway. Tenant and platform sessions use separate HttpOnly cookies, Secure in production, SameSite=Lax, with server-issued expiry. Real bearer tokens never appear in successful browser login responses or browser storage. The gateway forwards tokens server-side and does not trust browser Authorization headers. It rejects mutation requests without the exact matching Origin. Optional sessionStorage values contain display context and a non-secret compatibility marker only.

The backend remains responsible for permissions, tenant isolation, location restrictions and session revocation. Hiding navigation is not authorization. The platform sign-in page remains public; its review data and actions require the separate platform cookie and backend role checks.

## Deployment

- Run the frontend behind HTTPS in production. Secure cookies will not work over plain HTTP in production.
- Set server-only `API_INTERNAL_URL` to the backend API root, for example `http://ordra-api:4000/api` on a trusted private network. It defaults to the existing `NEXT_PUBLIC_API_BASE_URL` setting, then `http://localhost:4000/api` locally.
- No cookie domain is set; cookies belong to the frontend host.
- Existing localStorage logins must sign in again after this migration. The login page removes the legacy browser token.
- Set the same `GATEWAY_SECRET` here and in the backend. The gateway then sends each visitor's address, and login limits count each visitor separately. The address comes from `x-forwarded-for`. Vercel overwrites that header, so visitors cannot fake it there. On another host, check that it does the same.
- Development provisioning now requires `TENANT_PROVISIONING_TOKEN`, just like production. The browser gateway does not expose that endpoint; use platform approval for normal onboarding.

## Checks

Frontend: `node --test scripts/security.test.cjs scripts/feedback.test.cjs scripts/bar-width.test.cjs scripts/chart-scale.test.cjs`, `npm run typecheck`, `npm run lint`.
Backend access guards and provisioning: `npm test -- --runInBand --testPathPatterns="route-policy.guard.spec|access.guard.spec|auth.guard.spec|platform-role.guard.spec|tenants.provisioning.spec"`.

The automated checks cover gateway origin checks, token handling, realm separation, denied anonymous routes and unavailable verification. Database-backed cross-tenant regression tests require a configured test database; do not run them against real tenant data.
