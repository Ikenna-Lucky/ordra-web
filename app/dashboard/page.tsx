import Link from "next/link";
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  CreditCard,
  FileText,
  Globe2,
  Package,
  ReceiptText,
  Route,
  ShieldCheck,
  Truck,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { Panel } from "@/components/app/panel";
import { SparkBars } from "@/components/app/spark-bars";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

const checklist = [
  ["Market profile", "United States", true],
  ["Currency policy", "USD", true],
  ["First warehouse", "Main Warehouse", true],
  ["Owner invite", "Invite your team", false],
  ["Payment route", "Connect Stripe", false],
];

const workflow: Array<[string, string, boolean, LucideIcon]> = [
  ["Check stock", "Ready", true, Package],
  ["Create sales order", "Next", true, FileText],
  ["Pick, pack and dispatch", "Waiting", false, Truck],
  ["Confirm delivery", "Waiting", false, Check],
];

const activity: Array<[string, string, string, LucideIcon, "green" | "amber"]> =
  [
    ["Order created", "SO-1048", "2m ago", FileText, "green"],
    ["Invoice generated", "INV-2291", "12m ago", ReceiptText, "green"],
    ["Payment received", "$12,480.00", "28m ago", CreditCard, "green"],
    ["Stock updated", "128 units - Main Warehouse", "2h ago", Package, "green"],
    ["Dispatch released", "Route A7 - Dock 4", "3h ago", Truck, "amber"],
  ];

const metrics = [
  ["Open orders", "12", "3 this week", "up"],
  ["Inventory on hand", "1,842", "6% steady", "up"],
  ["Invoices pending", "3", "$24,600.00", "flat"],
  ["Payments received", "$128,400", "12% this week", "up"],
];

const attention = [
  ["Inventory risk", "18 products below reorder level", "Review stock"],
  ["Approval queue", "4 purchase requests need an owner", "Open approvals"],
  ["Cash trail", "3 invoices due before Friday", "Review finance"],
];

export default function DashboardPage() {
  return (
    <AppShell active="dashboard">
      <section className="grid grid-cols-[minmax(0,1fr)_minmax(300px,0.45fr)] gap-4 max-[1180px]:grid-cols-1">
        <div className="rounded-[26px] border border-[rgb(16_20_15_/_10%)] bg-white p-6 shadow-[0_18px_50px_rgb(37_32_20_/_6%)]">
          <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
            Welcome to Ordra
          </p>
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 max-[720px]:grid-cols-1">
            <div>
              <h1
                className={`${displayFont} m-0 text-[3.05rem] font-[390] leading-[1.05] tracking-0 max-[760px]:text-[2.35rem]`}
              >
                Workspace ready
              </h1>
              <p className="mt-2 mb-0 max-w-[640px] text-[1.02rem] leading-[1.65] text-[var(--muted)]">
                Your operating desk is configured. Start with the first
                workflow, then invite the rest of the team when the lane is
                clean.
              </p>
            </div>
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--green)] px-4 text-sm font-black text-white no-underline shadow-[0_14px_35px_rgb(0_87_67_/_20%)]"
              href="#workflow"
            >
              Start workflow
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-[26px] border border-[rgb(16_20_15_/_10%)] bg-white p-5 shadow-[0_18px_50px_rgb(37_32_20_/_6%)] max-[620px]:grid-cols-1">
          {[
            [Globe2, "Market", "United States - USD"],
            [Route, "Locations", "3 active"],
            [UsersRound, "Your role", "Owner"],
            [ShieldCheck, "Access", "Tenant-safe"],
          ].map(([Icon, label, value]) => (
            <div
              className="grid grid-cols-[34px_1fr] gap-2"
              key={label as string}
            >
              <Icon
                className="mt-1 text-[var(--green-dark)]"
                size={19}
                aria-hidden="true"
              />
              <div>
                <span className="block text-xs font-bold text-[var(--muted)]">
                  {label as string}
                </span>
                <strong className="block text-sm text-[var(--ink)]">
                  {value as string}
                </strong>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-[minmax(280px,0.95fr)_minmax(320px,1fr)_minmax(280px,0.95fr)] gap-4 max-[1220px]:grid-cols-2 max-[820px]:grid-cols-1">
        <Panel title="Setup checklist" meta="3 / 5">
          <div className="grid gap-1">
            {checklist.map(([title, detail, done]) => (
              <div
                className="grid min-h-[58px] grid-cols-[36px_1fr_auto] items-center gap-3 border-t border-[rgb(16_20_15_/_8%)] first:border-t-0"
                key={title as string}
              >
                <span
                  className={`inline-flex size-7 items-center justify-center rounded-full ${
                    done
                      ? "bg-[rgb(48_173_92_/_14%)] text-[#15934a]"
                      : "border border-[rgb(16_20_15_/_34%)] text-transparent"
                  }`}
                >
                  <Check size={16} aria-hidden="true" />
                </span>
                <div>
                  <strong className="block text-sm">{title as string}</strong>
                  <span className="text-sm text-[var(--muted)]">
                    {detail as string}
                  </span>
                </div>
                <ArrowRight
                  size={15}
                  className="text-[var(--muted)]"
                  aria-hidden="true"
                />
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="Start your first workflow"
          meta="Recommended"
          id="workflow"
        >
          <div className="grid grid-cols-[48px_1fr] gap-4">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0]">
              <Package size={24} aria-hidden="true" />
            </span>
            <div>
              <h2 className="m-0 text-lg font-semibold">
                Stock promise to dispatch
              </h2>
              <p className="mt-1 mb-0 text-sm leading-[1.55] text-[var(--muted)]">
                From stock check to customer delivery.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3">
            {workflow.map(([label, status, done, Icon]) => (
              <div
                className="grid grid-cols-[24px_32px_1fr_auto] items-center gap-3"
                key={label}
              >
                <span
                  className={`size-2.5 rounded-full ${
                    done
                      ? "bg-[#15934a]"
                      : "border border-[rgb(16_20_15_/_28%)]"
                  }`}
                />
                <Icon
                  size={18}
                  className="text-[var(--ink)]"
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold">{label}</span>
                <span className="text-xs font-bold text-[var(--muted)]">
                  {status}
                </span>
              </div>
            ))}
          </div>
          <button className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-0 bg-[var(--green-dark)] px-4 text-sm font-black text-white">
            Open workflow
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </Panel>

        <Panel title="Recent activity" meta="View all">
          <div className="grid gap-4">
            {activity.map(([title, detail, time, Icon, tone]) => (
              <div
                className="grid grid-cols-[20px_38px_1fr_auto] items-center gap-3"
                key={`${title}-${detail}`}
              >
                <span
                  className={`size-2.5 rounded-full ${
                    tone === "amber" ? "bg-[var(--amber)]" : "bg-[#15934a]"
                  }`}
                />
                <span className="inline-flex size-9 items-center justify-center rounded-full border border-[rgb(16_20_15_/_8%)] bg-[#fffaf0]">
                  <Icon size={17} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <strong className="block truncate text-sm">{title}</strong>
                  <span className="block truncate text-sm text-[var(--muted)]">
                    {detail}
                  </span>
                </div>
                <span className="text-xs font-semibold text-[var(--muted)]">
                  {time}
                </span>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[680px]:grid-cols-1">
        {metrics.map(([label, value, note, trend]) => (
          <div
            className="rounded-[22px] border border-[rgb(16_20_15_/_10%)] bg-white p-5 shadow-[0_14px_40px_rgb(37_32_20_/_5%)]"
            key={label}
          >
            <p className="m-0 text-sm font-semibold text-[var(--muted)]">
              {label}
            </p>
            <div className="mt-2 flex items-end justify-between gap-4">
              <strong className="text-[2rem] leading-none">{value}</strong>
              <SparkBars muted={trend === "flat"} />
            </div>
            <p
              className={`mt-3 mb-0 text-sm font-semibold ${
                trend === "flat" ? "text-[var(--muted)]" : "text-[#15934a]"
              }`}
            >
              {trend === "up" ? "up " : ""}
              {note}
            </p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-[minmax(0,1fr)_minmax(320px,0.52fr)] gap-4 pb-4 max-[1100px]:grid-cols-1">
        <Panel title="Today's operating attention" meta="Owner view">
          <div className="grid gap-3">
            {attention.map(([title, detail, action]) => (
              <div
                className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl border border-[rgb(16_20_15_/_8%)] bg-[#fffaf0] p-4 max-[680px]:grid-cols-1"
                key={title}
              >
                <div>
                  <strong className="block">{title}</strong>
                  <span className="mt-1 block text-sm text-[var(--muted)]">
                    {detail}
                  </span>
                </div>
                <button className="inline-flex min-h-10 items-center justify-center rounded-full border border-[rgb(16_20_15_/_12%)] bg-white px-4 text-sm font-black text-[var(--green)]">
                  {action}
                </button>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Controls" meta="Active">
          <div className="grid gap-3">
            {[
              [
                ShieldCheck,
                "Tenant-safe access",
                "Branch and warehouse scopes enforced",
              ],
              [
                ClipboardCheck,
                "Audit trail",
                "High-risk actions record state and owner",
              ],
              [
                Globe2,
                "Market settings",
                "Currency, provider, and document profile ready",
              ],
            ].map(([Icon, title, detail]) => (
              <div
                className="grid grid-cols-[42px_1fr] gap-3"
                key={title as string}
              >
                <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-[rgb(0_123_95_/_8%)] text-[var(--green)]">
                  <Icon size={19} aria-hidden="true" />
                </span>
                <div>
                  <strong className="block text-sm">{title as string}</strong>
                  <span className="text-sm leading-[1.45] text-[var(--muted)]">
                    {detail as string}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </section>
    </AppShell>
  );
}
