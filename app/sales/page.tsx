"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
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
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  CreditNote,
  SalesControlSummary,
  SalesFulfilmentExceptions,
  SalesInvoice,
  SalesOrder,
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
  orders: SalesOrder[];
  payments: SalesPayment[];
  returns: SalesReturn[];
  summary: SalesControlSummary;
};

export default function SalesPage() {
  const [data, setData] = useState<SalesData | null>(null);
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
      ordraApi.salesReturns(session.accessToken),
      ordraApi.salesCreditNotes(session.accessToken),
    ])
      .then(
        ([
          orders,
          summary,
          exceptions,
          aging,
          invoices,
          payments,
          returns,
          creditNotes,
        ]) => {
          if (!isMounted) {
            return;
          }

          setData({
            aging,
            creditNotes,
            exceptions,
            invoices,
            orders,
            payments,
            returns,
            summary,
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

  const view = useMemo(() => buildSalesView(data), [data]);

  return (
    <AppShell active="sales">
      {loadState === "error" ? (
        <Notice message="Sales data could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to load revenue, customers, invoices, payments, and returns." />
      ) : null}

      <section className="grid grid-cols-[minmax(0,0.68fr)_minmax(300px,0.32fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-5 max-[820px]:grid-cols-1">
            <div>
              <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
                Sales room
              </p>
              <h1
                className={`${displayFont} mt-3 mb-0 max-w-[880px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
              >
                Follow revenue from customer commitment to collected cash.
              </h1>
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
                <strong className="mt-2 block text-[1.85rem] leading-none">
                  {value}
                </strong>
                <p
                  className={`mt-2 mb-0 text-sm font-semibold ${
                    danger ? "text-[var(--amber)]" : "text-[#15934a]"
                  }`}
                >
                  {note}
                </p>
              </article>
            ))}
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[var(--green-dark)] p-5 text-white shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.18rem] font-[520]`}>
                Cash conversion
              </h2>
              <p className="mt-1 mb-0 text-sm text-[rgb(255_246_223_/_70%)]">
                Invoice value compared with received payments.
              </p>
            </div>
            <span className="whitespace-nowrap rounded-full bg-white/10 px-3 py-1 text-xs font-bold leading-none">
              {view.conversionRate}
            </span>
          </div>
          <div className="grid gap-4">
            {view.cashBars.map((bar) => (
              <div className="grid gap-2" key={bar.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[rgb(255_246_223_/_72%)]">{bar.label}</span>
                  <strong className="min-w-0 max-w-[150px] truncate text-right tabular-nums">
                    {bar.value}
                  </strong>
                </div>
                <span className="h-2 rounded-full bg-white/12">
                  <span
                    className="block h-2 rounded-full bg-[#8ee79d]"
                    style={{ width: `${bar.weight}%` }}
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
              Customer concentration
            </h2>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              Top open value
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
            <EmptyState message="Customer exposure appears after posted invoices have balances." />
          )}
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Invoice desk
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Posted documents, open balances, and what needs payment follow-up.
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
                    <span className="text-[var(--muted)]">{invoice.detail}</span>
                  </div>
                  <strong>{invoice.outstanding}</strong>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState message="Invoices will appear here once dispatches are billed." />
          )}
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.52fr)_minmax(0,0.48fr)] gap-4 max-[1120px]:grid-cols-1">
        <WorkPanel
          empty="No fulfilment exceptions need sales attention."
          rows={view.work}
          title="Sales work to unblock"
        />
        <WorkPanel
          empty="Returns and credit notes will appear after customer returns are recorded."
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
        weight: Math.max(6, Math.round((invoiced / maxCash) * 100)),
      },
      {
        label: "Collected",
        value: formatCompactMoney(paid, currency),
        weight: Math.max(6, Math.round((paid / maxCash) * 100)),
      },
      {
        label: "Still open",
        value: formatCompactMoney(outstanding, currency),
        weight: Math.max(6, Math.round((outstanding / maxCash) * 100)),
      },
    ],
    conversionRate: `${conversion}% collected`,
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
        label: "Collected",
        note: `${data?.payments.length ?? 0} payments`,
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
        meta: `${item.partner.name} - ${formatDate(item.createdAt)}`,
        reference: item.reference,
        state: humanize(item.status),
      })),
      ...(data?.creditNotes ?? []).slice(0, 4).map((item) => ({
        amount: formatMoney(item.grandTotalMinor, item.currencyCode),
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
        href: "/sales",
        meta: item.customerName,
        reference: item.reference,
        state: "Credit",
      })),
    ].slice(0, 7),
  };
}

function WorkPanel({
  empty,
  rows,
  title,
}: {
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
        <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
          {rows.length} items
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
        <EmptyState message={empty} />
      )}
    </article>
  );
}

function Notice({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-[12px] border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_9%)] px-4 py-3 text-sm font-semibold text-[var(--amber)]">
      <AlertTriangle size={16} aria-hidden="true" />
      {message}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="grid min-h-[126px] place-items-center rounded-[12px] border border-dashed border-[rgb(16_20_15_/_14%)] bg-[#fffdf7] px-5 text-center text-sm font-semibold text-[var(--muted)]">
      {message}
    </div>
  );
}

function customerExposure(
  invoices: SalesReceivablesAging["invoices"],
  currency: string,
) {
  const totals = new Map<string, { count: number; total: number }>();

  invoices.forEach((invoice) => {
    const current = totals.get(invoice.customerName) ?? { count: 0, total: 0 };
    totals.set(invoice.customerName, {
      count: current.count + 1,
      total: current.total + invoice.outstandingMinor,
    });
  });

  const rows = Array.from(totals.entries())
    .map(([name, value]) => ({ name, ...value }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);
  const max = Math.max(...rows.map((row) => row.total), 1);

  return rows.map((row) => ({
    amount: formatMoney(row.total, currency),
    count: row.count,
    name: row.name,
    weight: Math.max(6, Math.round((row.total / max) * 100)),
  }));
}

function resolveCurrency(data: SalesData | null) {
  return (
    data?.invoices[0]?.currencyCode ??
    data?.payments[0]?.currencyCode ??
    data?.orders[0]?.currencyCode ??
    "USD"
  );
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat(localeForCurrency(currency), {
    currency,
    maximumFractionDigits: 0,
    style: "currency",
  }).format(amountMinor / 100);
}

function formatCompactMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat(localeForCurrency(currency), {
    currency,
    maximumFractionDigits: 1,
    notation: "compact",
    style: "currency",
  }).format(amountMinor / 100);
}

function localeForCurrency(currency: string) {
  return currency === "NGN" ? "en-NG" : "en";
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
