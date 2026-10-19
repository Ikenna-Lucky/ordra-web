"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  ExternalLink,
  Globe2,
  PackageCheck,
  Play,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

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
    iconSrc: "/landing/module-inventory.webp",
  },
  {
    title: "Sales",
    detail:
      "Move customer orders through approval, dispatch, invoice, payment, and returns.",
    kind: "sales",
    iconSrc: "/landing/module-sales.webp",
  },
  {
    title: "Purchasing",
    detail:
      "Track purchase orders, receipts, supplier bills, and payment pressure in one lane.",
    kind: "purchasing",
    iconSrc: "/landing/module-purchasing.webp",
  },
  {
    title: "Finance",
    detail:
      "Keep journals, bank matches, reports, and cash exceptions close to the work.",
    kind: "finance",
    iconSrc: "/landing/module-finance.webp",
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

const handoffSteps = [
  ["01", "Sales order", "Customer request recorded"],
  ["02", "Stock check", "Available quantity confirmed"],
  ["03", "Approval", "A responsible person decides"],
  ["04", "Cash impact", "Payment and invoice status visible"],
  ["05", "Dispatch", "Release and delivery recorded"],
] as const;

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
  const [videoOpen, setVideoOpen] = useState(false);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[var(--background)] text-[var(--foreground)]">
      <header
        className={`${pageShell} fixed inset-x-0 top-4 z-[100] grid min-h-[72px] grid-cols-[auto_1fr_auto] items-center gap-4 rounded-full border border-[rgb(255_246_223_/_44%)] bg-[rgb(255_250_240_/_86%)] py-0.5 pr-2 pl-6 text-[var(--ink)] shadow-[0_18px_60px_rgb(5_12_9_/_18%)] backdrop-blur-[22px] max-[860px]:grid-cols-[1fr_auto] max-[560px]:min-h-[58px] max-[560px]:gap-1 max-[560px]:px-2`}
        aria-label="Site header"
      >
        <a
          href="#top"
          className="inline-flex items-center"
          aria-label="Ordra home"
        >
          <OrdraLogo
            tone="primary"
            priority
            className="h-[68px] w-auto max-[860px]:h-[54px] max-[560px]:h-[42px]"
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
        <div className="inline-flex items-center justify-end gap-2 max-[560px]:gap-0">
          <a
            className={`${displayFont} inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-4 text-[0.92rem] font-[850] text-[#4c554a] no-underline transition duration-200 hover:text-[var(--ink)] max-[560px]:px-2 max-[560px]:text-[0.78rem]`}
            href="/login"
          >
            Login
            <ExternalLink className="max-[560px]:hidden" size={15} aria-hidden="true" />
          </a>
          <a
            className={`${actionBase} bg-[rgb(255_250_240_/_58%)] max-[560px]:min-h-[40px] max-[560px]:gap-1 max-[560px]:px-3 max-[560px]:text-[0.78rem]`}
            href="/request-access"
          >
            Request access
            <ArrowRight className="max-[560px]:hidden" size={16} aria-hidden="true" />
          </a>
        </div>
      </header>
      <section
        className="relative isolate overflow-hidden bg-[var(--deep)] text-[var(--ivory)]"
        id="top"
      >
        <Image
          className="-z-30 object-cover"
          src="/landing/warehouse-video-still.webp"
          alt=""
          fill
          priority
          sizes="100vw"
        />
        <div className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgb(5_12_9_/_84%)_0%,rgb(5_12_9_/_62%)_46%,rgb(5_12_9_/_28%)_100%),linear-gradient(0deg,rgb(5_12_9_/_82%)_0%,transparent_42%,rgb(5_12_9_/_42%)_100%)]" />

        <div
          className={`${pageShell} grid min-h-screen grid-cols-[minmax(0,0.68fr)_minmax(260px,0.32fr)] items-end gap-8 pt-40 pb-35 max-[1180px]:min-h-0 max-[1180px]:grid-cols-1 max-[860px]:gap-6 max-[860px]:pt-36 max-[860px]:pb-16 max-[560px]:pt-28 max-[560px]:pb-12`}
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
            <div className="mt-10 inline-flex flex-wrap items-center gap-3 max-[860px]:w-full max-[560px]:mt-7">
              <a
                className={`${actionBase} bg-[var(--green)] text-white max-[860px]:w-full`}
                href="/request-access"
              >
                Request access
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a
                className={`${actionBase} bg-[rgb(255_250_240_/_10%)] text-[var(--ivory)] max-[860px]:w-full`}
                href="#rail"
              >
                See the operating flow
              </a>
            </div>
            <div className="mt-5">
              <Dialog open={videoOpen} onOpenChange={setVideoOpen}>
                <DialogTrigger asChild>
                  <button
                    className="inline-flex min-h-11 items-center gap-2 border-0 bg-transparent p-0 text-sm font-semibold text-[var(--ivory)] underline decoration-[rgb(255_246_223_/_55%)] underline-offset-4 hover:text-[var(--acid)]"
                    type="button"
                  >
                    <Play size={16} aria-hidden="true" />
                    Watch operations video
                  </button>
                </DialogTrigger>
                <DialogContent className="w-[min(960px,calc(100vw_-_2rem))] max-w-none border-[rgb(255_246_223_/_20%)] bg-[var(--deep)] p-4 text-[var(--ivory)] sm:max-w-none">
                  <DialogTitle className="pr-10 text-lg">Ordra operations video</DialogTitle>
                  {videoOpen ? (
                    <video
                      className="aspect-video w-full rounded-lg bg-black object-contain"
                      controls
                      playsInline
                      poster="/landing/warehouse-video-still.webp"
                      preload="none"
                    >
                      <source src="/landing/warehouse-operations-hero.mp4" type="video/mp4" />
                    </video>
                  ) : null}
                </DialogContent>
              </Dialog>
            </div>
          </motion.div>
          <motion.div
            className="mb-1 w-[min(34vw,430px)] min-w-[280px] justify-self-end self-end opacity-95 max-[860px]:w-[min(72vw,360px)] max-[860px]:min-w-0 max-[860px]:justify-self-start max-[560px]:hidden"
            {...reveal(1, reduceMotion)}
          >
            <Image
              className="block h-auto w-full rounded-[28px] border border-[rgb(255_246_223_/_24%)] shadow-[0_32px_90px_rgb(0_0_0_/_34%)]"
              src="/landing/ordra-dashboard-glimpse.webp"
              alt="Generated preview of compact Ordra ERP dashboard panels"
              width={720}
              height={405}
              loading="lazy"
            />
          </motion.div>
        </div>
      </section>

      <section className={`${pageShell} scroll-mt-24 py-24 max-[860px]:py-16`} id="rail">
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
          className="mt-10 flex justify-center max-[860px]:hidden"
          {...reveal(1, reduceMotion)}
        >
          <Image
            className="block h-auto w-[min(100%,1340px)]"
            src="/landing/handoff-rail-centered.webp"
            alt="Floating order handoff rail showing sales order, stock check, purchase approval, cash impact, and dispatch release"
            width={1427}
            height={793}
            sizes="(max-width: 980px) 100vw, 92vw"
          />
        </motion.div>
        <div className="mt-8 hidden gap-0 border-t border-[var(--line)] max-[860px]:grid">
          {handoffSteps.map(([number, title, detail]) => (
            <div
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 border-b border-[var(--line)] py-4"
              key={number}
            >
              <span className="text-sm font-bold text-[var(--green)]">{number}</span>
              <div className="min-w-0">
                <strong className="block text-base text-[var(--ink)]">{title}</strong>
                <span className="text-sm text-[var(--muted)]">{detail}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        className={`${pageShell} scroll-mt-24 grid grid-cols-[minmax(0,0.68fr)_minmax(0,1fr)] items-end gap-12 border-t border-[var(--line)] py-24 max-[1180px]:grid-cols-1 max-[860px]:py-16`}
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
        <div className="grid grid-cols-2 gap-3 max-[560px]:grid-cols-1">
          {modules.map((module, index) => (
            <motion.article
              className="group grid min-h-[360px] content-between overflow-hidden rounded-[26px] border border-[var(--line)] bg-[var(--paper)] p-4 transition duration-200 hover:-translate-y-1.5 hover:border-[rgb(0_123_95_/_58%)] hover:bg-[#fffdf6] hover:shadow-[0_28px_80px_rgb(45_35_18_/_13%)] max-[860px]:min-h-[300px] max-[560px]:min-h-0 max-[560px]:grid-cols-[96px_minmax(0,1fr)] max-[560px]:items-center max-[560px]:gap-4 max-[560px]:rounded-[18px] max-[560px]:p-3"
              key={module.title}
              {...reveal(index, reduceMotion)}
            >
              <div className="grid min-h-[250px] place-items-center overflow-hidden rounded-[24px] border border-[rgb(0_123_95_/_10%)] bg-[#fff8e8] shadow-[inset_0_1px_0_rgb(255_255_255_/_80%)] transition duration-200 group-hover:scale-[1.015] max-[860px]:min-h-[200px] max-[560px]:h-[110px] max-[560px]:min-h-0 max-[560px]:rounded-[12px]">
                <Image
                  className="h-auto w-[82%] max-w-[320px] max-[560px]:w-[96%]"
                  src={module.iconSrc}
                  alt={`${module.title} module illustrated icon`}
                  width={420}
                  height={360}
                />
              </div>
              <div className="min-w-0">
                <h3
                  className={`${displayFont} m-0 pt-5 text-[1.9rem] leading-none text-[var(--foreground)] max-[560px]:pt-0 max-[560px]:text-[1.3rem]`}
                >
                  {module.title}
                </h3>
                <p className="mt-3 mb-0 leading-[1.55] text-[var(--muted)] max-[560px]:mt-2 max-[560px]:text-sm max-[560px]:leading-[1.35]">
                  {module.detail}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section
        className="w-full scroll-mt-24 bg-[var(--deep)] py-24 text-[var(--ivory)] max-[860px]:py-16"
        id="proof"
      >
        <div
          className={`${pageShell} grid grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] items-center gap-16 max-[1180px]:grid-cols-1 max-[1180px]:gap-8`}
        >
          <div className="relative min-h-[620px] overflow-hidden rounded-[28px] border border-[rgb(255_246_223_/_18%)] bg-[var(--deep)] shadow-[0_34px_100px_rgb(0_0_0_/_28%)] max-[860px]:min-h-[420px] max-[560px]:min-h-[340px]">
            <Image
              src="/landing/warehouse-video-still.webp"
              alt="Operations manager checking ERP information in a multi-branch workspace"
              fill
              sizes="(max-width: 980px) 100vw, 46vw"
              className="object-cover opacity-70 saturate-[0.72] contrast-[0.88]"
            />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(16_21_15_/_58%),rgb(16_21_15_/_18%)_48%,rgb(216_255_82_/_8%)),linear-gradient(0deg,rgb(16_21_15_/_76%),transparent_54%)]" />
            <div className="absolute right-5 bottom-5 left-5 grid grid-cols-3 gap-3 max-[560px]:right-3 max-[560px]:bottom-3 max-[560px]:left-3 max-[560px]:gap-1.5">
              {[
                ["Stock", "82% reserved"],
                ["Cash", "USD trail"],
                ["Owner", "Ada next"],
              ].map(([label, value]) => (
                <div
                  className="rounded-2xl border border-[rgb(255_246_223_/_16%)] bg-[rgb(16_21_15_/_72%)] p-3 backdrop-blur-md max-[560px]:rounded-lg max-[560px]:p-2"
                  key={label}
                >
                  <span className="text-[0.68rem] font-black uppercase tracking-[0.1em] text-[var(--acid)]">
                    {label}
                  </span>
                  <strong className="mt-1 block text-sm font-semibold text-[var(--ivory)] max-[560px]:text-[0.7rem] max-[560px]:leading-tight">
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
        className={`${pageShell} scroll-mt-24 grid grid-cols-[minmax(0,0.58fr)_minmax(0,1.08fr)] items-center gap-12 py-24 max-[1180px]:grid-cols-1 max-[860px]:py-16`}
        id="pilot"
      >
        <motion.div {...reveal(0, reduceMotion)}>
          <p
            className={`${eyebrowClass} max-[560px]:items-start max-[560px]:text-[0.72rem] max-[560px]:leading-[1.45]`}
          >
            <Globe2 size={16} aria-hidden="true" />
            First day inside Ordra
          </p>
          <h2 className={sectionHeadingClass}>
            Start from a prepared workspace, not a blank account.
          </h2>
          <p className="mt-5 max-w-[620px] text-[1.05rem] leading-[1.7] text-[var(--muted)]">
            Ordra opens with the market, currency, locations, owner, payment
            route, and first operating workflow already in place. The first user
            sees what to control next instead of guessing where setup begins.
          </p>
          <div className="mt-8 grid gap-4">
            {[
              [
                "Market profile",
                "Country, currency, locale, and tax language are already set.",
              ],
              [
                "First workflow",
                "The team starts with one real lane, like stock promise to dispatch.",
              ],
              [
                "Controlled invites",
                "Owners, roles, locations, and warehouses are prepared before rollout.",
              ],
            ].map(([title, detail]) => (
              <article
                className="grid grid-cols-[10px_1fr] gap-4 border-t border-[rgb(16_20_15_/_12%)] pt-4"
                key={title}
              >
                <span className="mt-2 size-2.5 rounded-full bg-[var(--green)]" />
                <div>
                  <h3 className="m-0 text-base font-semibold text-[var(--ink)]">
                    {title}
                  </h3>
                  <p className="mt-1 mb-0 leading-[1.55] text-[var(--muted)]">
                    {detail}
                  </p>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-9 inline-flex flex-wrap gap-3 max-[560px]:w-full">
            <a
              className={`${actionBase} bg-[var(--green)] text-white max-[560px]:w-full`}
              href="/request-access"
            >
              Request access
              <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a
              className={`${actionBase} text-[var(--green)] max-[560px]:w-full`}
              href="/login"
            >
              Sign in
            </a>
          </div>
        </motion.div>
        <motion.div
          className="overflow-hidden rounded-[30px] border border-[rgb(16_20_15_/_14%)] bg-[rgb(255_250_240_/_52%)] p-3 shadow-[0_30px_100px_rgb(45_35_18_/_14%)] backdrop-blur-xl max-[560px]:hidden"
          {...reveal(1, reduceMotion)}
        >
          <Image
            className="block h-auto w-full rounded-[22px]"
            src="/landing/ordra-first-day-workspace.webp"
            alt="Generated product screen showing Ordra workspace setup checklist, market profile, first workflow, and recent activity"
            width={1536}
            height={864}
            sizes="(max-width: 1180px) 100vw, 58vw"
          />
        </motion.div>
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
                ["#pilot", "First day"],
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
