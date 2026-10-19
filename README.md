# Ordra Web

Frontend app for Ordra. This app is separate from `ordra-app` so the backend can deploy to Render and the frontend can deploy to Vercel without forcing a monorepo restructure.

## Local Setup

```bash
cd ~/Documents/Codex/2026-10-01/rea/ordra-web
npm install
cp .env.example .env.local
npm run dev
```

The app expects the backend API at:

```text
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api
```

Set `SITE_URL` to the public HTTPS origin for the production deployment (for
example, `https://your-domain.example`). This gives canonical links and social
preview images the correct absolute URL. Local development uses
`http://localhost:3000`; Vercel preview deployments use `VERCEL_URL` when
`SITE_URL` is not set.

## shadcn/ui

This project is already prepared for shadcn/ui with `components.json`, Tailwind CSS, and the `@/lib/utils` helper.

Because `components.json` is already present, add only the components we actually need, for example:

```bash
npx shadcn@latest add button input label dialog dropdown-menu tabs table badge
```

## Checks

After dependencies are installed:

```bash
npm run typecheck
npm run lint
npm run build
```
