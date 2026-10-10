"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChartColumn,
  FileCheck2,
  PackageSearch,
  ReceiptText,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  InventoryAvailabilityRow,
  InventoryReservation,
  PayablesAging,
  PurchasingControlSummary,
  PurchasingExceptions,
  SalesControlSummary,
  SalesFulfilmentExceptions,
  SalesReceivablesAging,
  TrialBalance,
  UsageSummary,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type ReportsData = {
  availability: InventoryAvailabilityRow[];
  payables: PayablesAging;
  purchasingExceptions: PurchasingExceptions;
  purchasingSummary: PurchasingControlSummary;
  receivables: SalesReceivablesAging;
  reservations: InventoryReservation[];
  salesExceptions: SalesFulfilmentExceptions;
  salesSummary: SalesControlSummary;
  trialBalance: TrialBalance;
  usage: UsageSummary;
};

export default function ReportsPage() {
  const [data, setData] = useState<ReportsData | null>(null);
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
      ordraApi.salesControlSummary(session.accessToken),
      ordraApi.salesFulfilmentExceptions(session.accessToken),
      ordraApi.salesReceivablesAging(session.accessToken),
      ordraApi.purchasingControlSummary(session.accessToken),
      ordraApi.purchasingExceptions(session.accessToken),
      ordraApi.payablesAging(session.accessToken),
      ordraApi.trialBalance(session.accessToken),
      ordraApi.inventoryAvailability(session.accessToken),
      ordraApi.inventoryReservations(session.accessToken),
      ordraApi.usageSummary(session.accessToken),
    ])
      .then(
        ([
          salesSummary,
          salesExceptions,
          receivables,
          purchasingSummary,
          purchasingExceptions,
          payables,
          trialBalance,
          availability,
          reservations,
          usage,
        ]) => {
          if (!isMounted) {
            return;
          }

          setData({
            availability,
            payables,
            purchasingExceptions,
            purchasingSummary,
            receivables,
            reservations,
            salesExceptions,
            salesSummary,
            trialBalance,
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

  const view = useMemo(() => buildReportsView(data), [data]);

  return (
    <AppShell active="reports">
      {loadState === "error" ? (
        <Notice message="Report data could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to load report summaries, ledger balances, exceptions, and workload readiness." />
      ) : null}

      <section className="grid grid-cols-[minmax(0,0.66fr)_minmax(320px,0.34fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Reports desk
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[900px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
            >
              Read the business from ledger, cash, stock, and exception signals.
            </h1>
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
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.18rem] font-[520]`}>
                Report readiness
              </h2>
              <p className="mt-1 mb-0 text-sm text-[rgb(255_246_223_/_70%)]">
                Whether the numbers are safe enough to discuss.
              </p>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">
              {view.readinessScore}
            </span>
          </div>
          <div className="grid gap-3">
            {view.readiness.map((item) => (
              <div
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-white/10 bg-white/[0.06] p-3 text-sm"
                key={item.label}
              >
                <div>
                  <strong className="block">{item.label}</strong>
                  <span className="text-[rgb(255_246_223_/_70%)]">
                    {item.detail}
                  </span>
                </div>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">
                  {item.state}
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.55fr)_minmax(0,0.45fr)] gap-4 max-[1120px]:grid-cols-1">
        <ReportPanel
          description="Revenue, collections, open receivables, and sales work that blocks a clean report."
          href="/sales"
          rows={view.salesRows}
          title="Sales report"
        />
        <ReportPanel
          description="Supplier bills, payments made, open payables, and procurement work that still needs action."
          href="/purchases"
          rows={view.purchasingRows}
          title="Purchasing report"
        />
      </section>

      <section className="grid grid-cols-[minmax(0,0.48fr)_minmax(0,0.52fr)] gap-4 max-[1120px]:grid-cols-1">
        <ReportPanel
          description="Posted ledger balance and finance-period facts that decide whether numbers are trustworthy."
          href="/finance"
          rows={view.financeRows}
          title="Finance report"
        />
        <ReportPanel
          description="Warehouse coverage, reservations, and SKUs that can distort fulfilment decisions."
          href="/inventory"
          rows={view.inventoryRows}
          title="Inventory report"
        />
      </section>

      <section className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
            Exception queue
          </h2>
          <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
            {view.exceptions.length} items
          </span>
        </div>

        {view.exceptions.length > 0 ? (
          <div className="grid gap-2">
            {view.exceptions.map((item) => (
              <Link
                className="grid grid-cols-[minmax(140px,0.65fr)_minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm text-[var(--ink)] no-underline transition hover:border-[rgb(0_123_95_/_30%)] hover:bg-[rgb(0_123_95_/_5%)] max-[760px]:grid-cols-1"
                href={item.href}
                key={`${item.group}-${item.reference}-${item.state}`}
              >
                <div>
                  <strong className="block">{item.reference}</strong>
                  <span className="text-[var(--muted)]">{item.group}</span>
                </div>
                <span className="text-[var(--muted)]">{item.detail}</span>
                <StatusPill state={item.state} />
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState message="No report exceptions are currently visible from sales, purchasing, or inventory." />
        )}
      </section>
    </AppShell>
  );
}

function buildReportsView(data: ReportsData | null) {
  const currency = resolveCurrency(data);
  const salesExceptionCount =
    (data?.salesExceptions.approvalQueue.length ?? 0) +
    (data?.salesExceptions.reservationQueue.length ?? 0) +
    (data?.salesExceptions.shippedNotInvoiced.length ?? 0) +
    (data?.salesExceptions.returnsAwaitingCredit.length ?? 0);
  const purchasingExceptionCount =
    (data?.purchasingExceptions.approvalQueue.length ?? 0) +
    (data?.purchasingExceptions.receivingQueue.length ?? 0) +
    (data?.purchasingExceptions.receivedNotBilled.length ?? 0) +
    (data?.purchasingExceptions.overduePayables.length ?? 0);
  const lowStockCount = (data?.availability ?? []).filter((row) => {
    const reorder = Number(row.product.reorderLevel ?? 0);
    return reorder > 0 && Number(row.availableQty) <= reorder;
  }).length;
  const totalExceptions = salesExceptionCount + purchasingExceptionCount + lowStockCount;
  const readinessScore =
    totalExceptions === 0 && data?.trialBalance.isBalanced ? "Clean" : "Review";

  return {
    exceptions: [
      ...(data?.salesExceptions.shippedNotInvoiced ?? []).map((item) => ({
        detail: `${item.customerName} - ${item.warehouseName}`,
        group: "Sales",
        href: "/orders",
        reference: item.reference,
        state: "Needs invoice",
      })),
      ...(data?.salesExceptions.returnsAwaitingCredit ?? []).map((item) => ({
        detail: item.customerName,
        group: "Sales",
        href: "/sales",
        reference: item.reference,
        state: "Needs credit",
      })),
      ...(data?.purchasingExceptions.receivedNotBilled ?? []).map((item) => ({
        detail: `${item.supplierName} - ${item.warehouseName}`,
        group: "Purchasing",
        href: "/purchases",
        reference: item.reference,
        state: "Needs bill",
      })),
      ...(data?.purchasingExceptions.overduePayables ?? []).map((item) => ({
        detail: `${item.supplierName} - ${item.daysOverdue} days overdue`,
        group: "Purchasing",
        href: "/purchases",
        reference: item.reference,
        state: "Needs payment",
      })),
    ].slice(0, 8),
    financeRows: [
      {
        label: "Trial balance",
        value: data?.trialBalance.isBalanced ? "Balanced" : "Not balanced",
      },
      {
        label: "Total debits",
        value: formatMoney(data?.trialBalance.totalDebitMinor ?? 0, currency),
      },
      {
        label: "Total credits",
        value: formatMoney(data?.trialBalance.totalCreditMinor ?? 0, currency),
      },
      {
        label: "Posted journals",
        value: String(data?.usage.finance.postedJournals ?? 0),
      },
    ],
    inventoryRows: [
      {
        label: "Stock balance rows",
        value: String(data?.usage.inventory.stockBalanceRows ?? 0),
      },
      {
        label: "Products with balances",
        value: String(data?.usage.inventory.productsWithStockBalances ?? 0),
      },
      {
        label: "Active reservations",
        value: String((data?.reservations ?? []).filter((row) => row.status !== "RELEASED").length),
      },
      {
        label: "Low stock signals",
        value: String(lowStockCount),
      },
    ],
    metrics: [
      {
        Icon: ChartColumn,
        danger: false,
        label: "Net sales",
        note: `${data?.salesSummary.openInvoiceCount ?? 0} open invoices`,
        value: formatCompactMoney(data?.salesSummary.netSalesMinor ?? 0, currency),
      },
      {
        Icon: ReceiptText,
        danger: (data?.receivables.totalOutstandingMinor ?? 0) > 0,
        label: "Receivables",
        note: `${data?.salesSummary.overdueInvoiceCount ?? 0} overdue`,
        value: formatCompactMoney(data?.receivables.totalOutstandingMinor ?? 0, currency),
      },
      {
        Icon: FileCheck2,
        danger: (data?.payables.totalOutstandingMinor ?? 0) > 0,
        label: "Payables",
        note: `${data?.purchasingSummary.overdueBillCount ?? 0} overdue`,
        value: formatCompactMoney(data?.payables.totalOutstandingMinor ?? 0, currency),
      },
      {
        Icon: PackageSearch,
        danger: totalExceptions > 0,
        label: "Exceptions",
        note: "Sales, purchasing, stock",
        value: String(totalExceptions),
      },
    ] satisfies Array<{
      danger: boolean;
      Icon: LucideIcon;
      label: string;
      note: string;
      value: string;
    }>,
    purchasingRows: [
      {
        label: "Billed",
        value: formatMoney(data?.purchasingSummary.billedMinor ?? 0, currency),
      },
      {
        label: "Payments made",
        value: formatMoney(data?.purchasingSummary.paymentMadeMinor ?? 0, currency),
      },
      {
        label: "Bill outstanding",
        value: formatMoney(data?.purchasingSummary.billOutstandingMinor ?? 0, currency),
      },
      {
        label: "Purchasing exceptions",
        value: String(purchasingExceptionCount),
      },
    ],
    readiness: [
      {
        detail: data?.trialBalance.isBalanced ? "Debits and credits agree" : "Ledger needs review",
        label: "Ledger",
        state: data?.trialBalance.isBalanced ? "Clear" : "Review",
      },
      {
        detail: `${salesExceptionCount} sales exceptions`,
        label: "Sales close",
        state: salesExceptionCount === 0 ? "Clear" : "Open",
      },
      {
        detail: `${purchasingExceptionCount} purchasing exceptions`,
        label: "Purchasing close",
        state: purchasingExceptionCount === 0 ? "Clear" : "Open",
      },
      {
        detail: `${data?.usage.workload.reportSnapshots ?? 0} report snapshots stored`,
        label: "Snapshot history",
        state: (data?.usage.workload.reportSnapshots ?? 0) > 0 ? "Live" : "Waiting",
      },
    ],
    readinessScore,
    salesRows: [
      {
        label: "Invoiced",
        value: formatMoney(data?.salesSummary.invoicedMinor ?? 0, currency),
      },
      {
        label: "Collected",
        value: formatMoney(data?.salesSummary.paymentReceivedMinor ?? 0, currency),
      },
      {
        label: "Outstanding",
        value: formatMoney(data?.salesSummary.invoiceOutstandingMinor ?? 0, currency),
      },
      {
        label: "Sales exceptions",
        value: String(salesExceptionCount),
      },
    ],
  };
}

function ReportPanel({
  description,
  href,
  rows,
  title,
}: {
  description: string;
  href: string;
  rows: Array<{ label: string; value: string }>;
  title: string;
}) {
  return (
    <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div>
          <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
            {title}
          </h2>
          <p className="mt-1 mb-0 text-sm text-[var(--muted)]">{description}</p>
        </div>
        <Link
          className="rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 py-2 text-sm font-bold text-[var(--muted)] no-underline"
          href={href}
        >
          Open
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 max-[560px]:grid-cols-1">
        {rows.map((row) => (
          <div
            className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4"
            key={row.label}
          >
            <span className="block text-sm font-semibold text-[var(--muted)]">
              {row.label}
            </span>
            <strong className="mt-2 block text-[1.35rem] leading-none">
              {row.value}
            </strong>
          </div>
        ))}
      </div>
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

function StatusPill({ state }: { state: string }) {
  return (
    <span className="rounded-full bg-[rgb(185_108_0_/_10%)] px-3 py-1 text-xs font-bold text-[var(--amber)]">
      {state}
    </span>
  );
}

function resolveCurrency(data: ReportsData | null) {
  return (
    data?.receivables.invoices[0]?.currencyCode ??
    data?.payables.bills[0]?.currencyCode ??
    "USD"
  );
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en", {
    currency,
    maximumFractionDigits: 0,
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
