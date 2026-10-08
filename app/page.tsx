import Image from "next/image";
import { ArrowRight, CheckCircle2, LockKeyhole, Play, ShieldCheck } from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";

const modules = [
  ["Inventory", "Promise stock with confidence before sales commits."],
  ["Sales", "Keep orders, payments, and delivery pressure in one flow."],
  ["Purchasing", "Route requests, approvals, and supplier bills to the right owner."],
  ["Finance", "See cash impact beside stock movement and customer promises."]
];

const pressurePoints = [
  "Sales promises what stock cannot release.",
  "Approvals wait while dispatch loses time.",
  "Cash impact appears after decisions are already made."
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f3ecdc] text-[#11140f]">
      <section className="hero">
        <Image
          src="/landing/erp-control-desk-dawn.png"
          alt="Ordra control desk shown on a premium operations workstation at dawn"
          fill
          priority
          className="hero-image"
          sizes="100vw"
        />
        <div className="hero-shade" />

        <header className="site-nav">
          <OrdraLogo tone="ivory" priority className="h-9 w-auto" />
          <nav aria-label="Primary" className="nav-links">
            <a href="#rail">Handoff rail</a>
            <a href="#operations">Operations</a>
            <a href="#modules">Modules</a>
            <a href="#demo">Demo</a>
          </nav>
          <div className="nav-actions">
            <a href="#demo">Sign in</a>
            <a href="#demo" className="nav-button">
              Open demo
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </header>

        <div className="hero-content">
          <p className="eyebrow dark-eyebrow">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Nigeria-first ERP control desk
          </p>
          <h1>Run the business from the point of pressure.</h1>
          <p>
            Ordra gives growing teams one operating view for sales, stock, approvals, cash, and dispatch, so every handoff has an owner and a next action.
          </p>
          <div className="hero-actions">
            <a href="#demo" className="primary-action">
              Open local demo
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a href="#rail" className="secondary-action">
              See how work moves
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="hero-proof" aria-label="Ordra operating loop">
          {["Order", "Stock", "Approval", "Cash", "Dispatch"].map((step) => (
            <span key={step}>{step}</span>
          ))}
        </div>
      </section>

      <section id="rail" className="rail-section">
        <div className="section-copy">
          <p className="eyebrow">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            The handoff rail
          </p>
          <h2>One beautiful line from customer order to dispatch release.</h2>
          <p>
            Ordra connects the work that usually breaks apart: sales promises, inventory risk, approval delays, payment movement, and final dispatch.
          </p>
        </div>
        <div className="rail-visual">
          <Image
            src="/landing/handoff-rail.png"
            alt="A premium handoff rail visual showing sales order, stock check, purchase approval, cash impact, and dispatch release"
            fill
            sizes="(max-width: 900px) 100vw, 58vw"
          />
        </div>
      </section>

      <section className="pressure-section">
        <div>
          <p className="section-label">What Ordra catches early</p>
          <h2>Pressure is normal. Surprise should not be.</h2>
        </div>
        <div className="pressure-list">
          {pressurePoints.map((point, index) => (
            <article key={point}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <p>{point}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="operations" className="operations-section">
        <Image
          src="/landing/nigerian-wholesale-command-center.png"
          alt="Nigerian wholesale operations command center with warehouse, routing, sales, inventory, purchasing, finance, and dispatch displays"
          fill
          className="operations-image"
          sizes="100vw"
        />
        <div className="operations-overlay" />
        <div className="operations-copy">
          <p className="eyebrow dark-eyebrow">Built for real operating scale</p>
          <h2>Wholesale, branches, warehouses, and delivery teams in one view.</h2>
          <p>
            The landing page should make Ordra feel like a serious business system before the user clicks anything. This section carries that scale.
          </p>
        </div>
      </section>

      <section id="modules" className="module-section">
        <div className="module-intro">
          <p className="section-label">Connected modules</p>
          <h2>Each module is useful alone. Together, they become control.</h2>
        </div>
        <div className="module-grid">
          {modules.map(([name, copy]) => (
            <article key={name}>
              <h3>{name}</h3>
              <p>{copy}</p>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>

      <section id="demo" className="demo-section">
        <div>
          <p className="section-label">Local demo</p>
          <h2>Start with the seeded tenant when the backend is running.</h2>
        </div>
        <div className="demo-panel">
          <div>
            <p>Email</p>
            <strong>owner@ordra-demo.test</strong>
          </div>
          <div>
            <p>Password</p>
            <strong>password123</strong>
          </div>
          <button>
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            Sign in locally
          </button>
        </div>
      </section>
    </main>
  );
}
