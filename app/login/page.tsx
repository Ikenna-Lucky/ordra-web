import Link from "next/link";
import { ArrowLeft, Building2, LockKeyhole, ShieldCheck } from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen bg-[var(--deep)] text-[var(--ivory)] lg:grid-cols-[minmax(0,0.88fr)_minmax(420px,0.62fr)]">
      <section className="relative isolate flex min-h-[44vh] flex-col justify-between overflow-hidden px-[clamp(1.5rem,5vw,6.5rem)] py-8 lg:min-h-screen">
        <div className="absolute inset-0 -z-20 bg-[linear-gradient(135deg,rgb(5_12_9)_0%,rgb(16_20_15)_48%,rgb(0_87_67)_140%)]" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_72%_28%,rgb(216_255_82_/_16%),transparent_28%),linear-gradient(0deg,rgb(5_12_9_/_78%),transparent_46%)]" />

        <div className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="Back to Ordra home">
            <OrdraLogo tone="ivory" priority className="h-20 w-auto" />
          </Link>
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[rgb(255_246_223_/_22%)] px-4 text-sm font-black text-[rgb(255_246_223_/_78%)] no-underline transition hover:border-[var(--acid)] hover:text-[var(--acid)]"
            href="/"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Landing
          </Link>
        </div>

        <div className="max-w-[760px] py-16 lg:pb-24">
          <p
            className={`${displayFont} m-0 inline-flex items-center gap-2 text-[0.74rem] font-[850] uppercase tracking-[0.08em] text-[var(--acid)]`}
          >
            <ShieldCheck size={16} aria-hidden="true" />
            Existing tenant access
          </p>
          <h1
            className={`${displayFont} mt-4 max-w-[11ch] text-[4.9rem] font-[820] leading-[0.96] max-[860px]:text-[3.2rem]`}
          >
            Sign in to your Ordra workspace.
          </h1>
          <p className="mt-6 max-w-[620px] text-[1.08rem] leading-[1.7] text-[rgb(255_246_223_/_72%)]">
            Use the tenant slug your team was given, then continue into the
            branch, warehouse, role, and subscription context attached to your
            account.
          </p>
        </div>
      </section>

      <section className="flex items-center bg-[var(--ivory)] px-[clamp(1.5rem,5vw,5rem)] py-12 text-[var(--ink)]">
        <div className="w-full max-w-[520px]">
          <div className="mb-8 inline-flex size-13 items-center justify-center rounded-3xl border border-[rgb(0_123_95_/_18%)] bg-[rgb(0_123_95_/_8%)] text-[var(--green)]">
            <LockKeyhole size={25} aria-hidden="true" />
          </div>
          <h2
            className={`${displayFont} m-0 text-[2.2rem] font-[430] leading-tight text-[var(--ink)]`}
          >
            Tenant login
          </h2>
          <p className="mt-3 mb-7 max-w-[30rem] leading-[1.65] text-[var(--muted)]">
            Ordra access is provisioned by workspace. New companies should
            request pilot access first.
          </p>

          <form className="grid gap-4">
            <label className="grid gap-2">
              <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                Tenant slug
              </span>
              <div className="relative">
                <Building2
                  className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
                  size={18}
                  aria-hidden="true"
                />
                <input
                  className="min-h-12 w-full rounded-full border border-[rgb(16_20_15_/_14%)] bg-white px-4 pr-4 pl-11 text-sm text-[var(--ink)] outline-none placeholder:text-[rgb(16_20_15_/_38%)] focus:border-[var(--green)]"
                  placeholder="acme-stores"
                  type="text"
                />
              </div>
            </label>
            <label className="grid gap-2">
              <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                Email
              </span>
              <input
                className="min-h-12 rounded-full border border-[rgb(16_20_15_/_14%)] bg-white px-4 text-sm text-[var(--ink)] outline-none placeholder:text-[rgb(16_20_15_/_38%)] focus:border-[var(--green)]"
                placeholder="owner@company.com"
                type="email"
              />
            </label>
            <label className="grid gap-2">
              <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                Password
              </span>
              <input
                className="min-h-12 rounded-full border border-[rgb(16_20_15_/_14%)] bg-white px-4 text-sm text-[var(--ink)] outline-none placeholder:text-[rgb(16_20_15_/_38%)] focus:border-[var(--green)]"
                placeholder="Enter your password"
                type="password"
              />
            </label>
            <button
              className="mt-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-0 bg-[var(--green)] text-white font-black shadow-[0_16px_40px_rgb(0_87_67_/_22%)]"
              type="submit"
            >
              Continue to workspace
            </button>
          </form>

          <div className="mt-6 rounded-[24px] border border-[rgb(0_123_95_/_16%)] bg-[rgb(0_123_95_/_5%)] p-4">
            <p className="m-0 text-sm leading-[1.6] text-[var(--muted)]">
              Need a new workspace?{" "}
              <Link
                className="font-black text-[var(--green)] no-underline hover:underline"
                href="/#pilot"
              >
                Request pilot access
              </Link>{" "}
              so the tenant, owner, branch, and warehouse scopes are set up
              cleanly.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
