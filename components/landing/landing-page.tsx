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
  return (
    <svg
      className="module-illustration"
      viewBox="0 0 160 132"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`glow-${kind}`}
          x1="18"
          x2="142"
          y1="18"
          y2="114"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#D8FF52" />
          <stop offset="1" stopColor="#007B5F" />
        </linearGradient>
      </defs>
      <rect
        className="module-illustration-bg"
        x="12"
        y="10"
        width="136"
        height="112"
        rx="28"
      />
      {kind === "inventory" && (
        <>
          <path
            className="module-illustration-line"
            d="M52 58 80 42l28 16-28 16-28-16Z"
          />
          <path
            className="module-illustration-line"
            d="M52 58v32l28 16 28-16V58"
          />
          <path className="module-illustration-accent" d="M80 74v32" />
          <circle className="module-illustration-dot" cx="116" cy="36" r="10" />
        </>
      )}
      {kind === "sales" && (
        <>
          <path
            className="module-illustration-line"
            d="M48 42h48l12 48H60L48 42Z"
          />
          <path className="module-illustration-line" d="M58 58h44" />
          <path className="module-illustration-line" d="M64 74h38" />
          <circle className="module-illustration-dot" cx="62" cy="102" r="8" />
          <circle className="module-illustration-dot" cx="102" cy="102" r="8" />
        </>
      )}
      {kind === "purchasing" && (
        <>
          <path
            className="module-illustration-line"
            d="M56 36h44l16 16v50H56V36Z"
          />
          <path className="module-illustration-line" d="M100 36v18h16" />
          <path className="module-illustration-accent" d="m68 78 12 12 24-30" />
          <path className="module-illustration-line" d="M68 58h20" />
        </>
      )}
      {kind === "finance" && (
        <>
          <path
            className="module-illustration-line"
            d="M48 54c0-12 14-20 32-20s32 8 32 20-14 20-32 20-32-8-32-20Z"
          />
          <path
            className="module-illustration-line"
            d="M48 54v28c0 12 14 20 32 20s32-8 32-20V54"
          />
          <path
            className="module-illustration-line"
            d="M48 68c0 12 14 20 32 20s32-8 32-20"
          />
          <path className="module-illustration-accent" d="M80 44v20" />
        </>
      )}
    </svg>
  );
}

export function LandingPage() {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <main className="landing-shell">
      <section className="hero-section" id="top">
        <video
          className="hero-video"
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
        <div className="hero-video-wash" />
        <header className="site-nav" aria-label="Site header">
          <a href="#top" className="brand-link" aria-label="Ordra home">
            <OrdraLogo tone="primary" priority className="brand-logo" />
          </a>
          <nav className="nav-links" aria-label="Primary navigation">
            <a href="#rail">Handoff rail</a>
            <a href="#modules">Modules</a>
            <a href="#proof">Proof</a>
            <a href="#pilot">Pilot</a>
          </nav>
          <a className="nav-cta" href="#pilot">
            Join pilot
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </header>

        <div className="hero-grid">
          <motion.div className="hero-copy" {...reveal(0, reduceMotion)}>
            <p className="eyebrow">
              <ShieldCheck size={16} aria-hidden="true" />
              Nigeria-first operating system
            </p>
            <h1>Run stock, sales, and cash without losing the day.</h1>
            <p className="hero-lede">
              Ordra gives growing Nigerian businesses one place to confirm
              inventory, approve work, collect payments, and see who owns the
              next move before small gaps become expensive mistakes.
            </p>
            <div className="hero-actions">
              <a className="primary-action" href="#pilot">
                Request pilot access
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a className="secondary-action" href="#rail">
                See the operating flow
              </a>
            </div>
          </motion.div>
          <motion.div
            className="hero-dashboard-glimpse"
            {...reveal(1, reduceMotion)}
          >
            <Image
              src="/landing/ordra-dashboard-glimpse.png"
              alt="Generated preview of compact Ordra ERP dashboard panels"
              width={720}
              height={405}
              priority
            />
          </motion.div>
        </div>
      </section>

      <section className="rail-section" id="rail">
        <motion.div className="section-heading" {...reveal(0, reduceMotion)}>
          <p className="eyebrow">
            <PackageCheck size={16} aria-hidden="true" />
            Operating flow
          </p>
          <h2>
            Every order gets a state, owner, next action, and money trail.
          </h2>
        </motion.div>
        <motion.div className="handoff-visual" {...reveal(1, reduceMotion)}>
          <Image
            src="/landing/handoff-rail-transparent.png"
            alt="Floating order handoff rail showing sales order, stock check, purchase approval, cash impact, and dispatch release"
            width={1428}
            height={598}
            sizes="(max-width: 980px) 100vw, 92vw"
          />
        </motion.div>
      </section>

      <section className="modules-section" id="modules">
        <div className="modules-copy">
          <p className="eyebrow">
            <Building2 size={16} aria-hidden="true" />
            Connected modules
          </p>
          <h2>The ERP work buyers expect, arranged around daily decisions.</h2>
        </div>
        <div className="module-grid">
          {modules.map((module, index) => (
            <motion.article key={module.title} {...reveal(index, reduceMotion)}>
              <ModuleIllustration kind={module.kind} />
              <h3>{module.title}</h3>
              <p>{module.detail}</p>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="proof-section" id="proof">
        <div className="proof-media">
          <Image
            src="/landing/ordra-operations-hero.png"
            alt="Operations manager checking ERP information in a Nigerian wholesale workspace"
            fill
            sizes="(max-width: 980px) 100vw, 46vw"
            className="proof-image"
          />
        </div>
        <div className="proof-copy">
          <p className="dark-eyebrow">
            <UsersRound size={16} aria-hidden="true" />
            Designed for accountable teams
          </p>
          <h2>Owners see the day. Staff see the next move.</h2>
          <p>
            Ordra is shaped for teams that need accountable work, not another
            spreadsheet to chase. Stock, invoices, approvals, branches, and cash
            pressure stay connected.
          </p>
          <div className="proof-list">
            {proof.map(([title, detail]) => (
              <article key={title}>
                <CheckCircle2 size={20} aria-hidden="true" />
                <div>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="demo-section" id="pilot">
        <div>
          <p className="eyebrow">
            <MapPin size={16} aria-hidden="true" />
            Pilot access
          </p>
          <h2>
            Bring one branch, one warehouse, and one finance workflow into the
            pilot.
          </h2>
        </div>
        <div className="demo-card">
          <OrdraLogo tone="ivory" className="demo-logo" />
          <div className="demo-grid">
            <div>
              <span>Best fit</span>
              <strong>Multi-branch operators</strong>
            </div>
            <div>
              <span>First setup</span>
              <strong>Inventory, sales, approvals</strong>
            </div>
            <div>
              <span>Focus</span>
              <strong>Control before scale</strong>
            </div>
          </div>
          <button type="button">
            <LockKeyhole size={16} aria-hidden="true" />
            Request pilot invite
          </button>
        </div>
      </section>

      <footer className="site-footer">
        <div>
          <OrdraLogo tone="ivory" className="footer-logo" />
          <p>
            ERP for Nigerian businesses that need stock, sales, purchasing,
            approvals, and cash visibility in one accountable operating surface.
          </p>
        </div>
        <nav aria-label="Footer navigation">
          <a href="#rail">Operating flow</a>
          <a href="#modules">Modules</a>
          <a href="#proof">Controls</a>
          <a href="#pilot">Pilot access</a>
        </nav>
      </footer>
    </main>
  );
}
