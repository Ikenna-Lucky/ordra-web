import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";
const fieldClass =
  "min-h-12 w-full rounded-full border border-[rgb(16_20_15_/_14%)] bg-white px-4 text-sm text-[var(--ink)] outline-none placeholder:text-[rgb(16_20_15_/_38%)] focus:border-[var(--green)]";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen bg-[var(--deep)] text-[var(--ivory)] lg:grid-cols-[minmax(0,0.78fr)_minmax(440px,0.56fr)]">
      <section className="relative isolate flex min-h-[52vh] flex-col justify-between overflow-hidden px-[clamp(1.5rem,5vw,6rem)] py-8 lg:min-h-screen">
        <Image
          src="/landing/ordra-first-day-workspace.png"
          alt="Ordra workspace screen with setup checklist and operating activity"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 58vw"
          className="-z-30 object-cover opacity-45 saturate-[0.78]"
        />
        <div className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgb(5_12_9_/_94%),rgb(5_12_9_/_78%)_46%,rgb(5_12_9_/_50%)),linear-gradient(0deg,rgb(5_12_9)_0%,transparent_58%)]" />

        <div className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="Back to Ordra home">
            <OrdraLogo
              tone="ivory"
              priority
              className="h-20 w-auto max-[560px]:h-16"
            />
          </Link>
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[rgb(255_246_223_/_22%)] px-4 text-sm font-black text-[rgb(255_246_223_/_78%)] no-underline transition hover:border-[var(--acid)] hover:text-[var(--acid)]"
            href="/"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Home
          </Link>
        </div>

        <div className="max-w-[760px] py-16 lg:pb-24">
          <p
            className={`${displayFont} m-0 inline-flex items-center gap-2 text-[0.74rem] font-[850] uppercase tracking-[0.08em] text-[var(--acid)]`}
          >
            <ShieldCheck size={16} aria-hidden="true" />
            Invite-only workspace access
          </p>
          <h1
            className={`${displayFont} mt-4 max-w-[12ch] text-[4.7rem] font-[430] leading-[1.02] tracking-0 max-[860px]:text-[3rem]`}
          >
            Continue where your team left off.
          </h1>
          <p className="mt-6 max-w-[620px] text-[1.08rem] leading-[1.7] text-[rgb(255_246_223_/_72%)]">
            Sign in with the workspace slug from your invite. Ordra loads the
            tenant, market, role, branch, warehouse, and subscription context
            attached to your account.
          </p>
        </div>

        <div className="grid max-w-[760px] grid-cols-3 gap-3 pb-2 max-[720px]:grid-cols-1">
          {[
            ["Market", "Currency and payment route ready"],
            ["Access", "Role and branch scope enforced"],
            ["Trail", "Every action tied to an owner"],
          ].map(([label, value]) => (
            <div
              className="rounded-2xl border border-[rgb(255_246_223_/_14%)] bg-[rgb(255_246_223_/_7%)] p-4 backdrop-blur-md"
              key={label}
            >
              <span className="text-[0.68rem] font-black uppercase tracking-[0.1em] text-[var(--acid)]">
                {label}
              </span>
              <strong className="mt-1 block text-sm font-semibold text-[var(--ivory)]">
                {value}
              </strong>
            </div>
          ))}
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
            Sign in
          </h2>
          <p className="mt-3 mb-7 max-w-[30rem] leading-[1.65] text-[var(--muted)]">
            For teams that already have an Ordra workspace. New companies should
            request access first so setup starts with the right market and
            operating scope.
          </p>

          <form className="grid gap-4">
            <label className="grid gap-2">
              <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                Workspace slug
              </span>
              <div className="relative">
                <Building2
                  className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
                  size={18}
                  aria-hidden="true"
                />
                <input
                  className={`${fieldClass} pl-11`}
                  placeholder="northline-supply"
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
            <label className="grid gap-2">
              <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                Password
              </span>
              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
                  size={18}
                  aria-hidden="true"
                />
                <input
                  className={`${fieldClass} pl-11`}
                  placeholder="Enter your password"
                  type="password"
                />
              </div>
            </label>
            <button
              className="mt-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-0 bg-[var(--green)] text-white font-black shadow-[0_16px_40px_rgb(0_87_67_/_22%)]"
              type="submit"
            >
              Continue to workspace
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>

          <div className="mt-6 rounded-[24px] border border-[rgb(0_123_95_/_16%)] bg-[rgb(0_123_95_/_5%)] p-4">
            <p className="m-0 text-sm leading-[1.6] text-[var(--muted)]">
              No workspace yet?{" "}
              <Link
                className="font-black text-[var(--green)] no-underline hover:underline"
                href="/request-access"
              >
                Request access
              </Link>{" "}
              and we will prepare the workspace before your first invite.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
