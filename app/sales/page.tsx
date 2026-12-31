"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  CircleDollarSign,
  ClipboardCheck,
  FileText,
  ReceiptText,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import { MetricSymbol } from "@/components/app/metric-symbol";
import { barWidth } from "@/lib/bar-width";
import {
  CreditNote,
  SalesControlSummary,
  SalesFulfilmentExceptions,
  SalesInvoice,
  SalesPayment,
  SalesReceivablesAging,
  SalesReturn,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type SalesData = {
  aging: SalesReceivablesAging;
  creditNotes: CreditNote[];
  exceptions: SalesFulfilmentExceptions;
  invoices: SalesInvoice[];
  payments: SalesPayment[];
  returns: SalesReturn[];
  summary: SalesControlSummary;
};

export default function SalesPage() {
  const [data, setData] = useState<SalesData | null>(null);
  const [loadState, setLoadState] = useState<
    "error" | "loading" | "ready" | "signed-out"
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

    loadSalesData(session.accessToken)
      .then((nextData) => {
        if (!isMounted) {
          return;
        }

        setData(nextData);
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

  const view = useMemo(() => buildSalesView(data), [data]);

  if (loadState === "loading") {
    return (
      <AppShell active="sales">
        <WorkspaceLoadingState label="Loading your sales" />
      </AppShell>
    );
  }

  return (
    <AppShell active="sales">
      {loadState === "error" ? (
        <Notice message="We couldn’t load your sales. Please refresh the page to try again." />
      ) : null}

      <section className="grid grid-cols-[minmax(0,0.68fr)_minmax(300px,0.32fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-5 max-[820px]:grid-cols-1">
            <div>
              <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
                Sales
              </p>
              <h1
                className={`${displayFont} mt-3 mb-0 max-w-[880px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
              >
                Sales overview
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                Follow your orders, invoices and customer payments in one place.
              </p>
            </div>
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white no-underline shadow-[0_14px_35px_rgb(0_87_67_/_16%)]"
              href="/orders/new"
            >
              <FileText size={16} aria-hidden="true" />
              New sales order
            </Link>
          </div>

          <div className="grid grid-cols-4 gap-3 max-[1080px]:grid-cols-2 max-[620px]:grid-cols-1">
            {view.metrics.map(({ danger, Icon, label, note, value }) => (
              <article
                className={`min-h-[112px] rounded-[12px] border px-4 py-3 ${
                  danger
                    ? "border-[rgb(185_108_0_/_16%)] bg-[#f4ead8]"
                    : "border-[rgb(16_20_15_/_8%)] bg-[#fffdf7]"
                }`}
                key={label}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="m-0 text-sm font-semibold text-[var(--muted)]">
                    {label}
                  </p>
                  <MetricSymbol danger={danger} Icon={Icon} />
                </div>
                <strong className="mt-2 block min-w-0 max-w-full break-all text-[1.85rem] leading-tight tabular-nums">
                  {data ? value : "—"}
                </strong>
                <p
                  className={`mt-2 mb-0 text-sm font-semibold ${
                    !data
                      ? "text-[var(--muted)]"
                      : danger
                        ? "text-[var(--amber-text)]"
                        : "text-[var(--green-dark)]"
                  }`}
                >
                  {data ? note : "Available once your sales are loaded"}
                </p>
              </article>
            ))}
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[var(--green-dark)] p-5 text-white shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.18rem] font-[520]`}>
                Invoice payments
              </h2>
              <p className="mt-1 mb-0 text-sm text-[rgb(255_246_223_/_70%)]">
                Invoice value compared with received payments.
              </p>
            </div>
            <span className="whitespace-nowrap rounded-full bg-white/10 px-3 py-1 text-xs font-bold leading-none">
              {data ? view.conversionRate : "—"}
            </span>
          </div>
          <div className="grid gap-4">
            {view.cashBars.map((bar) => (
              <div className="grid gap-2" key={bar.label}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-[rgb(255_246_223_/_72%)]">
                    {bar.label}
                  </span>
                  <strong className="min-w-0 max-w-full break-all text-right tabular-nums">
                    {data ? bar.value : "—"}
                  </strong>
                </div>
                <span className="h-2 rounded-full bg-white/12">
                  <span
                    className="block h-2 rounded-full bg-[#8ee79d]"
                    style={{ width: `${data ? bar.weight : 0}%` }}
                  />
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="grid grid-cols-[minmax(300px,0.34fr)_minmax(0,0.66fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Outstanding by customer
            </h2>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              Largest balances
            </span>
          </div>

          {view.customers.length > 0 ? (
            <div className="grid gap-3">
              {view.customers.map((customer) => (
                <div
                  className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4"
                  key={customer.name}
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <strong className="block text-sm">{customer.name}</strong>
                      <span className="text-sm text-[var(--muted)]">
                        {customer.count} open invoices
                      </span>
                    </div>
                    <strong className="text-sm">{customer.amount}</strong>
                  </div>
                  <span className="block h-2 rounded-full bg-[rgb(16_20_15_/_7%)]">
                    <span
                      className="block h-2 rounded-full bg-[var(--green)]"
                      style={{ width: `${customer.weight}%` }}
                    />
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              message={
                data
                  ? "No unpaid customer invoices right now. Balances will appear here when an invoice has an amount due."
                  : "Customer balances will appear here when your sales are available."
              }
            />
          )}
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Customer invoices
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Track issued invoices, unpaid balances and payment follow-up.
              </p>
            </div>
            <Link
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 text-sm font-bold text-[var(--muted)] no-underline"
              href="/orders"
            >
              Open orders
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {view.invoices.length > 0 ? (
            <div className="grid gap-2">
              {view.invoices.map((invoice) => (
                <Link
                  className="grid grid-cols-[minmax(140px,0.72fr)_minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm text-[var(--ink)] no-underline transition hover:border-[rgb(0_123_95_/_30%)] hover:bg-[rgb(0_123_95_/_5%)] max-[760px]:grid-cols-1"
                  href={`/orders/${invoice.orderId}`}
                  key={invoice.id}
                >
                  <div>
                    <strong className="block">{invoice.reference}</strong>
                    <span className="text-[var(--muted)]">
                      {invoice.status}
                    </span>
                  </div>
                  <div>
                    <strong className="block font-semibold">
                      {invoice.customer}
                    </strong>
                    <span className="text-[var(--muted)]">
                      {invoice.detail}
                    </span>
                  </div>
                  <strong>{invoice.outstanding}</strong>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              message={
                data
                  ? "No invoices yet. Invoices appear here after you bill a customer’s dispatch."
                  : "Your invoices will appear here when your sales are available."
              }
            />
          )}
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.52fr)_minmax(0,0.48fr)] gap-4 max-[1120px]:grid-cols-1">
        <WorkPanel
          available={data !== null}
          empty={
            data
              ? "You’re all caught up. No sales tasks need your attention."
              : "Your sales tasks aren’t available yet."
          }
          rows={view.work}
          title="Needs your attention"
        />
        <WorkPanel
          available={data !== null}
          empty={
            data
              ? "No returns or credit notes yet. They’ll appear here when a customer return is recorded."
              : "Returns and credits will appear when your sales are available."
          }
          rows={view.returnRows}
          title="Returns and credits"
        />
      </section>
    </AppShell>
  );
}

function buildSalesView(data: SalesData | null) {
  const currency = resolveCurrency(data);
  const invoiced = data?.summary.invoicedMinor ?? 0;
  const paid = data?.summary.paymentReceivedMinor ?? 0;
  const outstanding = data?.summary.invoiceOutstandingMinor ?? 0;
  const conversion = invoiced > 0 ? Math.round((paid / invoiced) * 100) : 0;
  const maxCash = Math.max(invoiced, paid, outstanding, 1);

  return {
    cashBars: [
      {
        label: "Invoiced",
        value: formatCompactMoney(invoiced, currency),
        weight: barWidth(invoiced, maxCash),
      },
      {
        label: "Payments received",
        value: formatCompactMoney(paid, currency),
        weight: barWidth(paid, maxCash),
      },
      {
        label: "Still open",
        value: formatCompactMoney(outstanding, currency),
        weight: barWidth(outstanding, maxCash),
      },
    ],
    conversionRate: `${conversion}% paid`,
    customers: customerExposure(data?.aging.invoices ?? [], currency),
    invoices: (data?.invoices ?? []).slice(0, 7).map((invoice) => ({
      customer: invoice.customer.name,
      detail: `Due ${formatDate(invoice.dueDate)} - ${humanize(invoice.paymentStatus)}`,
      id: invoice.id,
      orderId: invoice.salesOrder.id,
      outstanding: formatMoney(invoice.outstandingMinor, invoice.currencyCode),
      reference: invoice.reference,
      status: humanize(invoice.status),
    })),
    metrics: [
      {
        Icon: TrendingUp,
        danger: false,
        label: "Net sales",
        note: `${data?.summary.orderCount ?? 0} orders this period`,
        value: formatCompactMoney(data?.summary.netSalesMinor ?? 0, currency),
      },
      {
        Icon: ReceiptText,
        danger: false,
        label: "Payments received",
        note: `${data?.payments.filter((payment) => payment.status !== "VOIDED").length ?? 0} payments`,
        value: formatCompactMoney(paid, currency),
      },
      {
        Icon: CircleDollarSign,
        danger: outstanding > 0,
        label: "Outstanding",
        note: `${data?.summary.overdueInvoiceCount ?? 0} overdue`,
        value: formatCompactMoney(outstanding, currency),
      },
      {
        Icon: RotateCcw,
        danger: (data?.returns.length ?? 0) > 0,
        label: "Returns",
        note: `${data?.creditNotes.length ?? 0} credit notes`,
        value: String(data?.returns.length ?? 0),
      },
    ] satisfies Array<{
      danger: boolean;
      Icon: LucideIcon;
      label: string;
      note: string;
      value: string;
    }>,
    returnRows: [
      ...(data?.returns ?? []).slice(0, 4).map((item) => ({
        amount: `${item.lines.length} lines`,
        href: "/returns",
        meta: `${item.partner.name} - ${formatDate(item.createdAt)}`,
        reference: item.reference,
        state: humanize(item.status),
      })),
      ...(data?.creditNotes ?? []).slice(0, 4).map((item) => ({
        amount: formatMoney(item.grandTotalMinor, item.currencyCode),
        href: "/returns",
        meta: `${item.customer.name} - ${formatDate(item.creditNoteDate)}`,
        reference: item.reference,
        state: humanize(item.status),
      })),
    ].slice(0, 6),
    work: [
      ...(data?.exceptions.approvalQueue ?? []).map((item) => ({
        amount: formatMoney(item.grandTotalMinor, currency),
        href: `/orders/${item.orderId}`,
        meta: `${item.customerName} - ${item.warehouseName}`,
        reference: item.reference,
        state: "Approval",
      })),
      ...(data?.exceptions.reservationQueue ?? []).map((item) => ({
        amount: formatMoney(item.grandTotalMinor, currency),
        href: `/orders/${item.orderId}`,
        meta: `${item.customerName} - ${item.warehouseName}`,
        reference: item.reference,
        state: "Reserve",
      })),
      ...(data?.exceptions.shippedNotInvoiced ?? []).map((item) => ({
        amount: formatDate(item.postedAt),
        href: "/orders",
        meta: `${item.customerName} - ${item.warehouseName}`,
        reference: item.reference,
        state: "Invoice",
      })),
      ...(data?.exceptions.returnsAwaitingCredit ?? []).map((item) => ({
        amount: formatDate(item.createdAt),
        href: "/returns",
        meta: item.customerName,
        reference: item.reference,
        state: "Credit",
      })),
    ].slice(0, 7),
  };
}

function WorkPanel({
  available,
  empty,
  rows,
  title,
}: {
  available: boolean;
  empty: string;
  rows: Array<{
    amount: string;
    href?: string;
    meta: string;
    reference: string;
    state: string;
  }>;
  title: string;
}) {
  return (
    <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
          {title}
        </h2>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
          {available ? `${rows.length} items` : "—"}
        </span>
      </div>
      {rows.length > 0 ? (
        <div className="grid gap-2">
          {rows.map((row) => {
            const content = (
              <>
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]">
                  <ClipboardCheck size={16} aria-hidden="true" />
                </span>
                <div>
                  <strong className="block">{row.reference}</strong>
                  <span className="text-[var(--muted)]">{row.meta}</span>
                </div>
                <div className="text-right max-[640px]:text-left">
                  <strong className="block">{row.amount}</strong>
                  <span className="text-[var(--muted)]">{row.state}</span>
                </div>
              </>
            );

            return row.href ? (
              <Link
                className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm text-[var(--ink)] no-underline transition hover:border-[rgb(0_123_95_/_30%)] hover:bg-[rgb(0_123_95_/_5%)] max-[640px]:grid-cols-1"
                href={row.href}
                key={`${row.reference}-${row.state}`}
              >
                {content}
              </Link>
            ) : (
              <div
                className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[640px]:grid-cols-1"
                key={`${row.reference}-${row.state}`}
              >
                {content}
              </div>
            );
          })}
        </div>
      ) : (
        <AppEmptyState
          title={available ? "No records yet" : "Not available yet"}
          message={empty}
        />
      )}
    </article>
  );
}

async function loadSalesData(accessToken: string): Promise<SalesData> {
  const [summary, exceptions, aging, invoices, payments, returns, creditNotes] =
    await Promise.all([
      ordraApi.salesControlSummary(accessToken),
      ordraApi.salesFulfilmentExceptions(accessToken),
      ordraApi.salesReceivablesAging(accessToken),
      ordraApi.salesInvoices(accessToken),
      ordraApi.salesPayments(accessToken),
      ordraApi.salesReturns(accessToken),
      ordraApi.salesCreditNotes(accessToken),
    ]);

  return {
    aging,
    creditNotes,
    exceptions,
    invoices,
    payments,
    returns,
    summary,
  };
}

function Notice({ message }: { message: string }) {
  return <AppNotice message={message} tone="error" />;
}

function EmptyState({ message }: { message: string }) {
  return <AppEmptyState message={message} />;
}

function customerExposure(
  invoices: SalesReceivablesAging["invoices"],
  currency: string,
) {
  const groups = new Map<string, { amount: number; count: number }>();

  invoices.forEach((invoice) => {
    const group = groups.get(invoice.customerName) ?? { amount: 0, count: 0 };
    groups.set(invoice.customerName, {
      amount: group.amount + invoice.outstandingMinor,
      count: group.count + 1,
    });
  });

  const rows = Array.from(groups.entries())
    .map(([name, value]) => ({ name, ...value }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);
  const max = Math.max(...rows.map((row) => row.amount), 1);

  return rows.map((row) => ({
    amount: formatMoney(row.amount, currency),
    count: row.count,
    name: row.name,
    weight: barWidth(row.amount, max),
  }));
}

function resolveCurrency(data: SalesData | null) {
  return (
    data?.invoices[0]?.currencyCode ??
    data?.payments[0]?.currencyCode ??
    data?.creditNotes[0]?.currencyCode ??
    "USD"
  );
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en", {
    currency,
    trailingZeroDisplay: "stripIfInteger",
    style: "currency",
  }).format(amountMinor / 100);
}

function formatCompactMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en", {
    currency,
    maximumFractionDigits: 1,
    notation: "compact",
    style: "currency",
  }).format(amountMinor / 100);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

function humanize(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
