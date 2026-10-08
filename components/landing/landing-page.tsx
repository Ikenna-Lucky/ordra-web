"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Banknote,
  Boxes,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  LockKeyhole,
  MapPin,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
  Truck,
  UsersRound
} from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";

const rail = [
  { label: "Order", value: "SO-2281", status: "credit cleared", icon: ReceiptText },
  { label: "Stock", value: "82% reserved", status: "2 SKUs exposed", icon: Boxes },
  { label: "Approval", value: "PO-1048", status: "Musa owns it", icon: ClipboardCheck },
  { label: "Cash", value: "NGN 4.8m", status: "bank line found", icon: Banknote },
  { label: "Dispatch", value: "3 routes", status: "Ikeja first", icon: Truck }
];

const queue = [
  ["Stock risk", "Golden Penny 50kg", "Main Warehouse", "Ada", "12 bags short"],
  ["Invoice gap", "Balogun Retail Hub", "Lagos Branch", "Ife", "Create INV-811"],
  ["Supplier bill", "GZ Foods Ltd", "Abuja Branch", "Musa", "Approve today"],
  ["Return review", "Route PH-04", "Port Harcourt", "Teni", "Inspect 4 cartons"]
];

const modules = [
  {
    title: "Inventory",
    detail: "Promise, reserve, count, transfer, quarantine, and release stock with a movement trail.",
    icon: Boxes
  },
  {
    title: "Sales",
    detail: "Move customer orders through approval, dispatch, invoice, payment, and returns.",
    icon: ReceiptText
  },
  {
    title: "Purchasing",
    detail: "Track purchase orders, receipts, supplier bills, and payment pressure in one lane.",
    icon: ClipboardCheck
  },
  {
    title: "Finance",
    detail: "Keep journals, bank matches, reports, and cash exceptions close to the work.",
    icon: FileText
  }
];

const proof = [
  ["Tenant-safe", "Roles, permissions, branch scopes, and subscription state shape every action."],
  ["Audit-ready", "High-risk work shows state, owner, timestamp, next action, and business risk."],
  ["Nigeria-ready", "Naira values, local payment flows, branches, warehouses, and practical exports." ]
];

const cities = ["Lagos", "Abuja", "Kano", "Port Harcourt", "Ibadan"];

function reveal(index = 0, reduced: boolean) {
  if (reduced) {
    return { initial: false, animate: { opacity: 1, y: 0 } };
  }

  return {
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay: index * 0.08 }
  };
}

export function LandingPage() {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <main className="landing-shell">
      <section className="hero-section" id="top">
        <header className="site-nav" aria-label="Site header">
          <a href="#top" className="brand-link" aria-label="Ordra home">
            <OrdraLogo tone="primary" priority className="brand-logo" />
          </a>
          <nav className="nav-links" aria-label="Primary navigation">
            <a href="#rail">Handoff rail</a>
            <a href="#modules">Modules</a>
            <a href="#proof">Proof</a>
            <a href="#demo">Demo</a>
          </nav>
          <a className="nav-cta" href="#demo">
            Pilot access
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </header>

        <div className="hero-grid">
          <motion.div className="hero-copy" {...reveal(0, reduceMotion)}>
            <p className="eyebrow">
              <ShieldCheck size={16} aria-hidden="true" />
              Nigeria-first ERP control desk
            </p>
            <h1>Ordra ERP for Nigerian operators</h1>
            <p className="hero-lede">
              See stock, sales, approvals, purchasing, cash, and dispatch in one accountable operating surface before a promise turns into a costly surprise.
            </p>
            <div className="hero-actions">
              <a className="primary-action" href="#demo">
                Open local demo
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a className="secondary-action" href="#rail">Trace the handoff</a>
            </div>
          </motion.div>

          <motion.div className="hero-visual" {...reveal(1, reduceMotion)}>
            <Image
              src="/landing/ordra-operations-hero.png"
              alt="A Nigerian wholesale operations office using ERP dashboards beside warehouse activity"
              fill
              priority
              sizes="(max-width: 980px) 100vw, 56vw"
              className="hero-image"
            />
            <div className="image-wash" />
            <div className="product-console" aria-label="Ordra product preview">
              <div className="console-top">
                <div>
                  <span>Control desk</span>
                  <strong>Main Branch, Lagos</strong>
                </div>
                <p>7 actions</p>
              </div>
              <div className="rail-strip">
                {rail.map((item, index) => (
                  <motion.article key={item.label} {...reveal(index + 2, reduceMotion)}>
                    <item.icon size={16} aria-hidden="true" />
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                    <small>{item.status}</small>
                  </motion.article>
                ))}
              </div>
              <div className="queue-table">
                {queue.map(([type, item, location, owner, action]) => (
                  <div className="queue-row" key={`${type}-${item}`}>
                    <div>
                      <span>{type}</span>
                      <strong>{item}</strong>
                    </div>
                    <p>{location}</p>
                    <em>{owner}</em>
                    <b>{action}</b>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="market-strip" aria-label="Nigerian operating cities">
        <span>Built around daily branch reality</span>
        <div>
          {cities.map((city) => (
            <strong key={city}>{city}</strong>
          ))}
        </div>
      </section>

      <section className="rail-section" id="rail">
        <motion.div className="section-heading" {...reveal(0, reduceMotion)}>
          <p className="eyebrow">
            <PackageCheck size={16} aria-hidden="true" />
            Signature workflow
          </p>
          <h2>Every pressure point gets a state, owner, next action, and risk.</h2>
        </motion.div>
        <div className="handoff-board">
          {rail.map((item, index) => (
            <motion.article key={item.label} {...reveal(index, reduceMotion)}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <item.icon size={22} aria-hidden="true" />
              <h3>{item.label}</h3>
              <p>{item.status}</p>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="modules-section" id="modules">
        <div className="modules-copy">
          <p className="eyebrow">
            <Building2 size={16} aria-hidden="true" />
            Connected modules
          </p>
          <h2>The ERP work buyers expect, composed around decisions they cannot miss.</h2>
        </div>
        <div className="module-grid">
          {modules.map((module, index) => (
            <motion.article key={module.title} {...reveal(index, reduceMotion)}>
              <module.icon size={22} aria-hidden="true" />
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
            Ordra should feel calm because the risky work is no longer scattered. The page shows product behavior first: queues, rails, statuses, ownership, and cash impact.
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

      <section className="demo-section" id="demo">
        <div>
          <p className="eyebrow">
            <MapPin size={16} aria-hidden="true" />
            Local pilot tenant
          </p>
          <h2>Start with the seeded Ordra demo store when the backend is running.</h2>
        </div>
        <div className="demo-card">
          <OrdraLogo tone="ivory" className="demo-logo" />
          <div className="demo-grid">
            <div>
              <span>Tenant</span>
              <strong>ordra-demo</strong>
            </div>
            <div>
              <span>Email</span>
              <strong>owner@ordra-demo.test</strong>
            </div>
            <div>
              <span>Password</span>
              <strong>password123</strong>
            </div>
          </div>
          <button type="button">
            <LockKeyhole size={16} aria-hidden="true" />
            Sign in locally
          </button>
        </div>
      </section>
    </main>
  );
}


