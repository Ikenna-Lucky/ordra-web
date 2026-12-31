"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ClipboardCheck,
  CreditCard,
  FileText,
  PackageCheck,
  Plus,
  ReceiptText,
  Filter,
  Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  SalesControlSummary,
  SalesFulfilmentExceptions,
  SalesInvoice,
  SalesOrder,
  SalesPayment,
  SalesReceivablesAging,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type OrdersData = {
  aging: SalesReceivablesAging;
  exceptions: SalesFulfilmentExceptions;
  invoices: SalesInvoice[];
  orders: SalesOrder[];
  payments: SalesPayment[];
  summary: SalesControlSummary;
};

type RailFilter =
  | "all"
  | "approve"
  | "reserve"
  | "dispatch"
  | "invoice"
  | "payment";

export default function OrdersPage() {
  const [data, setData] = useState<OrdersData | null>(null);
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const [selectedFilter, setSelectedFilter] = useState<RailFilter>("all");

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
      ordraApi.salesOrders(session.accessToken),
      ordraApi.salesControlSummary(session.accessToken),
      ordraApi.salesFulfilmentExceptions(session.accessToken),
      ordraApi.salesReceivablesAging(session.accessToken),
      ordraApi.salesInvoices(session.accessToken),
      ordraApi.salesPayments(session.accessToken),
    ])
      .then(([orders, summary, exceptions, aging, invoices, payments]) => {
        if (!isMounted) {
          return;
        }

        setData({ aging, exceptions, invoices, orders, payments, summary });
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

  const view = useMemo(
    () => buildOrdersView(data, selectedFilter),
    [data, selectedFilter],
  );

  if (loadState === "loading") {
    return (
      <AppShell active="orders">
        <WorkspaceLoadingState label="Loading order control tower" />
      </AppShell>
    );
  }

  return (
    <AppShell active="orders">
      {loadState === "error" ? (
        <Notice message="We couldn’t load your sales orders. Please refresh the page to try again." />
      ) : null}

      <section className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-5 max-[860px]:grid-cols-1">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Sales
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[920px] text-[2.75rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.15rem]`}
            >
              Sales orders
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
              Track orders from approval through dispatch and payment.
            </p>
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white no-underline shadow-[0_14px_35px_rgb(0_87_67_/_16%)]"
            href="/orders/new"
          >
            <Plus size={16} aria-hidden="true" />
            New order
          </Link>
        </div>

        <div className="grid grid-cols-4 gap-3 max-[1080px]:grid-cols-2 max-[620px]:grid-cols-1">
          {view.metrics.map(({ danger, Icon, label, note, value }) => (
            <article
              className={`min-h-[118px] rounded-[12px] border p-4 ${
                danger
                  ? "border-[rgb(185_108_0_/_16%)] bg-[#f4ead8]"
                  : "border-[rgb(16_20_15_/_8%)] bg-[#fffdf7]"
              }`}
              key={label}
            >
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="m-0 text-sm font-semibold text-[var(--muted)]">
                    {label}
                  </p>
                  <strong className="mt-2 block min-w-0 max-w-full break-all text-[1.85rem] leading-tight tabular-nums">
                    {data ? value : "—"}
                  </strong>
                </div>
                <MetricSymbol danger={danger} Icon={Icon} />
              </div>
              <p
                className={`mt-3 mb-0 text-sm font-semibold ${
                  !data
                    ? "text-[var(--muted)]"
                    : danger
                      ? "text-[var(--amber-text)]"
                      : "text-[var(--green-dark)]"
                }`}
              >
                {data ? note : "Available when your workspace is connected"}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-[320px_minmax(0,1fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Order work queue
            </h2>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.queueMeta}
            </span>
          </div>

          <div className="grid gap-2">
            {view.queueTabs.map(
              ({ count, detail, filter, Icon, title, tone }) => {
                const isActive = filter === selectedFilter;

                return (
                  <button
                    aria-pressed={isActive}
                    className={`grid min-h-[74px] grid-cols-[42px_1fr_auto] items-center gap-3 rounded-[12px] border px-3 py-3 text-left transition ${
                      isActive
                        ? "border-[rgb(0_123_95_/_22%)] bg-[rgb(0_123_95_/_8%)]"
                        : "border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] hover:border-[rgb(0_123_95_/_20%)] hover:bg-[rgb(0_123_95_/_4%)]"
                    }`}
                    key={title}
                    onClick={() => setSelectedFilter(filter)}
                    type="button"
                  >
                    <span
                      className={`inline-flex size-10 items-center justify-center rounded-[13px] ${
                        tone === "warning"
                          ? "bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]"
                          : "bg-[rgb(0_123_95_/_8%)] text-[var(--green)]"
                      }`}
                    >
                      <Icon size={19} aria-hidden="true" />
                    </span>
                    <div>
                      <strong className="text-sm">{title}</strong>
                      <p className="mt-1 mb-0 text-sm leading-[1.45] text-[var(--muted)]">
                        {detail}
                      </p>
                    </div>
                    <span className="rounded-full bg-[rgb(16_20_15_/_6%)] px-3 py-1 text-sm font-black text-[var(--ink)]">
                      {count}
                    </span>
                  </button>
                );
              },
            )}
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 max-[720px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Order board
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                {view.orderMeta}
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2 max-[720px]:justify-start">
              <button
                className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-bold ${
                  selectedFilter === "all"
                    ? "border-[rgb(0_123_95_/_20%)] bg-[rgb(0_123_95_/_9%)] text-[var(--green-dark)]"
                    : "border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] text-[var(--muted)]"
                }`}
                onClick={() => setSelectedFilter("all")}
                type="button"
              >
                All work
              </button>
              <span className="inline-flex min-h-10 items-center gap-2 px-2 text-sm font-semibold text-[var(--muted)]">
                <Filter size={16} aria-hidden="true" />
                Showing: {view.filterLabel}
              </span>
            </div>
          </div>

          {view.orders.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 max-[880px]:grid-cols-1">
              {view.orders.map((order) => (
                <Link
                  className="rounded-[13px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4 text-[var(--ink)] no-underline transition hover:border-[rgb(0_123_95_/_24%)] hover:shadow-[0_10px_26px_rgb(37_32_20_/_6%)]"
                  href={`/orders/${order.id}`}
                  key={order.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <strong className="block">{order.reference}</strong>
                      <span className="text-sm text-[var(--muted)]">
                        {order.customer}
                      </span>
                    </div>
                    <StatusPill state={order.tone}>{order.stage}</StatusPill>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                    <MiniStat label="Warehouse" value={order.warehouse} />
                    <MiniStat label="Stock" value={order.reservationStatus} />
                    <MiniStat label="Total" value={order.total} />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <AppEmptyState
              title={data ? "No records yet" : "Not available yet"}
              message={
                data
                  ? "No sales orders yet. Create an order to start tracking a sale."
                  : "Your records will appear here when your workspace is connected."
              }
            />
          )}
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.58fr)_minmax(340px,0.42fr)] gap-4 pb-4 max-[1080px]:grid-cols-1">
        <ActionPanel
          empty={view.actionEmpty}
          items={view.exceptionItems}
          meta={view.exceptionMeta}
          title={view.actionTitle}
        />
        <ActionPanel
          empty={view.cashEmpty}
          items={view.cashItems}
          meta={view.cashMeta}
          title={view.cashTitle}
          warm
        />
      </section>
    </AppShell>
  );
}

function ActionPanel({
  empty,
  items,
  meta,
  title,
  warm = false,
}: {
  empty: string;
  items: Array<{
    detail: string;
    Icon: LucideIcon;
    id: string;
    meta: string;
    title: string;
    tone: "good" | "neutral" | "warning";
  }>;
  meta: string;
  title: string;
  warm?: boolean;
}) {
  return (
    <article
      className={`rounded-[14px] border p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)] ${
        warm
          ? "border-[rgb(81_61_30_/_12%)] bg-[#f4ead8]"
          : "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1]"
      }`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
          {title}
        </h2>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
          {meta}
        </span>
      </div>

      {items.length > 0 ? (
        <div className="grid gap-3">
          {items.map(
            ({ detail, Icon, id, meta: itemMeta, title: itemTitle, tone }) => (
              <div
                className="grid grid-cols-[42px_1fr_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-3"
                key={id}
              >
                <span
                  className={`inline-flex size-10 items-center justify-center rounded-[13px] ${
                    tone === "warning"
                      ? "bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]"
                      : "bg-[rgb(0_123_95_/_8%)] text-[var(--green)]"
                  }`}
                >
                  <Icon size={19} aria-hidden="true" />
                </span>
                <div>
                  <strong className="block text-sm">{itemTitle}</strong>
                  <span className="text-sm text-[var(--muted)]">{detail}</span>
                </div>
                <span className="text-xs font-black text-[var(--green)]">
                  {itemMeta}
                </span>
              </div>
            ),
          )}
        </div>
      ) : (
        <EmptyState message={empty} />
      )}
    </article>
  );
}

function Notice({ message }: { message: string }) {
  return <AppNotice message={message} tone="error" />;
}

function EmptyState({ message }: { message: string }) {
  return <AppEmptyState message={message} />;
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <span className="block text-[0.68rem] font-black uppercase tracking-[0.08em] text-[var(--muted)]">
        {label}
      </span>
      <strong className="mt-1 block truncate text-sm">{value}</strong>
    </span>
  );
}

function StatusPill({
  children,
  state,
}: {
  children: React.ReactNode;
  state: "good" | "neutral" | "warning";
}) {
  const classes = {
    good: "bg-[rgb(0_123_95_/_9%)] text-[var(--green)]",
    neutral: "bg-[rgb(216_255_82_/_26%)] text-[var(--green-dark)]",
    warning: "bg-[rgb(185_108_0_/_12%)] text-[var(--amber-text)]",
  }[state];

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-black ${classes}`}>
      {children}
    </span>
  );
}

function buildOrdersView(data: OrdersData | null, filter: RailFilter) {
  const orders = data?.orders ?? [];
  const invoices = data?.invoices ?? [];
  const payments = data?.payments ?? [];
  const summary = data?.summary;
  const exceptions = data?.exceptions;
  const aging = data?.aging;
  const currency =
    orders[0]?.currencyCode ??
    invoices[0]?.currencyCode ??
    payments[0]?.currencyCode ??
    "USD";
  const pressureCount =
    (exceptions?.approvalQueue.length ?? 0) +
    (exceptions?.reservationQueue.length ?? 0) +
    (exceptions?.shippedNotInvoiced.length ?? 0) +
    (exceptions?.returnsAwaitingCredit.length ?? 0);
  const openInvoiceOrderIds = new Set(
    invoices
      .filter((invoice) => invoice.outstandingMinor > 0)
      .map((invoice) => invoice.salesOrder.id),
  );
  const queueCounts = {
    all: orders.length,
    approve: orders.filter((order) =>
      orderMatchesFilter(order, "approve", openInvoiceOrderIds),
    ).length,
    dispatch: orders.filter((order) =>
      orderMatchesFilter(order, "dispatch", openInvoiceOrderIds),
    ).length,
    invoice: orders.filter((order) =>
      orderMatchesFilter(order, "invoice", openInvoiceOrderIds),
    ).length,
    payment: payments.length,
    reserve: orders.filter((order) =>
      orderMatchesFilter(order, "reserve", openInvoiceOrderIds),
    ).length,
  };
  const filteredOrders = orders.filter((order) =>
    orderMatchesFilter(order, filter, openInvoiceOrderIds),
  );
  const approvalItems =
    exceptions?.approvalQueue.slice(0, 3).map((order) => ({
      detail: `${order.customerName} - ${order.warehouseName}`,
      Icon: ClipboardCheck,
      id: `approval-${order.orderId}`,
      meta: formatMoney(order.grandTotalMinor, currency),
      title: order.reference,
      tone: "warning" as const,
    })) ?? [];
  const reservationItems =
    exceptions?.reservationQueue.slice(0, 3).map((order) => ({
      detail: `${order.customerName} - ${humanize(order.reservationStatus)}`,
      Icon: PackageCheck,
      id: `reservation-${order.orderId}`,
      meta: formatMoney(order.grandTotalMinor, currency),
      title: order.reference,
      tone: "warning" as const,
    })) ?? [];
  const dispatchItems =
    exceptions?.shippedNotInvoiced.slice(0, 3).map((dispatch) => ({
      detail: `${dispatch.orderReference} - ${dispatch.warehouseName}`,
      Icon: Truck,
      id: `dispatch-${dispatch.dispatchId}`,
      meta: "Invoice",
      title: dispatch.reference,
      tone: "neutral" as const,
    })) ?? [];
  const returnItems =
    exceptions?.returnsAwaitingCredit.slice(0, 2).map((returnItem) => ({
      detail: returnItem.customerName,
      Icon: AlertTriangle,
      id: `return-${returnItem.returnId}`,
      meta: "Credit",
      title: returnItem.reference,
      tone: "warning" as const,
    })) ?? [];
  const exceptionItems = itemsForFilter(filter, {
    approvalItems,
    dispatchItems,
    reservationItems,
    returnItems,
  });
  const cashItems = [
    ...invoices
      .filter((invoice) => invoice.outstandingMinor > 0)
      .slice(0, 3)
      .map((invoice) => ({
        detail: `${invoice.customer.name} - ${humanize(invoice.paymentStatus)}`,
        Icon: ReceiptText,
        id: `invoice-${invoice.id}`,
        meta: formatMoney(invoice.outstandingMinor, invoice.currencyCode),
        title: invoice.reference,
        tone:
          invoice.outstandingMinor > 0
            ? ("warning" as const)
            : ("good" as const),
      })),
    ...payments.slice(0, 3).map((payment) => ({
      detail: `${payment.customer.name} - ${humanize(payment.method)}`,
      Icon: CreditCard,
      id: `payment-${payment.id}`,
      meta: formatMoney(payment.amountMinor, payment.currencyCode),
      title: payment.reference,
      tone: "good" as const,
    })),
  ].slice(0, 6);
  const filteredCashItems =
    filter === "invoice" || filter === "payment" || filter === "all"
      ? cashItems
      : [];

  return {
    actionEmpty: emptyForFilter(filter),
    actionTitle:
      filter === "all" ? "Action queue" : `${filterLabel(filter)} queue`,
    cashEmpty:
      filter === "invoice" || filter === "payment"
        ? "Open invoices and customer payments for this step will appear here."
        : "Cash trail appears when All work, Invoice, or Payment is selected.",
    cashItems: filteredCashItems,
    cashMeta:
      filter !== "all" && filter !== "invoice" && filter !== "payment"
        ? "Hidden"
        : (aging?.totalOutstandingMinor ?? 0) > 0
          ? formatMoney(aging?.totalOutstandingMinor, currency)
          : "Clear",
    cashTitle:
      filter === "invoice" || filter === "payment"
        ? "Cash follow-up"
        : "Cash trail",
    exceptionItems,
    exceptionMeta:
      filter === "all"
        ? pressureCount > 0
          ? `${pressureCount} open`
          : "Clear"
        : exceptionItems.length > 0
          ? `${exceptionItems.length} open`
          : "Clear",
    filterLabel: filterLabel(filter),
    metrics: [
      {
        danger: false,
        Icon: FileText,
        label: "Orders opened",
        note: `${summary?.pendingApprovalCount ?? 0} awaiting approval`,
        value: formatCount(summary?.orderCount),
      },
      {
        danger: (summary?.approvedAwaitingReservationCount ?? 0) > 0,
        Icon: PackageCheck,
        label: "Awaiting stock",
        note: "Approved orders needing stock set aside",
        value: formatCount(summary?.approvedAwaitingReservationCount),
      },
      {
        danger: false,
        Icon: Truck,
        label: "Dispatches",
        note: `${summary?.openInvoiceCount ?? 0} open invoices`,
        value: formatCount(summary?.dispatchCount),
      },
      {
        danger: (summary?.overdueInvoiceCount ?? 0) > 0,
        Icon: CreditCard,
        label: "Outstanding",
        note: `${summary?.overdueInvoiceCount ?? 0} overdue invoices`,
        value: formatMoney(summary?.invoiceOutstandingMinor, currency),
      },
    ],
    orderMeta:
      data === null
        ? "Waiting for data"
        : filter === "all"
          ? `${orders.length} orders`
          : `${filteredOrders.length} ${filterLabel(filter).toLowerCase()} orders`,
    orders: filteredOrders.map((order) => ({
      customer: order.customer.name,
      id: order.id,
      reference: order.reference,
      reservationStatus: humanize(order.reservationStatus),
      stage: orderStage(order),
      tone: orderTone(order),
      total: formatMoney(order.grandTotalMinor, order.currencyCode),
      warehouse: order.warehouse.name,
    })),
    queueMeta: pressureCount > 0 ? "Needs attention" : "Clear",
    queueTabs: [
      {
        count: formatCount(queueCounts.all),
        detail: "All customer order work in the current workspace.",
        filter: "all" as const,
        Icon: FileText,
        title: "All work",
        tone: "good",
      },
      {
        count: formatCount(queueCounts.approve),
        detail: "Commercial checks before stock is promised.",
        filter: "approve" as const,
        Icon: ClipboardCheck,
        title: "Approval",
        tone: queueCounts.approve > 0 ? "warning" : "good",
      },
      {
        count: formatCount(queueCounts.reserve),
        detail: "Approved orders waiting for warehouse commitment.",
        filter: "reserve" as const,
        Icon: PackageCheck,
        title: "Stock",
        tone: queueCounts.reserve > 0 ? "warning" : "good",
      },
      {
        count: formatCount(queueCounts.dispatch),
        detail: "Orders released from warehouse in the period.",
        filter: "dispatch" as const,
        Icon: Truck,
        title: "Dispatch",
        tone: "good",
      },
      {
        count: formatCount(queueCounts.invoice),
        detail: "Customer invoices still open for collection.",
        filter: "invoice" as const,
        Icon: ReceiptText,
        title: "Invoice",
        tone: queueCounts.invoice > 0 ? "warning" : "good",
      },
      {
        count: formatCount(queueCounts.payment),
        detail: "Payments recorded against customer invoices.",
        filter: "payment" as const,
        Icon: CreditCard,
        title: "Payment",
        tone: (aging?.totalOutstandingMinor ?? 0) > 0 ? "warning" : "good",
      },
    ] satisfies Array<{
      count: string;
      detail: string;
      filter: RailFilter;
      Icon: LucideIcon;
      title: string;
      tone: "good" | "warning";
    }>,
  };
}

function orderMatchesFilter(
  order: SalesOrder,
  filter: RailFilter,
  openInvoiceOrderIds: Set<string>,
) {
  if (filter === "all") {
    return true;
  }

  if (filter === "approve") {
    return order.approvalStatus === "PENDING";
  }

  if (filter === "reserve") {
    return ["PENDING", "PARTIALLY_RESERVED", "SHORTAGE"].includes(
      order.reservationStatus,
    );
  }

  if (filter === "dispatch") {
    return order.status.includes("DISPATCH") || order.status.includes("SHIP");
  }

  if (filter === "invoice" || filter === "payment") {
    return openInvoiceOrderIds.has(order.id);
  }

  return true;
}

function itemsForFilter(
  filter: RailFilter,
  items: {
    approvalItems: ActionItem[];
    dispatchItems: ActionItem[];
    reservationItems: ActionItem[];
    returnItems: ActionItem[];
  },
) {
  if (filter === "approve") {
    return items.approvalItems;
  }

  if (filter === "reserve") {
    return items.reservationItems;
  }

  if (filter === "dispatch") {
    return items.dispatchItems;
  }

  if (filter === "invoice" || filter === "payment") {
    return [...items.dispatchItems, ...items.returnItems].slice(0, 7);
  }

  return [
    ...items.approvalItems,
    ...items.reservationItems,
    ...items.dispatchItems,
    ...items.returnItems,
  ].slice(0, 7);
}

type ActionItem = {
  detail: string;
  Icon: LucideIcon;
  id: string;
  meta: string;
  title: string;
  tone: "good" | "neutral" | "warning";
};

function filterLabel(filter: RailFilter) {
  return {
    all: "All work",
    approve: "Approval",
    reserve: "Stock",
    dispatch: "Dispatch",
    invoice: "Invoice",
    payment: "Payment",
  }[filter];
}

function emptyForFilter(filter: RailFilter) {
  return {
    all: "Order exceptions will appear here as the team creates and fulfils orders.",
    approve: "No orders are waiting for approval.",
    reserve: "No approved orders are waiting for stock to be set aside.",
    dispatch: "No dispatches are waiting for invoice follow-up.",
    invoice: "No invoice or credit follow-up is waiting here.",
    payment: "No payment follow-up is waiting here.",
  }[filter];
}

function orderStage(order: SalesOrder) {
  if (order.approvalStatus === "PENDING") {
    return "Approval";
  }

  if (
    order.reservationStatus === "PENDING" ||
    order.reservationStatus === "PARTIALLY_RESERVED" ||
    order.reservationStatus === "SHORTAGE"
  ) {
    return "Stock";
  }

  if (order.status.includes("DISPATCH") || order.status.includes("SHIPPED")) {
    return "Dispatch";
  }

  return humanize(order.status);
}

function orderTone(order: SalesOrder): "good" | "neutral" | "warning" {
  if (
    order.approvalStatus === "PENDING" ||
    order.reservationStatus === "SHORTAGE" ||
    order.reservationStatus === "PARTIALLY_RESERVED"
  ) {
    return "warning";
  }

  if (order.reservationStatus === "RESERVED" || order.status === "COMPLETED") {
    return "good";
  }

  return "neutral";
}

function humanize(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatMoney(valueMinor: number | undefined, currencyCode: string) {
  return new Intl.NumberFormat("en", {
    currency: currencyCode,
    trailingZeroDisplay: "stripIfInteger",
    style: "currency",
  }).format((valueMinor ?? 0) / 100);
}

function formatCount(value: number | undefined) {
  return new Intl.NumberFormat("en").format(value ?? 0);
}
