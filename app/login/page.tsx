import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";
import { LoginForm } from "./login-form";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

export const metadata = {
  title: "Sign in",
  description: "Sign in to your Ordra workspace.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="grid min-h-screen bg-[var(--deep)] text-[var(--ivory)] lg:grid-cols-[minmax(0,0.78fr)_minmax(440px,0.56fr)]">
      <section className="relative isolate flex min-h-[52vh] flex-col justify-between overflow-hidden px-[clamp(1.5rem,5vw,6rem)] py-8 max-lg:min-h-0 max-[560px]:py-6 lg:min-h-screen">
        <Image
          src="/landing/ordra-first-day-workspace.webp"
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

        <div className="max-w-[760px] py-16 max-lg:pt-10 max-lg:pb-8 max-[560px]:pt-8 max-[560px]:pb-4 lg:pb-24">
          <p
            className={`${displayFont} m-0 inline-flex items-center gap-2 text-[0.74rem] font-[850] uppercase tracking-[0.08em] text-[var(--acid)]`}
          >
            <ShieldCheck size={16} aria-hidden="true" />
            Invite-only workspace access
          </p>
          <h1
            className={`${displayFont} mt-4 max-w-[12ch] text-[4.7rem] font-[430] leading-[1.02] tracking-0 max-lg:max-w-[18ch] max-[860px]:text-[3rem] max-[560px]:text-[2.45rem]`}
          >
            Continue where your team left off.
          </h1>
          <p className="mt-6 max-w-[620px] text-[1.08rem] leading-[1.7] text-[rgb(255_246_223_/_72%)] max-[560px]:mt-4 max-[560px]:text-[0.95rem] max-[560px]:leading-[1.55]">
            Sign in with the workspace slug from your invite. Ordra loads the
            tenant, market, role, branch, warehouse, and subscription context
            attached to your account.
          </p>
        </div>

        <div className="grid max-w-[760px] grid-cols-3 gap-3 pb-2 max-lg:hidden">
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

      <section className="flex items-center bg-[var(--ivory)] px-[clamp(1.5rem,5vw,5rem)] py-12 text-[var(--ink)] max-[560px]:py-8">
        <div className="w-full max-w-[520px]">
          <div className="mb-8 inline-flex size-13 items-center justify-center rounded-3xl border border-[rgb(0_123_95_/_18%)] bg-[rgb(0_123_95_/_8%)] text-[var(--green)] max-[560px]:hidden">
            <LockKeyhole size={25} aria-hidden="true" />
          </div>
          <h2
            className={`${displayFont} m-0 text-[2.2rem] font-[430] leading-tight text-[var(--ink)] max-[560px]:text-[1.9rem]`}
          >
            Sign in
          </h2>
          <p className="mt-3 mb-7 max-w-[30rem] leading-[1.65] text-[var(--muted)]">
            Enter your workspace slug, work email, and password.
          </p>

          <LoginForm />
        </div>
      </section>
    </main>
  );
}
