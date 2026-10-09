"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  ExternalLink,
  Globe2,
  LockKeyhole,
  PackageCheck,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";

type ModuleKind = "inventory" | "sales" | "purchasing" | "finance";

const pageShell =
  "mx-auto w-[min(1480px,calc(100%_-_var(--page-gutter)_-_var(--page-gutter)))]";
const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";
const eyebrowClass = `${displayFont} m-0 inline-flex items-center gap-2 text-[0.74rem] font-[850] uppercase tracking-[0.08em] text-[var(--green)]`;
const actionBase = `${displayFont} inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-current px-5 text-[0.92rem] font-[850] text-inherit no-underline transition duration-200 hover:-translate-y-px`;
const sectionHeadingClass = `${displayFont} mt-3 max-w-[30ch] text-[2.55rem] font-[380] leading-[1.15] text-[#22231f] max-[1180px]:text-[2.35rem] max-[860px]:text-[2.15rem] max-[560px]:text-[1.82rem] max-[560px]:leading-[1.12]`;

const modules = [
  {
    title: "Inventory",
    detail:
      "Promise, reserve, count, transfer, quarantine, and release stock with a movement trail.",
    kind: "inventory",
    iconSrc: "/landing/module-inventory.png",
  },
  {
    title: "Sales",
    detail:
      "Move customer orders through approval, dispatch, invoice, payment, and returns.",
    kind: "sales",
    iconSrc: "/landing/module-sales.png",
  },
  {
    title: "Purchasing",
    detail:
      "Track purchase orders, receipts, supplier bills, and payment pressure in one lane.",
    kind: "purchasing",
    iconSrc: "/landing/module-purchasing.png",
  },
  {
    title: "Finance",
    detail:
      "Keep journals, bank matches, reports, and cash exceptions close to the work.",
    kind: "finance",
    iconSrc: "/landing/module-finance.png",
  },
] satisfies Array<{
  title: string;
  detail: string;
  kind: ModuleKind;
  iconSrc: string;
}>;

const proof: Array<[string, string, LucideIcon]> = [
  [
    "Tenant-safe",
    "Roles, permissions, branch scopes, and subscription state shape every action.",
    ShieldCheck,
  ],
  [
    "Audit-ready",
    "High-risk work shows state, owner, timestamp, next action, and business risk.",
    ClipboardCheck,
  ],
  [
    "Market-aware",
    "Currencies, payment providers, document rules, and tenant settings adapt by market.",
    Globe2,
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

export function LandingPage() {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <main className="min-h-screen overflow-x-hidden bg-[var(--background)] text-[var(--foreground)]">
      <header
        className={`${pageShell} fixed inset-x-0 top-4 z-[100] grid min-h-[72px] grid-cols-[auto_1fr_auto] items-center gap-4 rounded-full border border-[rgb(255_246_223_/_44%)] bg-[rgb(255_250_240_/_86%)] py-0.5 pr-2 pl-6 text-[var(--ink)] shadow-[0_18px_60px_rgb(5_12_9_/_18%)] backdrop-blur-[22px] max-[860px]:grid-cols-[1fr_auto] max-[560px]:left-[clamp(1.5rem,5vw,6.5rem)] max-[560px]:right-auto max-[560px]:w-auto max-[560px]:min-h-[58px] max-[560px]:grid-cols-[auto] max-[560px]:px-4`}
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
            ["#pilot", "Access"],
          ].map(([href, label]) => (
            <a
              key={href}
              className={`${displayFont} text-[1.05rem] font-medium text-[#596154] no-underline hover:text-[var(--ink)]`}
              href={href}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="inline-flex items-center justify-end gap-2 max-[560px]:hidden">
          <a
            className={`${displayFont} inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-4 text-[0.92rem] font-[850] text-[#4c554a] no-underline transition duration-200 hover:text-[var(--ink)]`}
            href="/login"
          >
            Login
            <ExternalLink size={15} aria-hidden="true" />
          </a>
          <a className={`${actionBase} bg-[rgb(255_250_240_/_58%)]`} href="#pilot">
            Request access
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </header>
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

        <div
          className={`${pageShell} grid min-h-screen grid-cols-[minmax(0,0.68fr)_minmax(260px,0.32fr)] items-end gap-8 pt-40 pb-35 max-[1180px]:min-h-0 max-[1180px]:grid-cols-1 max-[860px]:gap-6 max-[860px]:pt-8 max-[860px]:pb-12`}
        >
          <motion.div
            className="min-w-0 max-w-[940px]"
            {...reveal(0, reduceMotion)}
          >
            <p
              className={`${eyebrowClass} text-[var(--acid)] max-[560px]:items-start max-[560px]:text-[0.72rem] max-[560px]:leading-[1.45]`}
            >
              <ShieldCheck size={16} aria-hidden="true" />
              Global-ready operating system
            </p>
            <h1
              className={`${displayFont} mt-4 max-w-[840px] text-[4.65rem] font-[430] leading-[1.02] tracking-0 text-[rgb(255_246_223_/_94%)] max-[1180px]:text-[4rem] max-[860px]:text-[3rem] max-[560px]:max-w-[11ch] max-[560px]:text-[2.34rem] max-[560px]:leading-[1.06]`}
            >
              Run stock, sales, and cash on one accountable trail.
            </h1>
            <p
              className={`${displayFont} mt-5 max-w-[850px] text-[1.88rem] font-[360] leading-[1.22] text-[rgb(255_246_223_/_72%)] max-[1180px]:text-[1.62rem] max-[860px]:text-[1.28rem] max-[560px]:max-w-[31ch] max-[560px]:text-[1.08rem] max-[560px]:leading-[1.38]`}
            >
              Confirm inventory, approve purchasing, release orders, send
              invoices, collect payments, and know who owns the next move.
            </p>
            <div className="mt-10 inline-flex flex-wrap items-center gap-3 max-[860px]:w-full max-[560px]:max-w-[330px]">
              <a
                className={`${actionBase} bg-[var(--green)] text-white max-[860px]:w-full`}
                href="#pilot"
              >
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
          <p
            className={`${eyebrowClass} max-[560px]:items-start max-[560px]:text-[0.72rem] max-[560px]:leading-[1.45]`}
          >
            <PackageCheck size={16} aria-hidden="true" />
            Operating flow
          </p>
          <h2 className={sectionHeadingClass}>
            Every order gets a state, owner, next action, and money trail.
          </h2>
        </motion.div>
        <motion.div
          className="mt-10 flex justify-center"
          {...reveal(1, reduceMotion)}
        >
          <Image
            className="block h-auto w-[min(100%,1340px)]"
            src="/landing/handoff-rail-centered.png"
            alt="Floating order handoff rail showing sales order, stock check, purchase approval, cash impact, and dispatch release"
            width={1427}
            height={793}
            sizes="(max-width: 980px) 100vw, 92vw"
          />
        </motion.div>
      </section>

      <section
        className={`${pageShell} grid grid-cols-[minmax(0,0.68fr)_minmax(0,1fr)] items-end gap-12 border-t border-[var(--line)] py-24 max-[1180px]:grid-cols-1 max-[860px]:py-16`}
        id="modules"
      >
        <div className="self-start">
          <p
            className={`${eyebrowClass} max-[560px]:items-start max-[560px]:text-[0.72rem] max-[560px]:leading-[1.45]`}
          >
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
              className="group grid min-h-[360px] content-between overflow-hidden rounded-[26px] border border-[var(--line)] bg-[var(--paper)] p-4 transition duration-200 hover:-translate-y-1.5 hover:border-[rgb(0_123_95_/_58%)] hover:bg-[#fffdf6] hover:shadow-[0_28px_80px_rgb(45_35_18_/_13%)] max-[860px]:min-h-[300px]"
              key={module.title}
              {...reveal(index, reduceMotion)}
            >
              <div className="grid min-h-[250px] place-items-center overflow-hidden rounded-[24px] border border-[rgb(0_123_95_/_10%)] bg-[#fff8e8] shadow-[inset_0_1px_0_rgb(255_255_255_/_80%)] transition duration-200 group-hover:scale-[1.015] max-[860px]:min-h-[220px]">
                <Image
                  className="h-auto w-[82%] max-w-[320px]"
                  src={module.iconSrc}
                  alt={`${module.title} module illustrated icon`}
                  width={420}
                  height={360}
                />
              </div>
              <h3
                className={`${displayFont} m-0 pt-5 text-[1.9rem] leading-none text-[var(--foreground)]`}
              >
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
        className="w-full bg-[var(--deep)] py-24 text-[var(--ivory)] max-[860px]:py-16"
        id="proof"
      >
        <div
          className={`${pageShell} grid grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] items-center gap-16 max-[1180px]:grid-cols-1 max-[1180px]:gap-8`}
        >
          <div className="relative min-h-[620px] overflow-hidden rounded-[28px] border border-[rgb(255_246_223_/_18%)] bg-[var(--deep)] shadow-[0_34px_100px_rgb(0_0_0_/_28%)] max-[860px]:min-h-[420px]">
            <Image
              src="/landing/ordra-operations-hero.png"
              alt="Operations manager checking ERP information in a multi-branch workspace"
              fill
              sizes="(max-width: 980px) 100vw, 46vw"
              className="object-cover opacity-70 saturate-[0.72] contrast-[0.88]"
            />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(16_21_15_/_58%),rgb(16_21_15_/_18%)_48%,rgb(216_255_82_/_8%)),linear-gradient(0deg,rgb(16_21_15_/_76%),transparent_54%)]" />
            <div className="absolute right-5 bottom-5 left-5 grid grid-cols-3 gap-3 max-[720px]:grid-cols-1">
              {[
                ["Stock", "82% reserved"],
                ["Cash", "USD trail"],
                ["Owner", "Ada next"],
              ].map(([label, value]) => (
                <div
                  className="rounded-2xl border border-[rgb(255_246_223_/_16%)] bg-[rgb(16_21_15_/_72%)] p-3 backdrop-blur-md"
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
          </div>
          <div>
            <p
              className={`${eyebrowClass} text-[var(--acid)] max-[560px]:items-start max-[560px]:text-[0.72rem] max-[560px]:leading-[1.45]`}
            >
              <UsersRound size={16} aria-hidden="true" />
              Designed for accountable teams
            </p>
            <h2
              className={`${displayFont} mt-3 max-w-[20ch] text-[3.25rem] font-[390] leading-[1.1] tracking-0 text-[var(--ivory)] max-[1180px]:text-[2.85rem] max-[860px]:text-[2.35rem] max-[560px]:text-[2rem]`}
            >
              Owners see the day. Staff see the next move.
            </h2>
            <p className="max-w-[630px] text-[1.05rem] leading-[1.7] text-[rgb(255_246_223_/_72%)]">
              Ordra is shaped for teams that need accountable work across
              markets, not another spreadsheet to chase. Stock, invoices,
              approvals, branches, and cash pressure stay connected.
            </p>
            <div className="mt-8 grid gap-4">
              {proof.map(([title, detail, Icon]) => (
                <article
                  className="grid grid-cols-[52px_1fr] items-start gap-4 border-t border-[rgb(255_246_223_/_14%)] pt-4"
                  key={title}
                >
                  <span className="inline-flex size-11 items-center justify-center rounded-2xl border border-[rgb(216_255_82_/_28%)] bg-[rgb(216_255_82_/_9%)] text-[var(--acid)]">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="m-0 text-base font-semibold">{title}</h3>
                    <p className="mt-1 mb-0 leading-[1.55] text-[rgb(255_246_223_/_66%)]">
                      {detail}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        className={`${pageShell} grid grid-cols-[minmax(0,0.68fr)_minmax(0,1fr)] items-center gap-12 py-24 max-[1180px]:grid-cols-1 max-[860px]:py-16`}
        id="pilot"
      >
        <div>
          <p
            className={`${eyebrowClass} max-[560px]:items-start max-[560px]:text-[0.72rem] max-[560px]:leading-[1.45]`}
          >
            <Globe2 size={16} aria-hidden="true" />
            Pilot access
          </p>
          <h2 className={sectionHeadingClass}>
            Request a controlled Ordra workspace for your first operating team.
          </h2>
          <p className="mt-5 max-w-[620px] text-[1.05rem] leading-[1.7] text-[var(--muted)]">
            Ordra works best when the first tenant is configured with a real
            owner, market profile, branch scope, warehouse reality, and one
            workflow worth proving before the whole business moves in.
          </p>
        </div>
        <div className="rounded-[30px] border border-[rgb(16_20_15_/_14%)] bg-[rgb(255_250_240_/_42%)] p-5 shadow-[0_28px_90px_rgb(45_35_18_/_12%)] backdrop-blur-xl">
          <form className="grid gap-4">
            <div className="grid gap-2">
              <p
                className={`${displayFont} m-0 text-[1.35rem] font-[420] text-[var(--ink)]`}
              >
                Tenant setup request
              </p>
              <p className="m-0 max-w-[34rem] text-sm leading-[1.6] text-[var(--muted)]">
                No open signup. We provision the workspace, attach the first
                owner, and invite the branch team when the pilot lane is clear.
              </p>
            </div>
            <label className="grid gap-2">
              <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                First workflow to control
              </span>
              <select className="min-h-12 rounded-full border border-[rgb(16_20_15_/_14%)] bg-[rgb(255_250_240_/_34%)] px-4 text-sm text-[var(--ink)] outline-none focus:border-[var(--green)]">
                <option>Stock promise to dispatch</option>
                <option>Purchase approval to supplier payment</option>
                <option>Invoice to bank reconciliation</option>
                <option>Branch transfers and stock counts</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3 max-[720px]:grid-cols-1">
              <label className="grid gap-2">
                <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                  First operating scope
                </span>
                <select className="min-h-12 rounded-full border border-[rgb(16_20_15_/_14%)] bg-[rgb(255_250_240_/_34%)] px-4 text-sm text-[var(--ink)] outline-none focus:border-[var(--green)]">
                  <option>Single branch</option>
                  <option>Two to five locations</option>
                  <option>Multi-market operations</option>
                </select>
              </label>
              <label className="grid gap-2">
                <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                  Stock reality
                </span>
                <select className="min-h-12 rounded-full border border-[rgb(16_20_15_/_14%)] bg-[rgb(255_250_240_/_34%)] px-4 text-sm text-[var(--ink)] outline-none focus:border-[var(--green)]">
                  <option>Single warehouse</option>
                  <option>Multiple warehouses</option>
                  <option>Warehouse + shop floors</option>
                </select>
              </label>
            </div>
            <label className="grid gap-2">
              <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                First workspace owner
              </span>
              <input
                className="min-h-12 rounded-full border border-[rgb(16_20_15_/_14%)] bg-[rgb(255_250_240_/_34%)] px-4 text-sm text-[var(--ink)] outline-none placeholder:text-[rgb(16_20_15_/_38%)] focus:border-[var(--green)]"
                placeholder="owner@company.com"
                type="email"
              />
            </label>
            <div className="rounded-[22px] border border-[rgb(0_123_95_/_18%)] bg-[rgb(255_250_240_/_30%)] p-4">
              <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
                What happens next
              </span>
              <p className="mt-2 mb-0 text-sm leading-[1.6] text-[var(--muted)]">
                We create the tenant, confirm the first owner, apply market and
                currency settings, prepare branch and warehouse access, then
                send controlled invites to the team.
              </p>
            </div>
            <button
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-0 bg-[var(--green)] text-white font-black shadow-[0_16px_40px_rgb(0_87_67_/_22%)]"
              type="submit"
            >
              <LockKeyhole size={16} aria-hidden="true" />
              Request workspace invite
            </button>
          </form>
        </div>
      </section>

      <footer className="w-full border-t border-[rgb(255_246_223_/_16%)] bg-[var(--deep)] px-[clamp(1.5rem,5vw,6.5rem)] py-14 text-[var(--ivory)]">
        <div className="mx-auto grid w-[min(1480px,100%)] grid-cols-[minmax(0,1fr)_auto] items-end gap-10 max-[860px]:grid-cols-1">
          <div>
            <OrdraLogo tone="ivory" className="h-20 w-auto max-[560px]:h-16" />
            <p className="mt-5 mb-0 max-w-[650px] text-[1.02rem] leading-[1.68] text-[rgb(255_246_223_/_68%)]">
              ERP for growing operators that need stock, sales, purchasing,
              approvals, market-aware billing, and cash visibility in one
              accountable operating surface.
            </p>
          </div>
          <div className="grid gap-5 justify-items-end max-[860px]:justify-items-start">
            <nav
              className="flex flex-wrap justify-end gap-x-5 gap-y-3 max-[860px]:justify-start"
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
            <p className="m-0 text-sm text-[rgb(255_246_223_/_46%)]">
              Built for branches, warehouses, approvals, and cash decisions.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
