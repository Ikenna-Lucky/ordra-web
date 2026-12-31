import Image from "next/image";
import { RequestAccessForm } from "./request-access-form";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Globe2,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";
export const metadata: import("next").Metadata = {
  title: "Request access",
  description:
    "Tell us about your team and the first workflow you want to run in Ordra.",
  alternates: { canonical: "/request-access" },
  openGraph: {
    type: "website",
    siteName: "Ordra",
    url: "/request-access",
    title: "Request access | Ordra",
    description:
      "Tell us about your team and the first workflow you want to run in Ordra.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Request access | Ordra",
    description:
      "Tell us about your team and the first workflow you want to run in Ordra.",
  },
};

export default function RequestAccessPage() {
  return (
    <main className="[--focus-ring:var(--acid)] relative isolate min-h-screen bg-[var(--deep)] text-[var(--ivory)]">
      <Image
        src="/landing/ordra-workspace-dashboard.png"
        alt="Ordra workspace setup preview with market profile, workflow checklist, and recent activity"
        fill
        priority
        sizes="100vw"
        className="fixed inset-0 -z-30 object-cover opacity-36 saturate-[0.72] contrast-[0.92]"
      />
      <div className="fixed inset-0 -z-20 bg-[linear-gradient(90deg,rgb(5_12_9_/_96%)_0%,rgb(5_12_9_/_84%)_44%,rgb(5_12_9_/_52%)_100%),linear-gradient(0deg,rgb(5_12_9)_0%,transparent_56%,rgb(5_12_9_/_58%)_100%)]" />

      <section className="mx-auto flex min-h-screen w-[min(1480px,calc(100%_-_var(--page-gutter)_-_var(--page-gutter)))] flex-col py-8 max-[560px]:py-6">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="Back to Ordra home">
            <OrdraLogo
              tone="ivory"
              priority
              className="h-20 w-auto max-[560px]:h-12"
            />
          </Link>
          <div className="flex items-center gap-2 max-[560px]:gap-1">
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[rgb(255_246_223_/_22%)] px-4 text-sm font-black text-[rgb(255_246_223_/_78%)] no-underline transition hover:border-[var(--acid)] hover:text-[var(--acid)] max-[560px]:px-3 max-[560px]:text-xs"
              href="/login"
            >
              Sign in
            </Link>
            <Link
              aria-label="Home"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[rgb(255_246_223_/_22%)] px-4 text-sm font-black text-[rgb(255_246_223_/_78%)] no-underline transition hover:border-[var(--acid)] hover:text-[var(--acid)] max-[560px]:px-3"
              href="/"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span className="max-[560px]:hidden">Home</span>
            </Link>
          </div>
        </header>

        <div className="grid flex-1 grid-cols-[minmax(0,0.78fr)_minmax(430px,0.52fr)] items-center gap-14 py-12 max-[1100px]:grid-cols-1 max-[1100px]:gap-8 max-[560px]:gap-6 max-[560px]:py-8">
          <div className="max-w-[820px]">
            <p
              className={`${displayFont} m-0 inline-flex items-center gap-2 text-[0.74rem] font-[850] uppercase tracking-[0.08em] text-[var(--acid)]`}
            >
              <ShieldCheck size={16} aria-hidden="true" />
              Request a workspace
            </p>
            <h1
              className={`${displayFont} mt-4 max-w-[19ch] text-[4.45rem] font-[390] leading-[1.02] tracking-0 max-[1180px]:text-[3.75rem] max-[720px]:text-[2.8rem] max-[560px]:mt-3 max-[560px]:text-[2.2rem]`}
            >
              Tell us about your business.
            </h1>
            <p className="mt-6 max-w-[600px] text-[1.08rem] leading-[1.72] text-[rgb(255_246_223_/_72%)] max-[560px]:mt-4 max-[560px]:text-[0.95rem] max-[560px]:leading-[1.55]">
              Ordra is invite-first. Tell us what your team needs. After
              reviewing your request, we’ll email you about setting up your
              workspace.
            </p>

            <div className="mt-9 flex max-w-[640px] flex-wrap gap-3 max-[560px]:hidden">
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

          <aside className="min-w-0 [--focus-ring:var(--green-dark)] rounded-[34px] border border-[rgb(255_246_223_/_28%)] bg-[rgb(255_250_240_/_92%)] p-5 text-[var(--ink)] shadow-[0_34px_120px_rgb(0_0_0_/_36%)] backdrop-blur-2xl max-[560px]:rounded-[22px] max-[560px]:p-4">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p
                  className={`${displayFont} m-0 text-[1.48rem] font-[420] text-[var(--ink)]`}
                >
                  Your business details
                </p>
                <p className="mt-2 mb-0 max-w-[32rem] text-sm leading-[1.65] text-[var(--muted)]">
                  Help us understand your team and how you work.
                </p>
              </div>
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[rgb(0_123_95_/_9%)] text-[var(--green)] max-[560px]:hidden">
                <CheckCircle2 size={21} aria-hidden="true" />
              </span>
            </div>

            <RequestAccessForm />

            <p className="mt-5 mb-0 rounded-[22px] border border-[rgb(0_123_95_/_16%)] bg-[rgb(0_123_95_/_5%)] p-4 text-sm leading-[1.6] text-[var(--muted)]">
              After approval, the owner receives a secure invitation to choose a
              password. We’ll then help you configure any additional locations
              and workflows.
            </p>
          </aside>
        </div>
      </section>
    </main>
  );
}
