"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  FileText,
  Globe2,
  MapPin,
  Package,
  ReceiptText,
  Truck,
  UserRound,
  UsersRound,
} from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import { Panel } from "@/components/app/panel";
import {
  CurrentUserContext,
  InventoryAvailabilityRow,
  PurchaseOrder,
  SalesInvoice,
  SalesControlSummary,
  SalesOrder,
  SalesPayment,
  SupplierBill,
  SupplierPayment,
  TenantHealthSummary,
  TenantMarketSettings,
  UsageSummary,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type DashboardData = {
  availability: InventoryAvailabilityRow[];
  health: TenantHealthSummary;
  invoices: SalesInvoice[];
  marketSettings: TenantMarketSettings;
  me: CurrentUserContext;
  purchaseOrders: PurchaseOrder[];
  sales: SalesControlSummary;
  salesOrders: SalesOrder[];
  salesPayments: SalesPayment[];
  supplierBills: SupplierBill[];
  supplierPayments: SupplierPayment[];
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
      ordraApi.salesOrders(session.accessToken),
      ordraApi.salesInvoices(session.accessToken),
      ordraApi.salesPayments(session.accessToken),
      ordraApi.purchaseOrders(session.accessToken),
      ordraApi.supplierBills(session.accessToken),
      ordraApi.supplierPayments(session.accessToken),
    ])
      .then(
        ([
          me,
          health,
          marketSettings,
          usage,
          availability,
          sales,
          salesOrders,
          invoices,
          salesPayments,
          purchaseOrders,
          supplierBills,
          supplierPayments,
        ]) => {
          if (!isMounted) {
            return;
          }

          setData({
            availability,
            health,
            invoices,
            marketSettings,
            me,
            purchaseOrders,
            sales,
            salesOrders,
            salesPayments,
            supplierBills,
            supplierPayments,
            usage,
          });
          setLoadState("ready");
        },
      )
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

  if (loadState === "loading") {
    return (
      <AppShell active="dashboard">
        <WorkspaceLoadingState label="Loading workspace dashboard" />
      </AppShell>
    );
  }

  return (
    <AppShell active="dashboard">
      {loadState === "error" ? (
        <section className="rounded-[14px] border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_8%)] p-4 text-sm font-semibold text-[var(--amber-text)]">
          We couldn’t load your workspace. Please refresh the page to try again.
        </section>
      ) : null}

      <section className="grid items-start grid-cols-[minmax(0,1fr)_minmax(340px,0.48fr)] gap-5 max-[1120px]:grid-cols-1">
        <div className="px-2 py-4">
          <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
            Welcome to Ordra
          </p>
          <h1
            className={`${displayFont} mt-3 mb-0 text-[3rem] font-[620] leading-[1.02] tracking-0 text-[var(--ink)] max-[760px]:text-[2.35rem]`}
          >
            {data
              ? view.setupComplete
                ? "Workspace ready"
                : "Your business at a glance"
              : "Your workspace"}
          </h1>
          <p className="mt-2 mb-0 max-w-[640px] text-[1.32rem] leading-[1.35] text-[var(--muted)] max-[760px]:text-[1.08rem]">
            {view.subtitle}
          </p>
        </div>

        <details
          open={!view.setupComplete}
          className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]"
        >
          <summary className="cursor-pointer text-lg font-semibold">
            Workspace details
          </summary>
          <div className="mb-5 flex items-center justify-between gap-4">
            <Link
              href="/settings"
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
        </details>
      </section>

      <Panel
        title="Needs your attention"
        meta={data ? `${view.attention.length} tasks` : "Not loaded"}
      >
        {data ? (
          view.attention.length ? (
            <ul className="grid gap-2">
              {view.attention.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex min-h-12 items-center justify-between gap-4 rounded-lg border border-black/10 px-4 py-3 text-sm hover:bg-black/5"
                  >
                    <span>
                      <strong className="block">{item.title}</strong>
                      <span className="text-[var(--muted)]">{item.detail}</span>
                    </span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              You’re all caught up. No approvals need your attention.
            </p>
          )
        ) : (
          <p className="text-sm text-[var(--muted)]">
            Your tasks will appear here when you sign in.
          </p>
        )}
      </Panel>

      <section className="grid grid-cols-[minmax(280px,0.95fr)_minmax(320px,1fr)_minmax(280px,0.95fr)] gap-4 max-[1220px]:grid-cols-2 max-[820px]:grid-cols-1">
        <article className="rounded-[14px] border border-black/10 bg-[#fffaf1] p-5">
          <h2 className="m-0 text-lg font-semibold">Setup checklist</h2>
          <div className="grid">
            {view.checklist.map(({ detail, done, title, href }) => (
              <Link
                href={href}
                className="grid min-h-[67px] grid-cols-[36px_1fr_auto] items-center gap-4 border-t border-[rgb(16_20_15_/_8%)] first:border-t-0"
                key={title}
              >
                <span
                  className={`inline-flex size-8 items-center justify-center rounded-full ${
                    done
                      ? "bg-[rgb(48_173_92_/_16%)] text-[var(--green-dark)]"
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
              </Link>
            ))}
          </div>
        </article>

        <Panel title="Live workflow" meta={view.workflowMeta}>
          <div className="grid grid-cols-[52px_1fr] gap-4">
            <span className="inline-flex size-12 items-center justify-center rounded-full border border-[rgb(16_20_15_/_12%)] bg-[#fffdf7]">
              <Package size={25} aria-hidden="true" />
            </span>
            <div>
              <h2 className="m-0 text-lg font-semibold">
                Stock promise to cash
              </h2>
              <p className="mt-1 mb-0 text-sm leading-[1.55] text-[var(--muted)]">
                Counts from stock, order, dispatch, invoice, and payment
                records.
              </p>
            </div>
          </div>
          <div className="mt-6 grid gap-0">
            {view.workflow.map(({ active, count, Icon, label }, index) => (
              <div
                className="grid min-h-[46px] grid-cols-[26px_34px_1fr] items-center gap-3"
                key={label}
              >
                <span className="relative flex h-full items-center justify-center">
                  {index !== 0 ? (
                    <span className="absolute top-0 h-1/2 w-px bg-[rgb(16_20_15_/_18%)]" />
                  ) : null}
                  {index !== view.workflow.length - 1 ? (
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
                    active ? "bg-[rgb(216_255_82_/_35%)]" : "bg-transparent"
                  }`}
                >
                  <Icon size={19} aria-hidden="true" />
                </span>
                <span className="flex items-center justify-between gap-3 text-sm font-medium text-[var(--ink)]">
                  <span>{label}</span>
                  <strong className="text-[var(--muted)]">{count}</strong>
                </span>
              </div>
            ))}
          </div>
          <Link
            className="mt-6 inline-flex min-h-11 min-w-[185px] items-center justify-center gap-2 rounded-md border border-[rgb(16_20_15_/_12%)] bg-[var(--green-dark)] px-4 text-sm font-semibold text-white no-underline shadow-[inset_0_1px_0_rgb(255_255_255_/_12%)]"
            href="/orders/new"
          >
            Start workflow
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </Panel>

        <Panel title="Recent activity" meta="Live feed">
          {view.activity.length > 0 ? (
            <div className="grid gap-2">
              {view.activity.map((item) => (
                <Link
                  className="grid grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-3 py-3 text-sm text-[var(--ink)] no-underline transition hover:border-[rgb(0_123_95_/_30%)] hover:bg-[rgb(0_123_95_/_5%)]"
                  href={item.href}
                  key={`${item.kind}-${item.reference}`}
                >
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]">
                    <item.Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <strong className="block truncate">{item.title}</strong>
                    <span className="block truncate text-[var(--muted)]">
                      {item.detail}
                    </span>
                  </span>
                  <span className="text-xs font-bold text-[var(--muted)]">
                    {item.date}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid min-h-[280px] place-items-center rounded-[12px] border border-dashed border-[rgb(16_20_15_/_16%)] bg-[#fffdf7] p-5 text-center">
              <div>
                <span className="mx-auto mb-3 inline-flex size-12 items-center justify-center rounded-full bg-[rgb(0_123_95_/_8%)] text-[var(--green)]">
                  <FileText size={21} aria-hidden="true" />
                </span>
                <strong className="block text-sm">No activity yet</strong>
                <span className="mt-1 block text-sm leading-[1.5] text-[var(--muted)]">
                  Orders, invoices, payments, and supplier bills will appear
                  here as your team works.
                </span>
              </div>
            </div>
          )}
        </Panel>
      </section>

      <section className="grid grid-cols-4 gap-4 pb-4 max-[1180px]:grid-cols-2 max-[680px]:grid-cols-1">
        {view.metrics.map(({ label, muted, note, value }) => (
          <article
            className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_32px_rgb(37_32_20_/_5%)]"
            key={label}
          >
            <p className="m-0 text-sm font-medium text-[var(--ink)]">{label}</p>
            <strong className="mt-2 block break-all text-[2rem] leading-tight tabular-nums">
              {value}
            </strong>
            <p
              className={`mt-3 mb-0 text-sm font-medium ${
                muted ? "text-[var(--muted)]" : "text-[var(--green-dark)]"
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
  const paymentsReceived = data?.salesPayments.filter(
    (payment) => payment.status !== "VOIDED",
  ).length;
  const paymentRouteCount =
    data?.marketSettings.enabledPaymentProviders?.length ?? 0;
  const checklist = [
    {
      detail: data?.marketSettings.market?.name ?? marketName,
      done: Boolean(
        data?.marketSettings.market || data?.marketSettings.countryCode,
      ),
      title: "Market profile",
      href: "/settings#market",
    },
    {
      detail: currency,
      done: Boolean(data?.marketSettings.baseCurrency),
      title: "Currency policy",
      href: "/settings#market",
    },
    {
      detail:
        warehouseCount > 0
          ? `${warehouseCount} active ${warehouseCount === 1 ? "warehouse" : "warehouses"}`
          : "Create a warehouse",
      done: warehouseCount > 0,
      title: "First warehouse",
      href: "/settings#structure",
    },
    {
      detail:
        teamCount > 1 ? `${teamCount} active team members` : "Invite your team",
      done: teamCount > 1,
      title: "Owner invite",
      href: "/settings#access",
    },
    {
      detail:
        paymentRouteCount > 0
          ? `${paymentRouteCount} payment ${paymentRouteCount === 1 ? "route" : "routes"} enabled`
          : "Connect a payment method",
      done: paymentRouteCount > 0,
      title: "Payment route",
      href: "/settings#market",
    },
    {
      detail: data?.usage.finance.accountsReady
        ? "Connected to invoices, bills and payments"
        : "Add your accounts",
      done: Boolean(data?.usage.finance.accountsReady),
      title: "Accounts",
      href: "/settings#finance",
    },
    {
      detail: data?.usage.finance.currentPeriodOpen
        ? "This month is open"
        : "Choose your financial year",
      done: Boolean(data?.usage.finance.currentPeriodOpen),
      title: "Accounting periods",
      href: "/finance/accounting",
    },
  ];
  const completedChecklistItems = checklist.filter((item) => item.done).length;

  return {
    setupComplete:
      data !== null && completedChecklistItems === checklist.length,
    attention: pendingWork(data),
    activity: recentActivity(data),
    checklist,
    checklistMeta: `${completedChecklistItems} / ${checklist.length}`,
    locationLabel:
      warehouseCount === 1 ? "1 location" : `${warehouseCount} locations`,
    marketLabel: `${marketName} - ${currency}`,
    metrics: [
      {
        label: "Open orders",
        muted: false,
        note: `${data?.usage.operations.openPurchaseOrders ?? 0} purchase orders open`,
        value: formatCount(data?.usage.operations.openSalesOrders),
      },
      {
        label: "Inventory on hand",
        muted: false,
        note: `${data?.usage.inventory.productsWithStockBalances ?? 0} stocked products`,
        value: formatCount(inventoryOnHand),
      },
      {
        label: "Invoices pending",
        muted: true,
        note: formatMoney(data?.sales.invoiceOutstandingMinor, currency),
        value: formatCount(data?.sales.openInvoiceCount),
      },
      {
        label: "Payments received",
        muted: false,
        note: `${data?.sales.dispatchCount ?? 0} dispatches in period`,
        value: formatMoney(data?.sales.paymentReceivedMinor, currency),
      },
    ],
    roleLabel,
    subtitle:
      data === null
        ? "Your business, your team and the work ahead — all in one place."
        : completedChecklistItems === checklist.length
          ? "Follow the work happening across your business."
          : "Keep track of sales, stock, payments and tasks that need your attention.",
    teamLabel: teamCount === 1 ? "1 team member" : `${teamCount} team members`,
    tenantName,
    workflow: [
      {
        Icon: FileText,
        active: data !== null && data.availability.length > 0,
        count: formatCount(data?.availability.length),
        label: "Stock rows checked",
      },
      {
        Icon: ReceiptText,
        active: (data?.salesOrders.length ?? 0) > 0,
        count: formatCount(data?.salesOrders.length),
        label: "Sales orders created",
      },
      {
        Icon: Truck,
        active: (data?.sales.dispatchCount ?? 0) > 0,
        count: formatCount(data?.sales.dispatchCount),
        label: "Dispatches posted",
      },
      {
        Icon: CheckCircle2,
        active: (paymentsReceived ?? 0) > 0,
        count: formatCount(paymentsReceived),
        label: "Payments received",
      },
    ],
    workflowMeta:
      data === null
        ? "Waiting"
        : `${data.salesOrders.length} orders / ${data.invoices.length} invoices`,
  };
}

function recentActivity(data: DashboardData | null) {
  if (!data) {
    return [];
  }

  return [
    ...data.salesOrders.map((order) => ({
      Icon: ReceiptText,
      date: formatShortDate(order.createdAt),
      detail: `${order.customer.name} - ${formatMoney(order.grandTotalMinor, order.currencyCode)}`,
      href: `/orders/${order.id}`,
      kind: "Sales order",
      reference: order.reference,
      timestamp: order.createdAt,
      title: `Order ${order.reference}`,
    })),
    ...data.invoices.map((invoice) => ({
      Icon: FileText,
      date: formatShortDate(invoice.invoiceDate),
      detail: `${invoice.customer.name} - ${formatMoney(invoice.grandTotalMinor, invoice.currencyCode)}`,
      href: `/orders/${invoice.salesOrder.id}`,
      kind: "Invoice",
      reference: invoice.reference,
      timestamp: invoice.invoiceDate,
      title: `Invoice ${invoice.reference}`,
    })),
    ...data.salesPayments.map((payment) => ({
      Icon: CheckCircle2,
      date: formatShortDate(payment.paymentDate),
      detail: `${payment.customer.name} - ${formatMoney(payment.amountMinor, payment.currencyCode)}`,
      href: "/sales",
      kind: "Customer payment",
      reference: payment.reference,
      timestamp: payment.paymentDate,
      title: `Payment ${payment.reference}${payment.status === "VOIDED" ? " (reversed)" : ""}`,
    })),
    ...data.purchaseOrders.map((order) => ({
      Icon: Package,
      date: formatShortDate(order.createdAt),
      detail: `${order.supplier.name} - ${formatMoney(order.grandTotalMinor, order.currencyCode)}`,
      href: `/purchases/${order.id}`,
      kind: "Purchase order",
      reference: order.reference,
      timestamp: order.createdAt,
      title: `Purchase ${order.reference}`,
    })),
    ...data.supplierBills.map((bill) => ({
      Icon: FileText,
      date: formatShortDate(bill.billDate),
      detail: `${bill.supplier.name} - ${formatMoney(bill.grandTotalMinor, bill.currencyCode)}`,
      href: `/purchases/${bill.purchaseOrder.id}`,
      kind: "Supplier bill",
      reference: bill.reference,
      timestamp: bill.billDate,
      title: `Bill ${bill.reference}`,
    })),
    ...data.supplierPayments.map((payment) => ({
      Icon: Check,
      date: formatShortDate(payment.paymentDate),
      detail: `${payment.supplier.name} - ${formatMoney(payment.amountMinor, payment.currencyCode)}`,
      href: "/purchases",
      kind: "Supplier payment",
      reference: payment.reference,
      timestamp: payment.paymentDate,
      title: `Supplier payment ${payment.reference}${payment.status === "VOIDED" ? " (reversed)" : ""}`,
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    )
    .slice(0, 5);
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
    trailingZeroDisplay: "stripIfInteger",
    style: "currency",
  }).format((valueMinor ?? 0) / 100);
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

function pendingWork(data: DashboardData | null) {
  if (!data) return [];
  const permissions = data.me.permissions;
  const tasks: Array<{ href: string; title: string; detail: string }> = [];
  if (permissions.includes("sales.orders.approve")) {
    for (const order of data.salesOrders.filter(
      (order) => order.approvalStatus === "PENDING",
    )) {
      tasks.push({
        href: `/orders/${order.id}`,
        title: `Review sales order ${order.reference}`,
        detail: `Awaiting approval · ${order.customer.name}`,
      });
    }
  }
  if (permissions.includes("purchasing.orders.approve")) {
    for (const order of data.purchaseOrders.filter(
      (order) => order.approvalStatus === "PENDING",
    )) {
      tasks.push({
        href: `/purchases/${order.id}`,
        title: `Review purchase order ${order.reference}`,
        detail: `Awaiting approval · ${order.supplier.name}`,
      });
    }
  }
  return tasks.slice(0, 5);
}
