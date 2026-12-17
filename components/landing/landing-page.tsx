"use client";
import Image from "next/image";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  CreditCard,
  FileText,
  Layers3,
  Mail,
  Menu,
  Minus,
  Package,
  Play,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Truck,
  UsersRound,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";
import s from "./landing-page.module.css";
const capabilities = [
  { title: "Inventory", Icon: Package },
  { title: "Sales", Icon: ShoppingCart },
  { title: "Purchasing", Icon: Truck },
  { title: "Finance", Icon: CreditCard },
  { title: "Reporting", Icon: Layers3 },
];
const controls = [
  {
    title: "Stock you can account for",
    text: "See on-hand, reserved and available stock by warehouse. Trace movements back to the order, transfer or adjustment behind them.",
    window: "Inventory availability",
    label: "Available stock",
    value: "1,620 units",
  },
  {
    title: "Orders with a next step",
    text: "Move sales orders through review, stock reservation and dispatch. Keep the responsible person and the next action visible.",
    window: "Sales orders",
    label: "Order status",
    value: "Approved",
  },
  {
    title: "Purchasing kept in view",
    text: "Connect supplier orders, approvals, goods receipts and bills. Follow the purchase through to a recorded supplier payment.",
    window: "Purchase orders",
    label: "Receipt status",
    value: "Goods received",
  },
  {
    title: "A connected money trail",
    text: "Keep invoices, payments and accounting entries linked. Review outstanding balances and reconcile bank statement lines.",
    window: "Finance overview",
    label: "Receivables",
    value: "$4,280.00",
  },
];
const walkthrough = [
  {
    title: "A customer order. A clear starting point.",
    text: "Record the customer, warehouse, products and agreed prices. The same order carries the detail into approval and fulfilment.",
    label: "01 / RECORD THE ORDER",
    status: "Draft order",
    next: "Submit for approval",
  },
  {
    title: "A decision that stays with the work.",
    text: "Review and approve the order before reserving stock. The decision is recorded with the person who made it.",
    label: "02 / APPROVE & RESERVE",
    status: "Approved",
    next: "Reserve available stock",
  },
  {
    title: "From the warehouse into the books.",
    text: "Dispatch the reserved products, generate the invoice and record the payment. Keep each document connected to its source.",
    label: "03 / DISPATCH & INVOICE",
    status: "Dispatch posted",
    next: "Generate customer invoice",
  },
];
const faqs = [
  [
    "Who is Ordra built for?",
    "Ordra is built for trading businesses, wholesalers, distributors and retailers. It brings the people handling stock, sales, purchasing and finance into one shared workspace, whether you work from one location or several.",
  ],
  [
    "What can my team manage in Ordra?",
    "Manage products, customers, suppliers, inventory, sales orders and purchase orders, alongside invoices, payment records and accounting. An approved sales order can be traced through stock reservation, dispatch and invoicing, so the next team can pick up where the last one left off.",
  ],
  [
    "Can we run several branches and warehouses?",
    "Yes. Set up branches and warehouses, see stock availability by location, and record transfers between warehouses. Team members see the locations assigned to them, while authorised users can work across the business.",
  ],
  [
    "Can I control what each team member can do?",
    "Yes. Roles and permissions control actions such as approving orders, posting transactions and managing users. Branch and warehouse assignments also limit which location records a person can access. Approval decisions and key business actions are recorded in the audit trail.",
  ],
  [
    "Which currency does Ordra currently support?",
    "Ordra currently supports US dollars (USD) for business transactions and accounting. Country, locale and timezone settings are available, but multi-currency accounting is not currently supported.",
  ],
  [
    "How do we get started?",
    "Request access and tell us about your business, locations and the first workflow you want to run. Ordra is invite-first: the initial workspace, owner access and operating structure are prepared before your team begins.",
  ],
];
function Tag({
  children,
  Icon = Layers3,
}: {
  children: React.ReactNode;
  Icon?: LucideIcon;
}) {
  return (
    <span className={s.tag}>
      <Icon size={13} aria-hidden="true" />
      {children}
    </span>
  );
}
function TextLink({
  children,
  href = "/request-access",
}: {
  children: React.ReactNode;
  href?: string;
}) {
  return (
    <a className={s.textLink} href={href}>
      {children}
      <ArrowUpRight size={15} aria-hidden="true" />
    </a>
  );
}
function ProductWindow({ view = 0, title }: { view?: number; title?: string }) {
  const finance = view === 3;
  const rows =
    view === 0
      ? [
          ["A4 copy paper", "Ikeja", "480"],
          ["Thermal receipt rolls", "Ikeja", "600"],
          ["Packing tape", "Abuja", "200"],
          ["Shipping cartons", "Ikeja", "340"],
        ]
      : view === 1
        ? [
            ["SO-1048", "Atlas Stores", "Approved"],
            ["SO-1047", "Northline Retail", "Reserved"],
            ["SO-1046", "City Trade Co.", "Dispatched"],
            ["SO-1045", "Atlas Stores", "Draft"],
          ]
        : view === 2
          ? [
              ["PO-0082", "Prime Paper Co.", "Received"],
              ["PO-0081", "Metro Packaging", "Approved"],
              ["PO-0080", "Trade Supplies", "Submitted"],
              ["PO-0079", "Prime Paper Co.", "Draft"],
            ]
          : [
              ["INV-0231", "Atlas Stores", "$1,200.00"],
              ["INV-0230", "Northline Retail", "$980.00"],
              ["INV-0229", "City Trade Co.", "$2,100.00"],
              ["INV-0228", "Atlas Stores", "$0.00"],
            ];
  return (
    <div
      className={s.productWindow}
      aria-label="Illustrative product detail with sample data"
    >
      <div className={s.windowHeading}>
        <span>{title ?? "Inventory availability"}</span>
        <span>•••</span>
      </div>
      <div className={s.windowTools}>
        <span className={s.mockAction}>
          <Plus size={11} aria-hidden="true" />
          {
            [
              "Stock adjustment",
              "New sales order",
              "New purchase order",
              "New journal",
            ][view]
          }
        </span>
        <span>
          All locations <ChevronDown size={10} aria-hidden="true" />
        </span>
      </div>
      {finance && (
        <div className={s.financeMetrics}>
          {[
            ["Outstanding", "$4,280.00"],
            ["Due this week", "$1,540.00"],
            ["Payments", "$2,400.00"],
          ].map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <i />
            </div>
          ))}
        </div>
      )}
      <div className={s.windowTable}>
        <div>
          <span>{view === 0 ? "PRODUCT" : "DOCUMENT"}</span>
          <span>
            {view === 0 ? "WAREHOUSE" : view === 2 ? "SUPPLIER" : "CUSTOMER"}
          </span>
          <span>
            {view === 0 ? "AVAILABLE" : finance ? "BALANCE" : "STATUS"}
          </span>
        </div>
        {rows.map(([name, place, amount]) => (
          <div key={name}>
            <span>
              <i className={s.rowSquare} />
              {name}
            </span>
            <span>{place}</span>
            <strong>{amount}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
function DashboardImage() {
  return (
    <Image
      src="/landing/ordra-workspace-dashboard.png"
      alt="Actual Ordra dashboard showing workspace setup, stock-to-cash workflow and operating metrics in its current empty state"
      width={1440}
      height={1050}
      sizes="(max-width:760px) 95vw, 1000px"
    />
  );
}
export function LandingPage() {
  const [mobileOpen, setMobileOpen] = useState(false),
    [activeControl, setActiveControl] = useState(0),
    [activeWalkthrough, setActiveWalkthrough] = useState(0),
    [openFaq, setOpenFaq] = useState<number | null>(0);
  const control = controls[activeControl],
    walk = walkthrough[activeWalkthrough];
  return (
    <main className={s.page} id="top">
      <section className={s.heroBackdrop}>
        <header className={s.header}>
          <a href="#top" className={s.brand} aria-label="Ordra home">
            <OrdraLogo priority />
          </a>
          <nav className={s.nav} aria-label="Primary navigation">
            {[
              ["#platform", "Platform"],
              ["#industries", "Industries"],
              ["#get-started", "Get started"],
              ["#faq", "FAQs"],
            ].map(([href, label]) => (
              <a href={href} key={href}>
                {label}
              </a>
            ))}
          </nav>
          <div className={s.headerActions}>
            <a href="/request-access" className={s.contactLink}>
              Request access
            </a>
            <a href="/login" className={s.smallButton}>
              Log in
            </a>
            <button
              type="button"
              className={s.menuButton}
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileOpen}
              aria-controls="marketing-navigation"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
          {mobileOpen && (
            <nav
              id="marketing-navigation"
              className={s.mobileNav}
              aria-label="Mobile navigation"
            >
              {[
                ["#platform", "Platform"],
                ["#industries", "Industries"],
                ["#get-started", "Get started"],
                ["#faq", "FAQs"],
              ].map(([href, label]) => (
                <a key={href} href={href} onClick={() => setMobileOpen(false)}>
                  {label}
                  <ArrowRight size={14} />
                </a>
              ))}
            </nav>
          )}
        </header>
        <div className={s.heroCopy}>
          <Tag>ERP for stock, sales & finance</Tag>
          <h1>
            <span>Control</span> your business
            <br />
            and <span>make time</span> for
            <br />
            what comes next.
          </h1>
          <p>
            Bring your stock, orders and finances together.
            <br /> More clarity for your business. More time for your team.
          </p>
          <div className={s.heroActions}>
            <a href="/request-access" className={s.button}>
              Request access
            </a>
            <button
              type="button"
              className={s.demoButton}
              disabled
              title="Demo video coming soon"
              aria-label="Watch a demo — video coming soon"
            >
              <Play size={16} aria-hidden="true" />
              Watch a demo
            </button>
          </div>
        </div>
        <div className={s.heroProduct}>
          <div className={s.screenBack} />
          <div className={s.heroScreen}>
            <DashboardImage />
          </div>
          <div className={s.screenFade} />
        </div>
        <div className={s.capabilities} aria-label="Connected Ordra modules">
          {capabilities.map(({ title, Icon }) => (
            <span key={title}>
              <Icon size={24} strokeWidth={1.7} aria-hidden="true" />
              {title}
            </span>
          ))}
        </div>
      </section>
      <section className={s.platform} id="platform">
        <div className={s.sectionHeading}>
          <Tag Icon={ClipboardCheck}>A connected business</Tag>
          <h2>
            Business management.
            <br className={s.mobileOnly} />
            <span> Simple and connected.</span>
          </h2>
        </div>
        <div className={s.featureSplit}>
          <div className={s.stockArtwork}>
            <div className={s.artGradient} />
            <div className={s.stockScreen}>
              <ProductWindow />
            </div>
            <div className={s.floatingRow}>
              <span className={s.checkBox}>
                <Check size={13} />
              </span>
              <Package size={23} aria-hidden="true" />
              <div>
                <strong>A4 copy paper</strong>
                <span>Ikeja warehouse</span>
              </div>
              <span className={s.stockAvailable}>480 available</span>
            </div>
          </div>
          <div className={s.featureCopy}>
            <h3>
              Leave the scattered sheets.
              <br />
              Take control of the day.
            </h3>
            <p>
              Keep the records your business depends on in one place, with a
              connected view of your customers, stock and money.
            </p>
            <ul>
              {[
                "Customer and supplier records",
                "Sales orders and invoicing",
                "Stock across your warehouses",
                "Purchasing and approvals",
                "Payments and accounting",
              ].map((text) => (
                <li key={text}>
                  <CheckCircle2 size={18} aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
            <TextLink href="#controls">Explore the workflows</TextLink>
          </div>
        </div>
      </section>
      <section className={s.controlSection} id="controls">
        <div className={s.sectionHeading}>
          <Tag>The work, organised</Tag>
          <h2>
            <span>Clarity, accountability</span> and
            <br />
            room to <span>grow.</span>
          </h2>
        </div>
        <div className={s.controlSplit}>
          <div className={s.controlCopy}>
            <h3>Your business. In view.</h3>
            <p>
              Keep the details connected, from a warehouse movement to a
              customer payment.
            </p>
            <div className={s.accordion}>
              {controls.map((item, index) => (
                <div
                  className={
                    index === activeControl ? s.controlActive : s.controlItem
                  }
                  key={item.title}
                >
                  <button
                    type="button"
                    id={`control-${index}`}
                    aria-expanded={index === activeControl}
                    aria-controls={`control-panel-${index}`}
                    onClick={() => setActiveControl(index)}
                  >
                    <span>0{index + 1}</span>
                    {item.title}
                  </button>
                  <div
                    id={`control-panel-${index}`}
                    role="region"
                    aria-labelledby={`control-${index}`}
                    hidden={index !== activeControl}
                  >
                    <p>{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className={s.financeArtwork}>
            <div className={s.financeScreen}>
              <ProductWindow view={activeControl} title={control.window} />
            </div>
            <div className={s.floatingMetric} aria-live="polite">
              <span>{control.label}</span>
              <strong>{control.value}</strong>
              <i />
            </div>
          </div>
        </div>
      </section>

      <section className={s.planSection} id="get-started">
        <div className={s.planPanels}>
          <div className={s.planTop}>
            <h2>
              A workspace shaped
              <br />
              around your business.
            </h2>
            <TextLink href="#faq">Read the FAQs</TextLink>
          </div>
          <div className={s.planBottom}>
            <h2>
              Stock, sales and finance.
              <br />
              Ready to work together.
            </h2>
          </div>
        </div>
        <div className={s.portraitPanel}>
          <div className={s.portraitInner}>
            <div className={s.portraitImage}>
              <Image
                src="/landing/ordra-business-owner.png"
                alt="Illustrative business owner reviewing the day's work"
                fill
                sizes="(max-width:760px) 85vw, 320px"
              />
            </div>
            <p>
              More time for the
              <br />
              business you’re building.
            </p>
          </div>
        </div>
      </section>
      <section className={s.valuesSection}>
        <div className={s.sectionHeading}>
          <h2>
            Making the everyday work
            <br />
            of business <span>simpler.</span>
          </h2>
          <p>A shared system for the details that matter.</p>
        </div>
        <div className={s.valueGrid}>
          {[
            {
              Icon: Layers3,
              title: "Connected work",
              text: "Stock, orders and finance records that stay linked as your team moves forward.",
            },
            {
              Icon: UsersRound,
              title: "Clear responsibility",
              text: "Roles, location access and approval decisions that put the right people in control.",
            },
            {
              Icon: ShieldCheck,
              title: "A recorded trail",
              text: "Movement history, source documents and audit events to help you follow the work.",
            },
          ].map(({ Icon, title, text }) => (
            <article key={title}>
              <span className={s.valueIcon}>
                <Icon size={21} aria-hidden="true" />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className={s.industryBand} id="industries">
        <div className={s.industryInner}>
          <div className={s.industryArt} aria-hidden="true">
            {[
              ["retailer", s.layerRetailer],
              ["warehouse", s.layerWarehouse],
              ["owner", s.layerOwner],
            ].map(([portrait, layerClass]) => (
              <div
                className={`${s.industryLayer} ${layerClass}`}
                key={portrait}
              >
                <div className={s.industryPhoto}>
                  <Image
                    src={`/landing/ordra-${portrait}-portrait.png`}
                    alt=""
                    fill
                    sizes="160px"
                  />
                </div>
              </div>
            ))}
          </div>
          <div className={s.industryCopy}>
            <h2>
              Built around the way
              <br />
              your business works.
            </h2>
            <div className={s.industryTags}>
              {[
                "Wholesale",
                "Distribution",
                "Retail",
                "Trading businesses",
                "Office supplies",
                "Building materials",
                "Multi-branch teams",
                "Warehouse operations",
              ].map((text) => (
                <span key={text}>{text}</span>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className={s.walkthrough} id="walkthrough">
        <div className={s.walkthroughImage}>
          <DashboardImage />
        </div>
        <div className={s.walkthroughCopy} aria-live="polite">
          <div className={s.walkthroughLabel}>
            <Layers3 size={22} aria-hidden="true" />
            The connected workflow
          </div>
          <p className={s.walkthroughTitle}>{walk.title}</p>
          <p className={s.walkthroughText}>{walk.text}</p>
          <div className={s.walkthroughRecord}>
            <span>
              <FileText size={16} aria-hidden="true" />
              SO-1048
            </span>
            <strong>{walk.status}</strong>
          </div>
          <div className={s.walkthroughBottom}>
            <div>
              <span>{walk.label}</span>
              <strong>{walk.next}</strong>
            </div>
            <div className={s.arrowButtons}>
              <button
                type="button"
                aria-label="Previous workflow step"
                onClick={() =>
                  setActiveWalkthrough(
                    (activeWalkthrough + walkthrough.length - 1) %
                      walkthrough.length,
                  )
                }
              >
                <ArrowLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Next workflow step"
                onClick={() =>
                  setActiveWalkthrough(
                    (activeWalkthrough + 1) % walkthrough.length,
                  )
                }
              >
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </section>
      <section className={s.ctaSection} id="contact">
        <div className={s.ctaBanner}>
          <div>
            <h2>
              Bring the work together.
              <br />
              Move your business
              <br />
              forward.
            </h2>
          </div>
          <div className={s.ctaArt} aria-hidden="true">
            <div className={s.orbit} />
            <svg
              className={s.paymentConnector}
              viewBox="0 0 420 230"
              fill="none"
            >
              <path d="M111 106H193Q207 106 207 120V164Q207 178 221 178H301" />
              <circle cx="111" cy="106" r="3" />
              <circle cx="301" cy="178" r="3" />
            </svg>
            <span className={s.ctaPerson}>
              <Image
                src="/landing/ordra-finance-portrait.png"
                alt=""
                fill
                sizes="72px"
              />
            </span>
            <span className={s.personPlus}>
              <Plus size={12} />
            </span>
            <span className={s.connectedLabel}>Order approved</span>
            <div className={s.invoiceCard}>
              <FileText size={14} />
              <span>
                Invoice <strong>INV-0231</strong>
              </span>
            </div>
            <div className={s.paymentRecords}>
              <div>
                <span>Atlas Stores</span>
                <strong>$2,400.00</strong>
              </div>
              <div>
                <span>Customer invoice</span>
                <span>USD</span>
              </div>
              <div>
                <span>Payment allocation</span>
                <Check size={12} />
              </div>
            </div>
            <span className={s.paidLabel}>
              <CheckCircle2 size={15} />
              Payment recorded
            </span>
          </div>
        </div>
      </section>
      <section className={s.faqSection} id="faq">
        <div className={s.faqIntro}>
          <Tag Icon={FileText}>Before you get started</Tag>
          <h2>
            Good questions.
            <br />
            <span>Clear answers.</span>
          </h2>
          <p>
            A closer look at how Ordra fits your business and the people running
            it.
          </p>
          <div className={s.faqHelp}>
            <strong>Have a specific workflow in mind?</strong>
            <p>
              Tell us how your team works. We can talk through where Ordra fits.
            </p>
          </div>
        </div>
        <div className={s.faqList}>
          {faqs.map(([question, answer], index) => (
            <div key={question} data-open={openFaq === index}>
              <h3>
                <button
                  type="button"
                  id={`faq-question-${index}`}
                  aria-expanded={openFaq === index}
                  aria-controls={`faq-answer-${index}`}
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                >
                  <span className={s.faqQuestion}>{question}</span>
                  <span className={s.faqToggle}>
                    {openFaq === index ? (
                      <Minus size={17} aria-hidden="true" />
                    ) : (
                      <Plus size={17} aria-hidden="true" />
                    )}
                  </span>
                </button>
              </h3>
              <div
                id={`faq-answer-${index}`}
                role="region"
                aria-labelledby={`faq-question-${index}`}
                hidden={openFaq !== index}
              >
                <p>{answer}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className={s.contactStrip}>
        <Mail size={29} aria-hidden="true" />
        <div>
          <h2>Let’s talk about your business.</h2>
          <p>Tell us about your team, locations and first workflow.</p>
        </div>
        <a href="/request-access" className={s.whiteButton}>
          Request access <ArrowRight size={14} aria-hidden="true" />
        </a>
      </section>
      <footer className={s.footer}>
        <div className={s.footerMain}>
          <div className={s.footerBrand}>
            <a href="#top" className={s.brand} aria-label="Ordra home">
              <OrdraLogo tone="ivory" />
            </a>
            <p>
              More clarity for
              <br />
              your business.
              <br />
              More room to grow.
            </p>
          </div>
          {[
            {
              title: "Ordra",
              links: [
                ["The platform", "#platform"],
                ["Who it’s for", "#industries"],
                ["Get started", "#get-started"],
              ],
            },
            {
              title: "The work",
              links: [
                ["Business workflows", "#controls"],
                ["How orders move", "#walkthrough"],
                ["Getting started", "#get-started"],
              ],
            },
            {
              title: "Support",
              links: [
                ["Common questions", "#faq"],
                ["Workspace login", "/login"],
              ],
            },
          ].map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.links.map(([label, href]) => (
                  <li key={label}>
                    <a href={href}>{label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className={s.footerBottom}>
          <span>© {new Date().getFullYear()} Ordra. All rights reserved.</span>
          <span>Stock. Sales. Purchasing. Finance.</span>
        </div>
      </footer>
    </main>
  );
}
