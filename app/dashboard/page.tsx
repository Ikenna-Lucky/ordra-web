"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
import { MetricSymbol } from "@/components/app/metric-symbol";
import { Panel } from "@/components/app/panel";
import {
  CurrentUserContext,
  InventoryAvailabilityRow,
  SalesControlSummary,
  TenantHealthSummary,
  TenantMarketSettings,
  UsageSummary,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

const workflow: Array<[string, boolean, LucideIcon]> = [
  ["Check stock", true, FileText],
  ["Create sales order", false, ReceiptText],
  ["Pick, pack and dispatch", false, Truck],
  ["Confirm delivery", false, CheckCircle2],
];

type DashboardData = {
  availability: InventoryAvailabilityRow[];
  health: TenantHealthSummary;
  marketSettings: TenantMarketSettings;
  me: CurrentUserContext;
  sales: SalesControlSummary;
  usage: UsageSummary;
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");

  useEffect(() => {
    let isMounted = true;
    const session = readSession();

    if (!session) {
      Promise.resolve().then(() => {
        if (isMounted) {
          setLoadState("signed-out");
        }
      });
      return;
    }

    Promise.all([
      ordraApi.me(session.accessToken),
      ordraApi.tenantHealth(session.accessToken),
      ordraApi.tenantMarketSettings(session.accessToken),
      ordraApi.usageSummary(session.accessToken),
      ordraApi.inventoryAvailability(session.accessToken),
      ordraApi.salesControlSummary(session.accessToken),
    ])
      .then(([me, health, marketSettings, usage, availability, sales]) => {
        if (!isMounted) {
          return;
        }

        setData({ availability, health, marketSettings, me, sales, usage });
        setLoadState("ready");
      })
      .catch(() => {
        if (isMounted) {
          setLoadState("error");
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const view = useMemo(() => buildDashboardView(data), [data]);

  return (
    <AppShell active="dashboard">
      {loadState === "error" ? (
        <section className="rounded-[14px] border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_8%)] p-4 text-sm font-semibold text-[var(--amber)]">
          Dashboard data could not be loaded from the backend.
        </section>
      ) : null}

      {loadState === "signed-out" ? (
        <section className="rounded-[14px] border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_8%)] p-4 text-sm font-semibold text-[var(--amber)]">
          Sign in to load workspace setup, metrics, and operating context.
        </section>
      ) : null}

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
            {view.subtitle}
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
                [Building2, view.tenantName],
                [Globe2, view.marketLabel],
                [MapPin, view.locationLabel],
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
                [UserRound, view.roleLabel],
                [UsersRound, view.teamLabel],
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
        <Panel title="Setup checklist" meta={view.checklistMeta}>
          <div className="grid">
            {view.checklist.map(({ detail, done, title }) => (
              <div
                className="grid min-h-[67px] grid-cols-[36px_1fr_auto] items-center gap-4 border-t border-[rgb(16_20_15_/_8%)] first:border-t-0"
                key={title}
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
                    {title}
                  </strong>
                  <span className="mt-1 block text-sm text-[var(--muted)]">
                    {detail}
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

        <Panel title="Recent activity" meta="Live feed">
          <div className="grid min-h-[280px] place-items-center rounded-[12px] border border-dashed border-[rgb(16_20_15_/_16%)] bg-[#fffdf7] p-5 text-center">
            <div>
              <span className="mx-auto mb-3 inline-flex size-12 items-center justify-center rounded-full bg-[rgb(0_123_95_/_8%)] text-[var(--green)]">
                <FileText size={21} aria-hidden="true" />
              </span>
              <strong className="block text-sm">No activity yet</strong>
              <span className="mt-1 block text-sm leading-[1.5] text-[var(--muted)]">
                Orders, invoices, payments, and stock movements will appear here
                as your team works.
              </span>
            </div>
          </div>
        </Panel>
      </section>

      <section className="grid grid-cols-4 gap-4 pb-4 max-[1180px]:grid-cols-2 max-[680px]:grid-cols-1">
        {view.metrics.map(({ Icon, label, muted, note, value }) => (
          <article
            className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_32px_rgb(37_32_20_/_5%)]"
            key={label}
          >
            <p className="m-0 text-sm font-medium text-[var(--ink)]">
              {label}
            </p>
            <div className="mt-2 flex items-end justify-between gap-4">
              <strong className="text-[2rem] leading-none">{value}</strong>
              <MetricSymbol danger={muted} Icon={Icon} />
            </div>
            <p
              className={`mt-3 mb-0 text-sm font-medium ${
                muted ? "text-[var(--muted)]" : "text-[#0b8f43]"
              }`}
            >
              {note}
            </p>
          </article>
        ))}
      </section>
    </AppShell>
  );
}

function buildDashboardView(data: DashboardData | null) {
  const tenantName = data?.me.tenant.name ?? "Workspace";
  const currency =
    data?.marketSettings.baseCurrency ?? data?.me.tenant.baseCurrency ?? "USD";
  const marketName =
    data?.marketSettings.market?.name ??
    data?.me.tenant.marketSettings?.market?.name ??
    data?.me.tenant.countryCode ??
    "Market";
  const warehouseCount = data?.health.structure.warehouseCount ?? 0;
  const teamCount = data?.health.users.activeMembershipCount ?? 0;
  const roleLabel =
    data?.me.membership.roles.find((role) =>
      role.name.toLowerCase().includes("owner"),
    )?.name ??
    data?.me.membership.roles[0]?.name ??
    "Role";
  const inventoryOnHand = sumQuantity(data?.availability, "onHandQty");
  const paymentRouteCount = data?.marketSettings.enabledPaymentProviders?.length ?? 0;
  const checklist = [
    {
      detail: data?.marketSettings.market?.name ?? marketName,
      done: Boolean(data?.marketSettings.market || data?.marketSettings.countryCode),
      title: "Market profile",
    },
    {
      detail: currency,
      done: Boolean(data?.marketSettings.baseCurrency),
      title: "Currency policy",
    },
    {
      detail:
        warehouseCount > 0
          ? `${warehouseCount} active ${warehouseCount === 1 ? "warehouse" : "warehouses"}`
          : "Create a warehouse",
      done: warehouseCount > 0,
      title: "First warehouse",
    },
    {
      detail:
        teamCount > 1
          ? `${teamCount} active team members`
          : "Invite your team",
      done: teamCount > 1,
      title: "Owner invite",
    },
    {
      detail:
        paymentRouteCount > 0
          ? `${paymentRouteCount} payment ${paymentRouteCount === 1 ? "route" : "routes"} enabled`
          : "Connect a payment method",
      done: paymentRouteCount > 0,
      title: "Payment route",
    },
  ];
  const completedChecklistItems = checklist.filter((item) => item.done).length;

  return {
    checklist,
    checklistMeta: `${completedChecklistItems} / ${checklist.length}`,
    locationLabel:
      warehouseCount === 1 ? "1 location" : `${warehouseCount} locations`,
    marketLabel: `${marketName} - ${currency}`,
    metrics: [
      {
        Icon: ReceiptText,
        label: "Open orders",
        muted: false,
        note: `${data?.usage.operations.openPurchaseOrders ?? 0} purchase orders open`,
        value: formatCount(data?.usage.operations.openSalesOrders),
      },
      {
        Icon: Package,
        label: "Inventory on hand",
        muted: false,
        note: `${data?.usage.inventory.productsWithStockBalances ?? 0} stocked products`,
        value: formatCount(inventoryOnHand),
      },
      {
        Icon: FileText,
        label: "Invoices pending",
        muted: true,
        note: formatMoney(data?.sales.invoiceOutstandingMinor, currency),
        value: formatCount(data?.sales.openInvoiceCount),
      },
      {
        Icon: CreditCard,
        label: "Payments received",
        muted: false,
        note: `${data?.sales.dispatchCount ?? 0} dispatches in period`,
        value: formatMoney(data?.sales.paymentReceivedMinor, currency),
      },
    ],
    roleLabel,
    subtitle:
      data === null
        ? "Sign in to load setup progress and operating metrics."
        : "Your workspace is set up. Here's what to do next.",
    teamLabel: teamCount === 1 ? "1 team member" : `${teamCount} team members`,
    tenantName,
  };
}

function sumQuantity(
  rows: InventoryAvailabilityRow[] | undefined,
  key: "availableQty" | "onHandQty" | "quarantinedQty" | "reservedQty",
) {
  return (rows ?? []).reduce((total, row) => total + Number(row[key] ?? 0), 0);
}

function formatCount(value: number | undefined) {
  return new Intl.NumberFormat("en").format(value ?? 0);
}

function formatMoney(valueMinor: number | undefined, currencyCode: string) {
  return new Intl.NumberFormat("en", {
    currency: currencyCode,
    maximumFractionDigits: 0,
    style: "currency",
  }).format((valueMinor ?? 0) / 100);
}
