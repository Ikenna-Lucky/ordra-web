import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  FileText,
  Globe2,
  MapPin,
  Package,
  ReceiptText,
  Truck,
  UserRound,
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
  ["Payment route", "Connect a payment method", false],
];

const workflow: Array<[string, boolean, LucideIcon]> = [
  ["Check stock", true, FileText],
  ["Create sales order", false, ReceiptText],
  ["Pick, pack and dispatch", false, Truck],
  ["Confirm delivery", false, CheckCircle2],
];

const activity: Array<[string, string, string, LucideIcon]> = [
  ["Order created", "SO-1048", "2m ago", FileText],
  ["Invoice generated", "INV-2291", "12m ago", ReceiptText],
  ["Payment received", "$12,480.00", "28m ago", CreditCard],
  ["Stock updated", "128 units - Main Warehouse", "2h ago", Package],
];

const metrics = [
  ["Open orders", "12", "3 this week", false],
  ["Inventory on hand", "1,842", "6%", false],
  ["Invoices pending", "3", "$24,600.00", true],
  ["Payments received", "$128,400", "12%", false],
];

export default function DashboardPage() {
  return (
    <AppShell active="dashboard">
      <section className="grid grid-cols-[minmax(0,1fr)_minmax(340px,0.48fr)] gap-5 max-[1120px]:grid-cols-1">
        <div className="px-2 py-4">
          <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
            Welcome to Ordra
          </p>
          <h1
            className={`${displayFont} mt-3 mb-0 text-[3rem] font-[620] leading-[1.02] tracking-0 text-[var(--ink)] max-[760px]:text-[2.35rem]`}
          >
            Workspace ready
          </h1>
          <p className="mt-2 mb-0 max-w-[640px] text-[1.32rem] leading-[1.35] text-[var(--muted)] max-[760px]:text-[1.08rem]">
            Your workspace is set up. Here&apos;s what to do next.
          </p>
        </div>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="m-0 text-lg font-semibold">Workspace details</h2>
            <Link
              href="#"
              className="text-sm font-semibold text-[var(--muted)] underline underline-offset-2"
            >
              Edit
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-5 max-[620px]:grid-cols-1">
            <div className="grid gap-3">
              {[
                [Building2, "Northline Supply Co."],
                [Globe2, "United States - USD"],
                [MapPin, "3 locations"],
              ].map(([Icon, label]) => (
                <div
                  className="grid grid-cols-[32px_1fr] items-center gap-3"
                  key={label as string}
                >
                  <Icon size={21} aria-hidden="true" />
                  <span className="text-sm font-semibold">
                    {label as string}
                  </span>
                </div>
              ))}
            </div>
            <div className="grid gap-3 border-l border-[rgb(16_20_15_/_10%)] pl-5 max-[620px]:border-l-0 max-[620px]:pl-0">
              {[
                [UserRound, "Owner"],
                [UsersRound, "2 team members"],
              ].map(([Icon, label]) => (
                <div
                  className="grid grid-cols-[32px_1fr] items-center gap-3"
                  key={label as string}
                >
                  <Icon size={21} aria-hidden="true" />
                  <span className="text-sm font-semibold">
                    {label as string}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-[minmax(280px,0.95fr)_minmax(320px,1fr)_minmax(280px,0.95fr)] gap-4 max-[1220px]:grid-cols-2 max-[820px]:grid-cols-1">
        <Panel title="Setup checklist" meta="3 / 5">
          <div className="grid">
            {checklist.map(([title, detail, done]) => (
              <div
                className="grid min-h-[67px] grid-cols-[36px_1fr_auto] items-center gap-4 border-t border-[rgb(16_20_15_/_8%)] first:border-t-0"
                key={title as string}
              >
                <span
                  className={`inline-flex size-8 items-center justify-center rounded-full ${
                    done
                      ? "bg-[rgb(48_173_92_/_16%)] text-[#15934a]"
                      : "border-2 border-[rgb(16_20_15_/_46%)] text-transparent"
                  }`}
                >
                  <Check size={18} strokeWidth={3} aria-hidden="true" />
                </span>
                <div>
                  <strong className="block text-[0.96rem] leading-tight">
                    {title as string}
                  </strong>
                  <span className="mt-1 block text-sm text-[var(--muted)]">
                    {detail as string}
                  </span>
                </div>
                <ArrowRight
                  size={17}
                  className="text-[var(--muted)]"
                  aria-hidden="true"
                />
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Start your first workflow" meta="Recommended">
          <div className="grid grid-cols-[52px_1fr] gap-4">
            <span className="inline-flex size-12 items-center justify-center rounded-full border border-[rgb(16_20_15_/_12%)] bg-[#fffdf7]">
              <Package size={25} aria-hidden="true" />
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
          <div className="mt-6 grid gap-0">
            {workflow.map(([label, active, Icon], index) => (
              <div
                className="grid min-h-[46px] grid-cols-[26px_34px_1fr] items-center gap-3"
                key={label}
              >
                <span className="relative flex h-full items-center justify-center">
                  {index !== 0 ? (
                    <span className="absolute top-0 h-1/2 w-px bg-[rgb(16_20_15_/_18%)]" />
                  ) : null}
                  {index !== workflow.length - 1 ? (
                    <span className="absolute bottom-0 h-1/2 w-px bg-[rgb(16_20_15_/_18%)]" />
                  ) : null}
                  <span
                    className={`relative z-10 size-3 rounded-full ${
                      active
                        ? "bg-[#10a34a]"
                        : "border-2 border-[rgb(16_20_15_/_34%)] bg-[#fffaf1]"
                    }`}
                  />
                </span>
                <span
                  className={`inline-flex size-8 items-center justify-center rounded-full ${
                    active
                      ? "bg-[rgb(216_255_82_/_35%)]"
                      : "bg-transparent"
                  }`}
                >
                  <Icon size={19} aria-hidden="true" />
                </span>
                <span className="text-sm font-medium text-[var(--ink)]">
                  {label}
                </span>
              </div>
            ))}
          </div>
          <button className="mt-6 inline-flex min-h-11 min-w-[185px] items-center justify-center gap-2 rounded-md border border-[rgb(16_20_15_/_12%)] bg-[var(--green-dark)] px-4 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255_/_12%)]">
            Start workflow
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </Panel>

        <Panel title="Recent activity" meta="View all">
          <div className="grid gap-0">
            {activity.map(([title, detail, time, Icon], index) => (
              <div
                className="grid min-h-[78px] grid-cols-[18px_48px_1fr_auto] items-center gap-3"
                key={`${title}-${detail}`}
              >
                <span className="relative flex h-full items-center justify-center">
                  {index !== 0 ? (
                    <span className="absolute top-0 h-1/2 w-px bg-[rgb(16_20_15_/_12%)]" />
                  ) : null}
                  {index !== activity.length - 1 ? (
                    <span className="absolute bottom-0 h-1/2 w-px bg-[rgb(16_20_15_/_12%)]" />
                  ) : null}
                  <span className="relative z-10 size-3 rounded-full bg-[#10a34a]" />
                </span>
                <span className="inline-flex size-12 items-center justify-center rounded-full border border-[rgb(16_20_15_/_9%)] bg-[#fffdf7]">
                  <Icon size={21} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <strong className="block truncate text-[0.96rem]">
                    {title}
                  </strong>
                  <span className="mt-1 block truncate text-sm text-[var(--muted)]">
                    {detail}
                  </span>
                </div>
                <span className="text-sm font-medium text-[var(--muted)]">
                  {time}
                </span>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid grid-cols-4 gap-4 pb-4 max-[1180px]:grid-cols-2 max-[680px]:grid-cols-1">
        {metrics.map(([label, value, note, muted]) => (
          <article
            className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_32px_rgb(37_32_20_/_5%)]"
            key={label as string}
          >
            <p className="m-0 text-sm font-medium text-[var(--ink)]">
              {label as string}
            </p>
            <div className="mt-2 flex items-end justify-between gap-4">
              <strong className="text-[2rem] leading-none">
                {value as string}
              </strong>
              <SparkBars muted={Boolean(muted)} />
            </div>
            <p
              className={`mt-3 mb-0 text-sm font-medium ${
                muted ? "text-[var(--muted)]" : "text-[#0b8f43]"
              }`}
            >
              {muted ? "" : "up "}
              {note as string}
            </p>
          </article>
        ))}
      </section>
    </AppShell>
  );
}
