import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Globe2,
  Mail,
  MapPinned,
  PackageCheck,
  Route,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";
const fieldClass =
  "min-h-12 w-full rounded-full border border-[rgb(16_20_15_/_14%)] bg-[rgb(255_250_240_/_92%)] px-4 text-sm text-[var(--ink)] outline-none placeholder:text-[rgb(16_20_15_/_38%)] focus:border-[var(--green)]";

const setupSteps = [
  ["Review", "We read the operating scope."],
  ["Configure", "Market, currency, routes, and locations are prepared."],
  ["Invite", "The owner enters a workspace with the first workflow ready."],
];

export default function RequestAccessPage() {
  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[var(--deep)] text-[var(--ivory)]">
      <Image
        src="/landing/ordra-first-day-workspace.png"
        alt="Ordra workspace setup preview with market profile, workflow checklist, and recent activity"
        fill
        priority
        sizes="100vw"
        className="-z-30 object-cover opacity-36 saturate-[0.72] contrast-[0.92] fixed"
      />
      <div className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgb(5_12_9_/_96%)_0%,rgb(5_12_9_/_84%)_44%,rgb(5_12_9_/_52%)_100%),linear-gradient(0deg,rgb(5_12_9)_0%,transparent_56%,rgb(5_12_9_/_58%)_100%)]" />

      <section className="mx-auto flex min-h-screen w-[min(1480px,calc(100%_-_var(--page-gutter)_-_var(--page-gutter)))] flex-col py-8">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="Back to Ordra home">
            <OrdraLogo
              tone="ivory"
              priority
              className="h-20 w-auto max-[560px]:h-16"
            />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[rgb(255_246_223_/_22%)] px-4 text-sm font-black text-[rgb(255_246_223_/_78%)] no-underline transition hover:border-[var(--acid)] hover:text-[var(--acid)]"
              href="/login"
            >
              Sign in
            </Link>
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[rgb(255_246_223_/_22%)] px-4 text-sm font-black text-[rgb(255_246_223_/_78%)] no-underline transition hover:border-[var(--acid)] hover:text-[var(--acid)]"
              href="/"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Home
            </Link>
          </div>
        </header>

        <div className="grid flex-1 grid-cols-[minmax(0,0.78fr)_minmax(430px,0.52fr)] items-center gap-14 py-12 max-[1100px]:grid-cols-1">
          <div className="max-w-[820px]">
            <p
              className={`${displayFont} m-0 inline-flex items-center gap-2 text-[0.74rem] font-[850] uppercase tracking-[0.08em] text-[var(--acid)]`}
            >
              <ShieldCheck size={16} aria-hidden="true" />
              Controlled workspace setup
            </p>
            <h1
              className={`${displayFont} mt-4 max-w-[20ch] text-[4.75rem] font-[390] leading-[1.02] tracking-0 max-[1180px]:text-[4rem] max-[720px]:text-[3rem]`}
            >
              Start with the system already shaped around your work.
            </h1>
            <p className="mt-6 max-w-[650px] text-[1.12rem] leading-[1.75] text-[rgb(255_246_223_/_72%)]">
              Ordra is invite-first. Before the first owner signs in, the
              workspace is prepared with a market profile, currency policy,
              payment route, locations, warehouse reality, and one operating
              lane your team can actually test.
            </p>

            <div className="mt-10 grid max-w-[760px] grid-cols-3 gap-3 max-[760px]:grid-cols-1">
              {setupSteps.map(([title, detail], index) => (
                <article
                  className="rounded-2xl border border-[rgb(255_246_223_/_14%)] bg-[rgb(255_246_223_/_7%)] p-4 backdrop-blur-md"
                  key={title}
                >
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-[var(--acid)] text-sm font-black text-[var(--deep)]">
                    {index + 1}
                  </span>
                  <h2 className="mt-4 mb-1 text-base font-semibold text-[var(--ivory)]">
                    {title}
                  </h2>
                  <p className="m-0 text-sm leading-[1.55] text-[rgb(255_246_223_/_66%)]">
                    {detail}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-10 flex max-w-[760px] flex-wrap gap-3">
              {[
                ["Market-aware billing", Globe2],
                ["Role-scoped access", UsersRound],
                ["Auditable setup", ClipboardCheck],
              ].map(([label, Icon]) => (
                <span
                  className="inline-flex items-center gap-2 rounded-full border border-[rgb(255_246_223_/_16%)] bg-[rgb(255_246_223_/_8%)] px-4 py-2 text-sm font-semibold text-[rgb(255_246_223_/_76%)]"
                  key={label as string}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label as string}
                </span>
              ))}
            </div>
          </div>

          <aside className="rounded-[34px] border border-[rgb(255_246_223_/_28%)] bg-[rgb(255_250_240_/_92%)] p-5 text-[var(--ink)] shadow-[0_34px_120px_rgb(0_0_0_/_36%)] backdrop-blur-2xl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p
                  className={`${displayFont} m-0 text-[1.48rem] font-[420] text-[var(--ink)]`}
                >
                  Workspace setup brief
                </p>
                <p className="mt-2 mb-0 max-w-[32rem] text-sm leading-[1.65] text-[var(--muted)]">
                  Enough context to prepare the first invite properly.
                </p>
              </div>
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[rgb(0_123_95_/_9%)] text-[var(--green)]">
                <CheckCircle2 size={21} aria-hidden="true" />
              </span>
            </div>

            <form className="grid gap-4">
              <label className="grid gap-2">
                <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                  Company
                </span>
                <div className="relative">
                  <Building2
                    className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
                    size={18}
                    aria-hidden="true"
                  />
                  <input
                    className={`${fieldClass} pl-11`}
                    placeholder="Northline Supply Co."
                    type="text"
                  />
                </div>
              </label>

              <label className="grid gap-2">
                <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                  Work email
                </span>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
                    size={18}
                    aria-hidden="true"
                  />
                  <input
                    className={`${fieldClass} pl-11`}
                    placeholder="owner@company.com"
                    type="email"
                  />
                </div>
              </label>

              <div className="grid grid-cols-2 gap-3 max-[720px]:grid-cols-1">
                <label className="grid gap-2">
                  <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                    Market
                  </span>
                  <div className="relative">
                    <Globe2
                      className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
                      size={18}
                      aria-hidden="true"
                    />
                    <select className={`${fieldClass} appearance-none pl-11`}>
                      <option>United States - USD</option>
                      <option>United Kingdom - GBP</option>
                      <option>European Union - EUR</option>
                      <option>Nigeria - NGN</option>
                      <option>Other market</option>
                    </select>
                  </div>
                </label>
                <label className="grid gap-2">
                  <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                    Locations
                  </span>
                  <div className="relative">
                    <MapPinned
                      className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
                      size={18}
                      aria-hidden="true"
                    />
                    <select className={`${fieldClass} appearance-none pl-11`}>
                      <option>1 location</option>
                      <option>2 to 5 locations</option>
                      <option>6+ locations</option>
                      <option>Multi-market rollout</option>
                    </select>
                  </div>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 max-[720px]:grid-cols-1">
                <label className="grid gap-2">
                  <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                    Stock setup
                  </span>
                  <div className="relative">
                    <PackageCheck
                      className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
                      size={18}
                      aria-hidden="true"
                    />
                    <select className={`${fieldClass} appearance-none pl-11`}>
                      <option>Single warehouse</option>
                      <option>Multiple warehouses</option>
                      <option>Warehouse + shop floors</option>
                      <option>No stock module yet</option>
                    </select>
                  </div>
                </label>
                <label className="grid gap-2">
                  <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                    First workflow
                  </span>
                  <div className="relative">
                    <Route
                      className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
                      size={18}
                      aria-hidden="true"
                    />
                    <select className={`${fieldClass} appearance-none pl-11`}>
                      <option>Stock promise to dispatch</option>
                      <option>Purchase approval to payment</option>
                      <option>Invoice to reconciliation</option>
                      <option>Transfers and stock counts</option>
                    </select>
                  </div>
                </label>
              </div>

              <button
                className="mt-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-0 bg-[var(--green)] text-white font-black shadow-[0_16px_40px_rgb(0_87_67_/_22%)]"
                type="submit"
              >
                Send access request
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>

            <p className="mt-5 mb-0 rounded-[22px] border border-[rgb(0_123_95_/_16%)] bg-[rgb(0_123_95_/_5%)] p-4 text-sm leading-[1.6] text-[var(--muted)]">
              After review, we invite the first owner into a prepared workspace
              with market settings, roles, locations, and the first workflow
              already configured.
            </p>
          </aside>
        </div>
      </section>
    </main>
  );
}
