import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  LockKeyhole,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
  Truck
} from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";

const handoffSteps = [
  { label: "Order", detail: "SO-2281", icon: ShoppingCart },
  { label: "Stock", detail: "2 SKUs short", icon: Boxes },
  { label: "Approval", detail: "PO-1048", icon: ClipboardCheck },
  { label: "Cash", detail: "NGN 620k", icon: Banknote },
  { label: "Dispatch", detail: "Ready", icon: Truck }
];

const workQueue = [
  ["Stock promise at risk", "Generator belt x 12", "Ada", "Now"],
  ["Purchase approval due", "PO-1048", "Musa", "2h"],
  ["Payment matched", "SO-2281", "Ife", "Today"]
];

const modules = [
  ["Inventory", "Promise stock with confidence before sales commits."],
  ["Sales", "Keep orders, payments, and delivery pressure in one flow."],
  ["Purchasing", "Route requests, approvals, and supplier bills to the right owner."],
  ["Finance", "See cash impact beside stock movement and customer promises."]
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f3ecdc] text-[#11140f]">
      <section className="hero">
        <header className="site-nav">
          <OrdraLogo tone="ivory" priority className="h-9 w-auto" />
          <nav aria-label="Primary" className="nav-links">
            <a href="#product">Product</a>
            <a href="#rail">Handoff rail</a>
            <a href="#operations">Operations</a>
            <a href="#demo">Demo</a>
          </nav>
          <a href="#demo" className="nav-button">
            Open demo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </header>

        <div className="hero-grid">
          <div className="hero-copy">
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
                See the handoff rail
              </a>
            </div>
          </div>

          <div className="hero-media">
            <Image
              src="/landing/erp-control-desk-dawn.png"
              alt="Ordra control desk shown on a premium operations workstation at dawn"
              fill
              priority
              className="hero-photo"
              sizes="(max-width: 960px) 100vw, 58vw"
            />
            <div className="hero-media-shade" />
            <div className="control-surface" id="product">
              <div className="surface-top">
                <div>
                  <p>Control desk</p>
                  <h2>Stuck work queue</h2>
                </div>
                <span>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Live
                </span>
              </div>
              <div className="surface-rail">
                {handoffSteps.map((step) => (
                  <div key={step.label}>
                    <step.icon className="h-4 w-4" aria-hidden="true" />
                    <span>{step.label}</span>
                    <strong>{step.detail}</strong>
                  </div>
                ))}
              </div>
              <div className="surface-table">
                {workQueue.map(([issue, item, owner, due]) => (
                  <div key={issue} className="surface-row">
                    <span>{issue}</span>
                    <strong>{item}</strong>
                    <em>{owner}</em>
                    <small>{due}</small>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="hero-proof" aria-label="Ordra operating loop">
          {handoffSteps.map((step) => (
            <span key={step.label}>{step.label}</span>
          ))}
        </div>
      </section>

      <section id="rail" className="rail-section">
        <div className="section-copy">
          <p className="eyebrow">
            <PackageCheck className="h-4 w-4" aria-hidden="true" />
            The handoff rail
          </p>
          <h2>One line from customer promise to dispatch release.</h2>
          <p>
            The signature Ordra pattern is simple: state, owner, next action, and risk. It shows what is moving and what needs attention.
          </p>
        </div>
        <div className="rail-visual">
          <Image
            src="/landing/handoff-rail.png"
            alt="A premium handoff rail visual showing sales order, stock check, purchase approval, cash impact, and dispatch release"
            fill
            sizes="(max-width: 960px) 100vw, 58vw"
          />
        </div>
      </section>

      <section className="pressure-section">
        <div className="pressure-intro">
          <p className="section-label">What Ordra catches early</p>
          <h2>Pressure is normal. Surprise should not be.</h2>
        </div>
        <div className="pressure-grid">
          <article>
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            <h3>Stock promises</h3>
            <p>Sales can see what inventory can actually release before the customer promise is made.</p>
          </article>
          <article>
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            <h3>Approval delays</h3>
            <p>Purchase bills and blocked work show owner, age, and next decision in one queue.</p>
          </article>
          <article>
            <Banknote className="h-5 w-5" aria-hidden="true" />
            <h3>Cash movement</h3>
            <p>Payments and bank matches sit beside the operational work they affect.</p>
          </article>
        </div>
      </section>

      <section id="operations" className="operations-section">
        <div className="operations-image-wrap">
          <Image
            src="/landing/nigerian-wholesale-command-center.png"
            alt="Nigerian wholesale operations command center with warehouse, routing, sales, inventory, purchasing, finance, and dispatch displays"
            fill
            className="operations-image"
            sizes="(max-width: 960px) 100vw, 58vw"
          />
        </div>
        <div className="operations-copy">
          <p className="eyebrow dark-eyebrow">Built for real operating scale</p>
          <h2>Wholesale, branches, warehouses, and delivery teams in one view.</h2>
          <p>
            The product should feel like a serious control system before anyone signs in: calm, exact, and ready for daily operational pressure.
          </p>
        </div>
      </section>

      <section id="modules" className="module-section">
        <div className="module-intro">
          <p className="section-label">Connected modules</p>
          <h2>Useful alone. Stronger together.</h2>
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
