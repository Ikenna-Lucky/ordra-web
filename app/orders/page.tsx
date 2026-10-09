"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ClipboardCheck,
  FileText,
  PackageCheck,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { MetricSymbol } from "@/components/app/metric-symbol";
import { Panel } from "@/components/app/panel";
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

export default function OrdersPage() {
  const [data, setData] = useState<OrdersData | null>(null);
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

  const view = useMemo(() => buildOrdersView(data), [data]);

  return (
    <AppShell active="orders">
      {loadState === "error" ? (
        <Notice message="Sales order data could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to load order, invoice, and payment data." />
      ) : null}

      <section className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-6 shadow-[0_12px_35px_rgb(37_32_20_/_5%)] max-[760px]:grid-cols-1">
        <div>
          <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
            Orders control
          </p>
          <h1
            className={`${displayFont} mt-3 mb-0 max-w-[920px] text-[3rem] font-[390] leading-[1.05] tracking-0 max-[760px]:text-[2.25rem]`}
          >
            Sales promises, stock decisions, invoices, and cash in one view.
          </h1>
          <p className="mt-3 mb-0 max-w-[790px] text-[1.02rem] leading-[1.55] text-[var(--muted)]">
            Follow each order from draft to approval, reservation, dispatch,
            invoice, and payment without losing the money trail.
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white no-underline shadow-[0_14px_35px_rgb(0_87_67_/_16%)]"
          href="/orders/new"
        >
          <Plus size={16} aria-hidden="true" />
          New order
        </Link>
      </section>

      <section className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[680px]:grid-cols-1">
        {view.metrics.map(({ danger, Icon, label, note, value }) => (
          <article
            className={`rounded-[14px] border p-5 shadow-[0_12px_32px_rgb(37_32_20_/_5%)] ${
              danger
                ? "border-[rgb(185_108_0_/_16%)] bg-[#f4ead8]"
                : "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1]"
            } text-[var(--ink)]`}
            key={label}
          >
            <p className="m-0 text-sm font-semibold text-[var(--muted)]">
              {label}
            </p>
            <div className="mt-2 flex items-end justify-between gap-4">
              <strong className="text-[2rem] leading-none">{value}</strong>
              <MetricSymbol danger={danger} Icon={Icon} />
            </div>
            <p
              className={`mt-3 mb-0 text-sm font-semibold ${
                danger ? "text-[var(--amber)]" : "text-[#15934a]"
              }`}
            >
              {note}
            </p>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-[minmax(0,1fr)_minmax(340px,0.42fr)] gap-4 max-[1180px]:grid-cols-1">
        <Panel title="Order queue" meta={view.orderMeta}>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <button className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 text-sm font-bold text-[var(--muted)]">
              <Search size={16} aria-hidden="true" />
              Search order
            </button>
            <button className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 text-sm font-bold text-[var(--muted)]">
              <ShieldCheck size={16} aria-hidden="true" />
              Approval state
            </button>
          </div>

          {view.orders.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-y border-[rgb(16_20_15_/_10%)] text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
                    <th className="py-3 pr-4">Order</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Warehouse</th>
                    <th className="py-3 pr-4">Approval</th>
                    <th className="py-3 pr-4">Stock</th>
                    <th className="py-3 pr-4">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {view.orders.map((order) => (
                    <tr
                      className="border-b border-[rgb(16_20_15_/_8%)]"
                      key={order.id}
                    >
                      <td className="py-4 pr-4">
                        <Link
                          className="block font-bold text-[var(--ink)] underline-offset-2 hover:underline"
                          href={`/orders/${order.id}`}
                        >
                          {order.reference}
                        </Link>
                        <span className="text-[var(--muted)]">
                          {order.statusLabel}
                        </span>
                      </td>
                      <td className="py-4 pr-4 text-[var(--muted)]">
                        {order.customer}
                      </td>
                      <td className="py-4 pr-4 text-[var(--muted)]">
                        {order.warehouse}
                      </td>
                      <td className="py-4 pr-4">
                        <StatusPill state={order.approvalTone}>
                          {order.approvalStatus}
                        </StatusPill>
                      </td>
                      <td className="py-4 pr-4">
                        <StatusPill state={order.stockTone}>
                          {order.reservationStatus}
                        </StatusPill>
                      </td>
                      <td className="py-4 pr-4 font-bold">{order.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState message="No sales orders have been created yet." />
          )}
        </Panel>

        <div className="grid gap-4">
          <Panel title="Workflow pressure" meta={view.pressureMeta}>
            <div className="grid gap-3">
              {view.pressure.map(({ detail, Icon, tone, title }) => (
                <div
                  className="grid grid-cols-[42px_1fr_auto] items-center gap-3"
                  key={title}
                >
                  <span
                    className={`inline-flex size-10 items-center justify-center rounded-2xl ${
                      tone === "warning"
                        ? "bg-[rgb(185_108_0_/_10%)] text-[var(--amber)]"
                        : "bg-[rgb(0_123_95_/_8%)] text-[var(--green)]"
                    }`}
                  >
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <div>
                    <strong className="block text-sm">{title}</strong>
                    <span className="text-sm text-[var(--muted)]">
                      {detail}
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

          <Panel title="Cash follow-up" meta={view.cashMeta} tone="warm">
            {view.cashItems.length > 0 ? (
              <div className="grid gap-4">
                {view.cashItems.map(({ detail, id, meta, title }) => (
                  <div className="grid grid-cols-[12px_1fr] gap-3" key={id}>
                    <span className="mt-2 size-2.5 rounded-full bg-[var(--green)]" />
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <strong className="text-sm">{title}</strong>
                        <span className="text-xs font-black text-[var(--green)]">
                          {meta}
                        </span>
                      </div>
                      <p className="mt-1 mb-0 text-sm leading-[1.45] text-[var(--muted)]">
                        {detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState message="Open invoices and recent payments will appear here." />
            )}
          </Panel>
        </div>
      </section>

      <section className="grid grid-cols-4 gap-4 pb-4 max-[1180px]:grid-cols-2 max-[680px]:grid-cols-1">
        {view.workflow.map(({ active, Icon, label, subtext }) => (
          <article
            className={`rounded-[14px] border p-5 shadow-[0_12px_32px_rgb(37_32_20_/_5%)] ${
              active
                ? "border-[rgb(0_123_95_/_14%)] bg-[rgb(0_123_95_/_7%)]"
                : "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1]"
            }`}
            key={label}
          >
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-[rgb(0_123_95_/_8%)] text-[var(--green)]">
              <Icon size={22} aria-hidden="true" />
            </span>
            <h2 className="mt-4 mb-0 text-base font-semibold">{label}</h2>
            <p className="mt-1 mb-0 text-sm leading-[1.55] text-[var(--muted)]">
              {subtext}
            </p>
          </article>
        ))}
      </section>
    </AppShell>
  );
}

function Notice({ message }: { message: string }) {
  return (
    <section className="rounded-[14px] border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_8%)] p-4 text-sm font-semibold text-[var(--amber)]">
      {message}
    </section>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="grid min-h-[190px] place-items-center rounded-[12px] border border-dashed border-[rgb(16_20_15_/_16%)] bg-[#fffdf7] p-5 text-center text-sm text-[var(--muted)]">
      {message}
    </div>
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
    warning: "bg-[rgb(185_108_0_/_12%)] text-[var(--amber)]",
  }[state];

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-black ${classes}`}>
      {children}
    </span>
  );
}

function buildOrdersView(data: OrdersData | null) {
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

  return {
    cashItems: [
      ...invoices
        .filter((invoice) => invoice.outstandingMinor > 0)
        .slice(0, 2)
        .map((invoice) => ({
          detail: `${invoice.customer.name} - ${invoice.paymentStatus.toLowerCase()}`,
          id: `invoice-${invoice.id}`,
          meta: formatMoney(invoice.outstandingMinor, invoice.currencyCode),
          title: invoice.reference,
        })),
      ...payments.slice(0, 2).map((payment) => ({
        detail: `${payment.customer.name} - ${payment.method.toLowerCase()}`,
        id: `payment-${payment.id}`,
        meta: formatMoney(payment.amountMinor, payment.currencyCode),
        title: payment.reference,
      })),
    ].slice(0, 4),
    cashMeta:
      (aging?.totalOutstandingMinor ?? 0) > 0
        ? formatMoney(aging?.totalOutstandingMinor, currency)
        : "Clear",
    metrics: [
      {
        danger: false,
        Icon: ReceiptText,
        label: "Orders",
        note: `${summary?.pendingApprovalCount ?? 0} awaiting approval`,
        value: formatCount(summary?.orderCount),
      },
      {
        danger: (summary?.approvedAwaitingReservationCount ?? 0) > 0,
        Icon: PackageCheck,
        label: "Reservation queue",
        note: "Approved orders needing stock",
        value: formatCount(summary?.approvedAwaitingReservationCount),
      },
      {
        danger: false,
        Icon: FileText,
        label: "Payments received",
        note: `${summary?.openInvoiceCount ?? 0} open invoices`,
        value: formatMoney(summary?.paymentReceivedMinor, currency),
      },
      {
        danger: (summary?.overdueInvoiceCount ?? 0) > 0,
        Icon: AlertTriangle,
        label: "Outstanding",
        note: `${summary?.overdueInvoiceCount ?? 0} overdue invoices`,
        value: formatMoney(summary?.invoiceOutstandingMinor, currency),
      },
    ],
    orderMeta: data === null ? "Waiting for data" : `${orders.length} orders`,
    orders: orders.slice(0, 9).map((order) => ({
      approvalStatus: humanize(order.approvalStatus),
      approvalTone: toneForApproval(order.approvalStatus),
      customer: order.customer.name,
      id: order.id,
      reference: order.reference,
      reservationStatus: humanize(order.reservationStatus),
      statusLabel: humanize(order.status),
      stockTone: toneForReservation(order.reservationStatus),
      total: formatMoney(order.grandTotalMinor, order.currencyCode),
      warehouse: order.warehouse.name,
    })),
    pressure: [
      {
        detail: `${exceptions?.approvalQueue.length ?? 0} orders need approval`,
        Icon: ClipboardCheck,
        title: "Approval queue",
        tone:
          (exceptions?.approvalQueue.length ?? 0) > 0 ? "warning" : "normal",
      },
      {
        detail: `${exceptions?.reservationQueue.length ?? 0} orders need stock action`,
        Icon: PackageCheck,
        title: "Reservation queue",
        tone:
          (exceptions?.reservationQueue.length ?? 0) > 0
            ? "warning"
            : "normal",
      },
      {
        detail: `${exceptions?.shippedNotInvoiced.length ?? 0} dispatches need invoices`,
        Icon: ReceiptText,
        title: "Invoice gap",
        tone:
          (exceptions?.shippedNotInvoiced.length ?? 0) > 0
            ? "warning"
            : "normal",
      },
      {
        detail: `${exceptions?.returnsAwaitingCredit.length ?? 0} returns await credit`,
        Icon: AlertTriangle,
        title: "Return credit",
        tone:
          (exceptions?.returnsAwaitingCredit.length ?? 0) > 0
            ? "warning"
            : "normal",
      },
    ],
    pressureMeta: pressureCount > 0 ? "Needs owner" : "Clear",
    workflow: [
      {
        active: (summary?.pendingApprovalCount ?? 0) > 0,
        Icon: ClipboardCheck,
        label: "Approve",
        subtext: "Commercial exceptions and order checks before stock is promised.",
      },
      {
        active: (summary?.approvedAwaitingReservationCount ?? 0) > 0,
        Icon: PackageCheck,
        label: "Reserve",
        subtext: "Approved orders move into stock reservation and shortage handling.",
      },
      {
        active: (summary?.dispatchCount ?? 0) > 0,
        Icon: Truck,
        label: "Dispatch",
        subtext: "Warehouse release records what actually left the business.",
      },
      {
        active: (summary?.openInvoiceCount ?? 0) > 0,
        Icon: FileText,
        label: "Invoice",
        subtext: "Posted invoices and payments keep the money trail visible.",
      },
    ] satisfies Array<{
      active: boolean;
      Icon: LucideIcon;
      label: string;
      subtext: string;
    }>,
  };
}

function toneForApproval(status: string): "good" | "neutral" | "warning" {
  if (status === "APPROVED" || status === "NOT_REQUIRED") {
    return "good";
  }

  if (status === "PENDING" || status === "RETURNED") {
    return "warning";
  }

  return "neutral";
}

function toneForReservation(status: string): "good" | "neutral" | "warning" {
  if (status === "RESERVED" || status === "RELEASED") {
    return "good";
  }

  if (status === "SHORTAGE" || status === "PARTIALLY_RESERVED") {
    return "warning";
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
    maximumFractionDigits: 0,
    style: "currency",
  }).format((valueMinor ?? 0) / 100);
}

function formatCount(value: number | undefined) {
  return new Intl.NumberFormat("en").format(value ?? 0);
}
