import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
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
  "min-h-12 w-full rounded-full border border-[rgb(16_20_15_/_14%)] bg-white px-4 text-sm text-[var(--ink)] outline-none placeholder:text-[rgb(16_20_15_/_38%)] focus:border-[var(--green)]";

const setupItems = [
  ["Market profile", "Country, currency, locale, tax label"],
  ["Operating scope", "Locations, warehouse reality, first workflow"],
  ["Access model", "Owner invite, role scopes, controlled rollout"],
];

export default function RequestAccessPage() {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <section className="grid min-h-screen lg:grid-cols-[minmax(420px,0.62fr)_minmax(0,0.9fr)]">
        <div className="flex flex-col justify-between px-[clamp(1.5rem,5vw,5rem)] py-8">
          <div className="flex items-center justify-between gap-4">
            <Link href="/" aria-label="Back to Ordra home">
              <OrdraLogo
                tone="primary"
                priority
                className="h-20 w-auto max-[560px]:h-16"
              />
            </Link>
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[rgb(16_20_15_/_14%)] px-4 text-sm font-black text-[var(--muted)] no-underline transition hover:border-[var(--green)] hover:text-[var(--green)]"
              href="/"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Home
            </Link>
          </div>

          <div className="py-14">
            <p
              className={`${displayFont} m-0 inline-flex items-center gap-2 text-[0.74rem] font-[850] uppercase tracking-[0.08em] text-[var(--green)]`}
            >
              <ShieldCheck size={16} aria-hidden="true" />
              Controlled workspace setup
            </p>
            <h1
              className={`${displayFont} mt-4 max-w-[11ch] text-[4.35rem] font-[390] leading-[1.02] tracking-0 text-[var(--ink)] max-[860px]:text-[3rem]`}
            >
              Request access to Ordra.
            </h1>
            <p className="mt-6 max-w-[620px] text-[1.08rem] leading-[1.7] text-[var(--muted)]">
              Ordra is not open signup yet. We prepare the tenant first, then
              invite the owner into a workspace with market, currency, branches,
              warehouses, and the first workflow already shaped.
            </p>

            <div className="mt-8 grid gap-4">
              {setupItems.map(([title, detail]) => (
                <article
                  className="grid grid-cols-[44px_1fr] gap-4 border-t border-[rgb(16_20_15_/_12%)] pt-4"
                  key={title}
                >
                  <span className="inline-flex size-11 items-center justify-center rounded-2xl border border-[rgb(0_123_95_/_18%)] bg-[rgb(0_123_95_/_7%)] text-[var(--green)]">
                    <CheckCircle2 size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="m-0 text-base font-semibold text-[var(--ink)]">
                      {title}
                    </h2>
                    <p className="mt-1 mb-0 leading-[1.55] text-[var(--muted)]">
                      {detail}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <p className="m-0 text-sm text-[var(--muted)]">
            Already invited?{" "}
            <Link
              className="font-black text-[var(--green)] no-underline hover:underline"
              href="/login"
            >
              Sign in
            </Link>
          </p>
        </div>

        <div className="relative isolate flex items-center overflow-hidden bg-[var(--deep)] px-[clamp(1.5rem,5vw,5rem)] py-12 text-[var(--ivory)]">
          <Image
            src="/landing/ordra-first-day-workspace.png"
            alt="Ordra workspace setup preview with market profile, workflow checklist, and recent activity"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 58vw"
            className="-z-30 object-cover opacity-30 saturate-[0.7]"
          />
          <div className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgb(5_12_9_/_94%),rgb(5_12_9_/_72%)_52%,rgb(5_12_9_/_48%))]" />

          <div className="w-full max-w-[720px] rounded-[32px] border border-[rgb(255_246_223_/_20%)] bg-[rgb(255_246_223_/_92%)] p-5 text-[var(--ink)] shadow-[0_34px_110px_rgb(0_0_0_/_34%)] backdrop-blur-xl">
            <div className="grid gap-5 rounded-[24px] bg-white p-5">
              <div>
                <p
                  className={`${displayFont} m-0 text-[1.42rem] font-[420] text-[var(--ink)]`}
                >
                  Workspace access brief
                </p>
                <p className="mt-2 mb-0 text-sm leading-[1.65] text-[var(--muted)]">
                  Tell us enough to prepare the first workspace properly. The
                  first invite should arrive with context, not empty screens.
                </p>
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

                <div className="grid grid-cols-2 gap-3 max-[720px]:grid-cols-1">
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
                        <option>United States · USD</option>
                        <option>United Kingdom · GBP</option>
                        <option>European Union · EUR</option>
                        <option>Nigeria · NGN</option>
                        <option>Other market</option>
                      </select>
                    </div>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3 max-[720px]:grid-cols-1">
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
                </div>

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
                      <option>Purchase approval to supplier payment</option>
                      <option>Invoice to bank reconciliation</option>
                      <option>Branch transfers and stock counts</option>
                    </select>
                  </div>
                </label>

                <button
                  className="mt-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-0 bg-[var(--green)] text-white font-black shadow-[0_16px_40px_rgb(0_87_67_/_22%)]"
                  type="submit"
                >
                  Send access request
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </form>

              <div className="grid grid-cols-[44px_1fr] gap-3 rounded-[22px] border border-[rgb(0_123_95_/_16%)] bg-[rgb(0_123_95_/_5%)] p-4">
                <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-white text-[var(--green)]">
                  <UsersRound size={20} aria-hidden="true" />
                </span>
                <p className="m-0 text-sm leading-[1.6] text-[var(--muted)]">
                  After review, the first owner receives an invite into a
                  prepared workspace with market settings, roles, and the first
                  workflow already configured.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
