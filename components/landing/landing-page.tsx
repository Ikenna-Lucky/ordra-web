"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  LockKeyhole,
  MapPin,
  PackageCheck,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";

type ModuleKind = "inventory" | "sales" | "purchasing" | "finance";

const pageShell =
  "mx-auto w-[min(1480px,calc(100%_-_var(--page-gutter)_-_var(--page-gutter)))]";
const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";
const eyebrowClass = `${displayFont} m-0 inline-flex items-center gap-2 text-[0.74rem] font-[850] uppercase tracking-[0.08em] text-[var(--green)]`;
const actionBase = `${displayFont} inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-current px-5 text-[0.92rem] font-[850] text-inherit no-underline transition duration-200 hover:-translate-y-px`;
const sectionHeadingClass = `${displayFont} mt-3 max-w-[21ch] text-[2.55rem] font-[380] leading-[1.15] text-[#22231f] max-[1180px]:text-[2.35rem] max-[860px]:text-[2.15rem] max-[560px]:text-[1.82rem] max-[560px]:leading-[1.12]`;

const modules = [
  {
    title: "Inventory",
    detail:
      "Promise, reserve, count, transfer, quarantine, and release stock with a movement trail.",
    kind: "inventory",
  },
  {
    title: "Sales",
    detail:
      "Move customer orders through approval, dispatch, invoice, payment, and returns.",
    kind: "sales",
  },
  {
    title: "Purchasing",
    detail:
      "Track purchase orders, receipts, supplier bills, and payment pressure in one lane.",
    kind: "purchasing",
  },
  {
    title: "Finance",
    detail:
      "Keep journals, bank matches, reports, and cash exceptions close to the work.",
    kind: "finance",
  },
] satisfies Array<{ title: string; detail: string; kind: ModuleKind }>;

const proof = [
  [
    "Tenant-safe",
    "Roles, permissions, branch scopes, and subscription state shape every action.",
  ],
  [
    "Audit-ready",
    "High-risk work shows state, owner, timestamp, next action, and business risk.",
  ],
  [
    "Nigeria-ready",
    "Naira values, local payment flows, branches, warehouses, and practical exports.",
  ],
];

function reveal(index = 0, reduced: boolean) {
  if (reduced) {
    return { initial: false, animate: { opacity: 1, y: 0 } };
  }

  return {
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay: index * 0.08 },
  };
}

function ModuleIllustration({ kind }: { kind: ModuleKind }) {
  const lineClass =
    "fill-none stroke-current stroke-[7] opacity-80 [stroke-linecap:round] [stroke-linejoin:round]";
  const accentClass =
    "fill-none stroke-[var(--green)] stroke-[8] [stroke-linecap:round] [stroke-linejoin:round]";
  const dotClass = "fill-[var(--acid)] stroke-[rgb(0_87_67_/_28%)] stroke-[4]";

  return (
    <svg
      className="h-auto w-[150px] text-[var(--green)]"
      viewBox="0 0 160 132"
      aria-hidden="true"
    >
      <rect
        className="fill-[rgb(0_123_95_/_8%)] stroke-[rgb(0_123_95_/_16%)] stroke-[1.5] transition group-hover:fill-[rgb(216_255_82_/_18%)] group-hover:stroke-[rgb(0_123_95_/_32%)]"
        x="12"
        y="10"
        width="136"
        height="112"
        rx="28"
      />
      {kind === "inventory" && (
        <>
          <path className={lineClass} d="M52 58 80 42l28 16-28 16-28-16Z" />
          <path className={lineClass} d="M52 58v32l28 16 28-16V58" />
          <path className={accentClass} d="M80 74v32" />
          <circle className={dotClass} cx="116" cy="36" r="10" />
        </>
      )}
      {kind === "sales" && (
        <>
          <path className={lineClass} d="M48 42h48l12 48H60L48 42Z" />
          <path className={lineClass} d="M58 58h44" />
          <path className={lineClass} d="M64 74h38" />
          <circle className={dotClass} cx="62" cy="102" r="8" />
          <circle className={dotClass} cx="102" cy="102" r="8" />
        </>
      )}
      {kind === "purchasing" && (
        <>
          <path className={lineClass} d="M56 36h44l16 16v50H56V36Z" />
          <path className={lineClass} d="M100 36v18h16" />
          <path className={accentClass} d="m68 78 12 12 24-30" />
          <path className={lineClass} d="M68 58h20" />
        </>
      )}
      {kind === "finance" && (
        <>
          <path
            className={lineClass}
            d="M48 54c0-12 14-20 32-20s32 8 32 20-14 20-32 20-32-8-32-20Z"
          />
          <path
            className={lineClass}
            d="M48 54v28c0 12 14 20 32 20s32-8 32-20V54"
          />
          <path
            className={lineClass}
            d="M48 68c0 12 14 20 32 20s32-8 32-20"
          />
          <path className={accentClass} d="M80 44v20" />
        </>
      )}
    </svg>
  );
}

export function LandingPage() {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <main className="min-h-screen overflow-x-hidden bg-[var(--background)] text-[var(--foreground)]">
      <section
        className="relative isolate min-h-screen overflow-hidden bg-[var(--deep)] text-[var(--ivory)]"
        id="top"
      >
        <video
          className="absolute inset-0 -z-30 h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          poster="/landing/ordra-operations-hero.png"
          aria-hidden="true"
        >
          <source
            src="/landing/warehouse-operations-hero.mp4"
            type="video/mp4"
          />
        </video>
        <div className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgb(5_12_9_/_84%)_0%,rgb(5_12_9_/_62%)_46%,rgb(5_12_9_/_28%)_100%),linear-gradient(0deg,rgb(5_12_9_/_82%)_0%,transparent_42%,rgb(5_12_9_/_42%)_100%)]" />

        <header
          className={`${pageShell} fixed inset-x-0 top-4 z-20 grid min-h-[72px] grid-cols-[auto_1fr_auto] items-center gap-4 rounded-full border border-[rgb(255_246_223_/_44%)] bg-[rgb(255_250_240_/_86%)] py-0.5 pr-2 pl-6 text-[var(--ink)] shadow-[0_18px_60px_rgb(5_12_9_/_18%)] backdrop-blur-[22px] max-[860px]:grid-cols-[1fr_auto] max-[560px]:left-[clamp(1.5rem,5vw,6.5rem)] max-[560px]:right-auto max-[560px]:w-auto max-[560px]:min-h-[58px] max-[560px]:grid-cols-[auto] max-[560px]:px-4`}
          aria-label="Site header"
        >
          <a href="#top" className="inline-flex items-center" aria-label="Ordra home">
            <OrdraLogo
              tone="primary"
              priority
              className="h-[68px] w-auto max-[860px]:h-[54px] max-[560px]:h-[46px]"
            />
          </a>
          <nav
            className="inline-flex items-center justify-center gap-6 max-[860px]:hidden"
            aria-label="Primary navigation"
          >
            {[
              ["#rail", "Handoff rail"],
              ["#modules", "Modules"],
              ["#proof", "Proof"],
              ["#pilot", "Pilot"],
            ].map(([href, label]) => (
              <a
                key={href}
                className={`${displayFont} text-[0.92rem] font-[850] text-[#596154] no-underline hover:text-[var(--ink)]`}
                href={href}
              >
                {label}
              </a>
            ))}
          </nav>
          <a
            className={`${actionBase} bg-[rgb(255_250_240_/_58%)] max-[560px]:hidden`}
            href="#pilot"
          >
            Join pilot
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </header>

        <div
          className={`${pageShell} grid min-h-screen grid-cols-[minmax(0,0.68fr)_minmax(260px,0.32fr)] items-end gap-8 pt-40 pb-24 max-[1180px]:min-h-0 max-[1180px]:grid-cols-1 max-[860px]:gap-6 max-[860px]:pt-8 max-[860px]:pb-12`}
        >
          <motion.div className="min-w-0 max-w-[940px]" {...reveal(0, reduceMotion)}>
            <p className={`${eyebrowClass} text-[var(--acid)] max-[560px]:items-start max-[560px]:text-[0.72rem] max-[560px]:leading-[1.45]`}>
              <ShieldCheck size={16} aria-hidden="true" />
              Nigeria-first operating system
            </p>
            <h1
              className={`${displayFont} mt-4 max-w-[13ch] text-[6.45rem] font-[850] leading-[0.93] tracking-0 max-[1180px]:text-6xl max-[860px]:text-5xl max-[560px]:max-w-[9.5ch] max-[560px]:text-[2.8rem] max-[560px]:leading-none`}
            >
              Run stock, sales, and cash without losing the day.
            </h1>
            <p className="mt-6 max-w-[740px] text-[1.2rem] leading-[1.62] font-[520] text-[rgb(255_246_223_/_80%)] max-[860px]:text-base max-[560px]:max-w-[32ch] max-[560px]:leading-[1.68]">
              Ordra gives growing Nigerian businesses one place to confirm
              inventory, approve work, collect payments, and see who owns the
              next move before small gaps become expensive mistakes.
            </p>
            <div className="mt-9 inline-flex flex-wrap items-center gap-3 max-[860px]:w-full max-[560px]:max-w-[330px]">
              <a className={`${actionBase} bg-[var(--green)] text-white max-[860px]:w-full`} href="#pilot">
                Request pilot access
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a
                className={`${actionBase} bg-[rgb(255_250_240_/_10%)] text-[var(--ivory)] max-[860px]:w-full`}
                href="#rail"
              >
                See the operating flow
              </a>
            </div>
          </motion.div>
          <motion.div
            className="mb-1 w-[min(34vw,430px)] min-w-[280px] justify-self-end self-end opacity-95 max-[860px]:w-[min(72vw,360px)] max-[860px]:min-w-0 max-[860px]:justify-self-start max-[560px]:hidden"
            {...reveal(1, reduceMotion)}
          >
            <Image
              className="block h-auto w-full rounded-[28px] border border-[rgb(255_246_223_/_24%)] shadow-[0_32px_90px_rgb(0_0_0_/_34%)]"
              src="/landing/ordra-dashboard-glimpse.png"
              alt="Generated preview of compact Ordra ERP dashboard panels"
              width={720}
              height={405}
              priority
            />
          </motion.div>
        </div>
      </section>

      <section className={`${pageShell} py-24 max-[860px]:py-16`} id="rail">
        <motion.div
          className="grid grid-cols-[minmax(0,0.68fr)_minmax(0,1fr)] items-start gap-12 max-[1180px]:grid-cols-1"
          {...reveal(0, reduceMotion)}
        >
          <p className={`${eyebrowClass} max-[560px]:items-start max-[560px]:text-[0.72rem] max-[560px]:leading-[1.45]`}>
            <PackageCheck size={16} aria-hidden="true" />
            Operating flow
          </p>
          <h2 className={sectionHeadingClass}>
            Every order gets a state, owner, next action, and money trail.
          </h2>
        </motion.div>
        <motion.div className="mt-10 flex justify-center" {...reveal(1, reduceMotion)}>
          <Image
            className="block h-auto w-[min(100%,1340px)] drop-shadow-[0_30px_65px_rgb(61_45_17_/_18%)]"
            src="/landing/handoff-rail-transparent.png"
            alt="Floating order handoff rail showing sales order, stock check, purchase approval, cash impact, and dispatch release"
            width={1428}
            height={598}
            sizes="(max-width: 980px) 100vw, 92vw"
          />
        </motion.div>
      </section>

      <section
        className={`${pageShell} grid grid-cols-[minmax(0,0.68fr)_minmax(0,1fr)] items-end gap-12 border-t border-[var(--line)] py-24 max-[1180px]:grid-cols-1 max-[860px]:py-16`}
        id="modules"
      >
        <div className="self-start">
          <p className={`${eyebrowClass} max-[560px]:items-start max-[560px]:text-[0.72rem] max-[560px]:leading-[1.45]`}>
            <Building2 size={16} aria-hidden="true" />
            Connected modules
          </p>
          <h2 className={sectionHeadingClass}>
            The ERP work buyers expect, arranged around daily decisions.
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-3 max-[860px]:grid-cols-1">
          {modules.map((module, index) => (
            <motion.article
              className="group grid min-h-[330px] content-between rounded-[26px] border border-[var(--line)] bg-[var(--paper)] p-5 transition duration-200 hover:-translate-y-1.5 hover:border-[rgb(0_123_95_/_58%)] hover:bg-[#fffdf6] hover:shadow-[0_28px_80px_rgb(45_35_18_/_13%)] max-[860px]:min-h-[280px]"
              key={module.title}
              {...reveal(index, reduceMotion)}
            >
              <ModuleIllustration kind={module.kind} />
              <h3 className={`${displayFont} m-0 text-[1.9rem] leading-none text-[var(--foreground)]`}>
                {module.title}
              </h3>
              <p className="m-0 leading-[1.55] text-[var(--muted)]">
                {module.detail}
              </p>
            </motion.article>
          ))}
        </div>
      </section>

      <section
        className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] items-center gap-16 bg-[var(--deep)] px-[max(1rem,calc((100vw-1480px)/2))] py-24 text-[var(--ivory)] max-[1180px]:grid-cols-1 max-[1180px]:gap-8 max-[860px]:py-16 max-[860px]:px-2"
        id="proof"
      >
        <div className="relative min-h-[620px] overflow-hidden rounded-[28px] border border-[rgb(255_246_223_/_18%)] max-[860px]:min-h-[420px]">
          <Image
            src="/landing/ordra-operations-hero.png"
            alt="Operations manager checking ERP information in a Nigerian wholesale workspace"
            fill
            sizes="(max-width: 980px) 100vw, 46vw"
            className="object-cover"
          />
        </div>
        <div>
          <p className={`${eyebrowClass} text-[var(--acid)] max-[560px]:items-start max-[560px]:text-[0.72rem] max-[560px]:leading-[1.45]`}>
            <UsersRound size={16} aria-hidden="true" />
            Designed for accountable teams
          </p>
          <h2 className={`${displayFont} mt-3 max-w-[11ch] text-[4.5rem] font-[850] leading-[0.93] tracking-0 max-[1180px]:text-6xl max-[860px]:text-5xl max-[560px]:text-[2.8rem] max-[560px]:leading-none`}>
            Owners see the day. Staff see the next move.
          </h2>
          <p className="max-w-[630px] text-[1.05rem] leading-[1.7] text-[rgb(255_246_223_/_72%)]">
            Ordra is shaped for teams that need accountable work, not another
            spreadsheet to chase. Stock, invoices, approvals, branches, and cash
            pressure stay connected.
          </p>
          <div className="mt-8 grid gap-4">
            {proof.map(([title, detail]) => (
              <article
                className="grid grid-cols-[auto_1fr] gap-3 border-t border-[rgb(255_246_223_/_14%)] pt-4"
                key={title}
              >
                <CheckCircle2
                  className="text-[var(--acid)]"
                  size={20}
                  aria-hidden="true"
                />
                <div>
                  <h3 className="m-0 text-base">{title}</h3>
                  <p className="mt-1 mb-0 leading-[1.55] text-[rgb(255_246_223_/_66%)]">
                    {detail}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className={`${pageShell} grid grid-cols-[minmax(0,0.68fr)_minmax(0,1fr)] items-center gap-12 py-24 max-[1180px]:grid-cols-1 max-[860px]:py-16`}
        id="pilot"
      >
        <div>
          <p className={`${eyebrowClass} max-[560px]:items-start max-[560px]:text-[0.72rem] max-[560px]:leading-[1.45]`}>
            <MapPin size={16} aria-hidden="true" />
            Pilot access
          </p>
          <h2 className={`${displayFont} mt-3 max-w-[13ch] text-[4.5rem] font-[850] leading-[0.93] tracking-0 max-[1180px]:text-6xl max-[860px]:text-5xl max-[560px]:text-[2.8rem] max-[560px]:leading-none`}>
            Bring one branch, one warehouse, and one finance workflow into the
            pilot.
          </h2>
        </div>
        <div className="grid gap-4 rounded-[28px] border border-[var(--ink)] bg-[var(--deep)] p-4 text-[var(--ivory)]">
          <OrdraLogo tone="ivory" className="h-10 w-auto" />
          <div className="grid grid-cols-[0.75fr_1.3fr_0.75fr] gap-3 max-[860px]:grid-cols-1">
            {[
              ["Best fit", "Multi-branch operators"],
              ["First setup", "Inventory, sales, approvals"],
              ["Focus", "Control before scale"],
            ].map(([label, value]) => (
              <div
                className="rounded-[18px] border border-[rgb(255_246_223_/_17%)] p-3.5"
                key={label}
              >
                <span className="m-0 text-[0.72rem] font-black uppercase tracking-[0.12em] text-[#b8c3ae]">
                  {label}
                </span>
                <strong className="mt-2 block [overflow-wrap:anywhere] font-['Cascadia_Mono','JetBrains_Mono',ui-monospace,monospace] text-[0.95rem]">
                  {value}
                </strong>
              </div>
            ))}
          </div>
          <button
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-0 bg-[var(--acid)] text-[var(--ink)] font-black"
            type="button"
          >
            <LockKeyhole size={16} aria-hidden="true" />
            Request pilot invite
          </button>
        </div>
      </section>

      <footer className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-end gap-8 border-t border-[rgb(255_246_223_/_16%)] bg-[var(--deep)] px-[clamp(1.5rem,5vw,6.5rem)] py-12 text-[var(--ivory)] max-[860px]:grid-cols-1">
        <div>
          <OrdraLogo tone="ivory" className="h-12 w-auto" />
          <p className="mt-4 mb-0 max-w-[620px] leading-[1.62] text-[rgb(255_246_223_/_68%)]">
            ERP for Nigerian businesses that need stock, sales, purchasing,
            approvals, and cash visibility in one accountable operating surface.
          </p>
        </div>
        <nav
          className="flex flex-wrap justify-end gap-3 max-[860px]:justify-start"
          aria-label="Footer navigation"
        >
          {[
            ["#rail", "Operating flow"],
            ["#modules", "Modules"],
            ["#proof", "Controls"],
            ["#pilot", "Pilot access"],
          ].map(([href, label]) => (
            <a
              className="font-extrabold text-[rgb(255_246_223_/_76%)] no-underline hover:text-[var(--acid)]"
              href={href}
              key={href}
            >
              {label}
            </a>
          ))}
        </nav>
      </footer>
    </main>
  );
}
