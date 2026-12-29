"use client";

import Link from "next/link";
import { ReportVisuals } from "@/components/app/report-visuals";
import { useEffect, useMemo, useState } from "react";
import {
  ChartColumn,
  FileCheck2,
  PackageSearch,
  ReceiptText,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useWorkflowRefresh } from "@/components/app/workflow-refresh";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  ApiError,
  InventoryAvailabilityRow,
  InventoryReservation,
  PayablesAging,
  PurchasingControlSummary,
  PurchasingExceptions,
  SalesControlSummary,
  SalesFulfilmentExceptions,
  SalesReceivablesAging,
  SavedReport,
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
  savedReports: SavedReport[];
  trialBalance: TrialBalance;
  usage: UsageSummary;
};

type SavedReportForm = {
  isShared: boolean;
  name: string;
  reportKey: string;
};

export default function ReportsPage() {
  const workflow = useWorkflowRefresh();
  const [data, setData] = useState<ReportsData | null>(null);
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [formState, setFormState] = useState<
    | "archiving"
    | "idle"
    | "requesting-snapshot"
    | "saving-report"
    | "updating-report"
  >("idle");
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "warning">(
    "warning",
  );
  const [reportForm, setReportForm] = useState<SavedReportForm>({
    isShared: true,
    name: "",
    reportKey: "SALES_CONTROL_SUMMARY",
  });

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

    loadReports(session.accessToken)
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

  const view = useMemo(() => buildReportsView(data), [data]);

  if (loadState === "loading") {
    return (
      <AppShell active="reports">
        <WorkspaceLoadingState label="Loading your reports" />
      </AppShell>
    );
  }

  async function refreshReports(accessToken: string) {
    const nextData = await loadReports(accessToken);
    setData(nextData);
    setLoadState("ready");
  }

  function editReport(report: SavedReport) {
    setEditingReportId(report.id);
    setReportForm({
      isShared: report.isShared,
      name: report.name,
      reportKey: report.reportKey,
    });
  }

  function resetReportForm() {
    setEditingReportId(null);
    setReportForm({
      isShared: true,
      name: "",
      reportKey: "SALES_CONTROL_SUMMARY",
    });
  }

  async function saveReport() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState(editingReportId ? "updating-report" : "saving-report");
    setMessage("");
    setMessageTone("warning");

    try {
      const body = {
        filters: {},
        isShared: reportForm.isShared,
        name: reportForm.name.trim(),
        reportKey: reportForm.reportKey,
      };

      if (editingReportId) {
        await ordraApi.updateSavedReport(
          session.accessToken,
          editingReportId,
          body,
        );
      } else {
        await ordraApi.createSavedReport(session.accessToken, body);
      }
      await workflow.refresh(() => refreshReports(session.accessToken));
      resetReportForm();
      setMessage(
        editingReportId ? "Saved report updated." : "Saved report created.",
      );
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(errorMessage(error, "Saved report could not be saved."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function archiveReport(reportId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("archiving");
    setMessage("");
    setMessageTone("warning");

    try {
      await ordraApi.archiveSavedReport(session.accessToken, reportId);
      await workflow.refresh(() => refreshReports(session.accessToken));
      if (editingReportId === reportId) {
        resetReportForm();
      }
      setMessage("Saved report archived.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(errorMessage(error, "Saved report could not be archived."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function requestSnapshot(reportId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("requesting-snapshot");
    setMessage("");
    setMessageTone("warning");

    try {
      await ordraApi.requestReportSnapshot(session.accessToken, reportId, {
        filters: {},
      });
      await workflow.refresh(() => refreshReports(session.accessToken));
      setMessage("Report snapshot queued.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(errorMessage(error, "Report snapshot could not be queued."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  return (
    <AppShell active="reports">
      {loadState === "error" ? (
        <Notice message="We couldn’t load your reports. Please refresh the page to try again." />
      ) : null}

      {message ? <AppNotice message={message} tone={messageTone} /> : null}
      {workflow.notice}

      <section className="grid grid-cols-[minmax(0,0.66fr)_minmax(320px,0.34fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Reports
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[900px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
            >
              Business reports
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
                <strong className="mt-2 block min-w-0 max-w-full break-all text-[1.85rem] leading-tight tabular-nums">
                  {data ? value : "—"}
                </strong>
                <p
                  className={`mt-2 mb-0 text-sm font-semibold ${
                    danger ? "text-[var(--amber)]" : "text-[#15934a]"
                  }`}
                >
                  {data ? note : "Available when your reports are loaded"}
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

      <ReportVisuals
        available={data !== null}
        sales={view.salesChart.slice(0, 3)}
        issues={view.exceptionChart}
      />

      <section className="grid grid-cols-[minmax(0,0.55fr)_minmax(0,0.45fr)] gap-4 max-[1120px]:grid-cols-1">
        <BarChartPanel
          href="/sales"
          rows={view.salesChart.slice(0, 3)}
          subtitle="Invoice totals, payments received and unpaid balances."
          title="Sales money flow"
        />
        <BarChartPanel
          href="/purchases"
          rows={view.purchasingChart.slice(0, 3)}
          subtitle="Supplier bill totals, payments made and unpaid balances."
          title="Purchasing money flow"
        />
      </section>

      <section className="grid grid-cols-[minmax(0,0.48fr)_minmax(0,0.52fr)] gap-4 max-[1120px]:grid-cols-1">
        <AgingComparisonPanel rows={view.agingComparison} />
        <BarChartPanel
          href="/inventory"
          rows={view.inventoryChart}
          subtitle="Stock records, products with stock, reservations and low-stock alerts."
          title="Inventory overview"
        />
      </section>

      <section className="grid grid-cols-[minmax(0,0.44fr)_minmax(0,0.56fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[720px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Saved report
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Keep recurring report views ready for close, control, and
                review.
              </p>
            </div>
            {editingReportId ? (
              <button
                className="min-h-10 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-4 text-sm font-bold text-[var(--green-dark)]"
                onClick={resetReportForm}
                type="button"
              >
                New report
              </button>
            ) : null}
          </div>
          <div className="grid gap-3">
            <FormField
              label="Name"
              onChange={(value) =>
                setReportForm((current) => ({ ...current, name: value }))
              }
              value={reportForm.name}
            />
            <FormSelect
              label="Report"
              onChange={(value) =>
                setReportForm((current) => ({ ...current, reportKey: value }))
              }
              options={view.reportKeyOptions}
              value={reportForm.reportKey}
            />
            <label className="flex min-h-10 items-center gap-3 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-sm font-semibold text-[var(--ink)]">
              <input
                checked={reportForm.isShared}
                className="size-4 accent-[var(--green-dark)]"
                onChange={(event) =>
                  setReportForm((current) => ({
                    ...current,
                    isShared: event.target.checked,
                  }))
                }
                type="checkbox"
              />
              Shared with workspace
            </label>
            <button
              className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                workflow.blocked ||
                formState !== "idle" ||
                !reportForm.name.trim()
              }
              onClick={saveReport}
              type="button"
            >
              {formState === "saving-report" || formState === "updating-report"
                ? "Saving"
                : editingReportId
                  ? "Update report"
                  : "Save report"}
            </button>
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Report library
            </h2>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.savedReports.length} active
            </span>
          </div>

          {view.savedReports.length > 0 ? (
            <div className="grid gap-2">
              {view.savedReports.map((report) => (
                <div
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[760px]:grid-cols-1"
                  key={report.id}
                >
                  <div>
                    <strong className="block">{report.name}</strong>
                    <span className="text-[var(--muted)]">
                      {report.label} - {report.scope} - {report.snapshots}{" "}
                      snapshots
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2 max-[760px]:justify-start">
                    <button
                      className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                      disabled={workflow.blocked || formState !== "idle"}
                      onClick={() => editReport(report.raw)}
                      type="button"
                    >
                      Edit
                    </button>
                    <button
                      className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                      disabled={workflow.blocked || formState !== "idle"}
                      onClick={() => requestSnapshot(report.id)}
                      type="button"
                    >
                      Snapshot
                    </button>
                    <button
                      className="min-h-8 cursor-pointer rounded-md border border-[rgb(185_108_0_/_20%)] bg-[#fffaf0] px-3 text-xs font-bold text-[var(--amber)] disabled:cursor-not-allowed disabled:opacity-55"
                      disabled={workflow.blocked || formState !== "idle"}
                      onClick={() => archiveReport(report.id)}
                      type="button"
                    >
                      Archive
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="Saved reports will appear here after a report view is saved." />
          )}
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.5fr)_minmax(0,0.5fr)] gap-4 max-[1120px]:grid-cols-1">
        <BarChartPanel
          href="/finance"
          rows={view.financeChart.slice(0, 2)}
          subtitle="Debit and credit totals from posted accounting entries."
          title="Ledger balance"
        />
        <BarChartPanel
          href="/reports"
          rows={view.exceptionChart}
          subtitle="Recorded alerts across sales, purchasing and stock."
          title="Alerts by area"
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
  const totalExceptions =
    salesExceptionCount + purchasingExceptionCount + lowStockCount;
  const readinessScore =
    totalExceptions === 0 && data?.trialBalance.isBalanced ? "Clean" : "Review";
  const activeReservations = (data?.reservations ?? []).filter((row) =>
    ["ACTIVE", "PARTIALLY_RELEASED"].includes(row.status),
  ).length;

  return {
    agingComparison: buildAgingComparison(data, currency),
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
    exceptionChart: [
      {
        label: "Sales",
        note: "Approval, stock, invoice, return",
        raw: salesExceptionCount,
        value: String(salesExceptionCount),
      },
      {
        label: "Purchasing",
        note: "Approval, receiving, billing, payment",
        raw: purchasingExceptionCount,
        value: String(purchasingExceptionCount),
      },
      {
        label: "Stock",
        note: "Low-stock signals",
        raw: lowStockCount,
        value: String(lowStockCount),
      },
    ],
    financeChart: [
      {
        label: "Debits",
        note: "Posted ledger",
        raw: data?.trialBalance.totalDebitMinor ?? 0,
        value: formatMoney(data?.trialBalance.totalDebitMinor ?? 0, currency),
      },
      {
        label: "Credits",
        note: data?.trialBalance.isBalanced ? "Balanced" : "Needs review",
        raw: data?.trialBalance.totalCreditMinor ?? 0,
        value: formatMoney(data?.trialBalance.totalCreditMinor ?? 0, currency),
      },
      {
        label: "Posted journals",
        note: "Ledger entries",
        raw: data?.usage.finance.postedJournals ?? 0,
        value: String(data?.usage.finance.postedJournals ?? 0),
      },
    ],
    inventoryChart: [
      {
        label: "Balance rows",
        note: "Warehouse/product rows",
        raw: data?.usage.inventory.stockBalanceRows ?? 0,
        value: String(data?.usage.inventory.stockBalanceRows ?? 0),
      },
      {
        label: "Products covered",
        note: "Have stock balances",
        raw: data?.usage.inventory.productsWithStockBalances ?? 0,
        value: String(data?.usage.inventory.productsWithStockBalances ?? 0),
      },
      {
        label: "Reservations",
        note: "Active stock holds",
        raw: activeReservations,
        value: String(activeReservations),
      },
      {
        label: "Low stock",
        note: "At or below reorder",
        raw: lowStockCount,
        value: String(lowStockCount),
      },
    ],
    metrics: [
      {
        Icon: ChartColumn,
        danger: false,
        label: "Net sales",
        note: `${data?.salesSummary.openInvoiceCount ?? 0} open invoices`,
        value: formatCompactMoney(
          data?.salesSummary.netSalesMinor ?? 0,
          currency,
        ),
      },
      {
        Icon: ReceiptText,
        danger: (data?.receivables.totalOutstandingMinor ?? 0) > 0,
        label: "Receivables",
        note: `${data?.salesSummary.overdueInvoiceCount ?? 0} overdue`,
        value: formatCompactMoney(
          data?.receivables.totalOutstandingMinor ?? 0,
          currency,
        ),
      },
      {
        Icon: FileCheck2,
        danger: (data?.payables.totalOutstandingMinor ?? 0) > 0,
        label: "Payables",
        note: `${data?.purchasingSummary.overdueBillCount ?? 0} overdue`,
        value: formatCompactMoney(
          data?.payables.totalOutstandingMinor ?? 0,
          currency,
        ),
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
    reportKeyOptions: reportKeyOptions(),
    purchasingChart: [
      {
        label: "Billed",
        note: "Supplier bill value",
        raw: data?.purchasingSummary.billedMinor ?? 0,
        value: formatMoney(data?.purchasingSummary.billedMinor ?? 0, currency),
      },
      {
        label: "Paid",
        note: "Supplier payments",
        raw: data?.purchasingSummary.paymentMadeMinor ?? 0,
        value: formatMoney(
          data?.purchasingSummary.paymentMadeMinor ?? 0,
          currency,
        ),
      },
      {
        label: "Outstanding",
        note: `${data?.purchasingSummary.openBillCount ?? 0} open bills`,
        raw: data?.purchasingSummary.billOutstandingMinor ?? 0,
        value: formatMoney(
          data?.purchasingSummary.billOutstandingMinor ?? 0,
          currency,
        ),
      },
      {
        label: "Exceptions",
        note: "Buying blockers",
        raw: purchasingExceptionCount,
        value: String(purchasingExceptionCount),
      },
    ],
    readiness: [
      {
        detail: data?.trialBalance.isBalanced
          ? "Debits and credits agree"
          : "Ledger needs review",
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
        state:
          (data?.usage.workload.reportSnapshots ?? 0) > 0 ? "Live" : "Waiting",
      },
    ],
    readinessScore,
    salesChart: [
      {
        label: "Invoiced",
        note: "Posted invoice value",
        raw: data?.salesSummary.invoicedMinor ?? 0,
        value: formatMoney(data?.salesSummary.invoicedMinor ?? 0, currency),
      },
      {
        label: "Collected",
        note: "Customer payments",
        raw: data?.salesSummary.paymentReceivedMinor ?? 0,
        value: formatMoney(
          data?.salesSummary.paymentReceivedMinor ?? 0,
          currency,
        ),
      },
      {
        label: "Outstanding",
        note: `${data?.salesSummary.openInvoiceCount ?? 0} open invoices`,
        raw: data?.salesSummary.invoiceOutstandingMinor ?? 0,
        value: formatMoney(
          data?.salesSummary.invoiceOutstandingMinor ?? 0,
          currency,
        ),
      },
      {
        label: "Exceptions",
        note: "Sales blockers",
        raw: salesExceptionCount,
        value: String(salesExceptionCount),
      },
    ],
    savedReports: (data?.savedReports ?? []).map((report) => ({
      id: report.id,
      label: reportLabel(report.reportKey),
      name: report.name,
      raw: report,
      scope: report.isShared ? "Shared" : "Private",
      snapshots: report._count?.snapshots ?? 0,
    })),
  };
}

function BarChartPanel({
  href,
  rows,
  subtitle,
  title,
}: {
  href: string;
  rows: Array<{ label: string; note: string; raw: number; value: string }>;
  subtitle: string;
  title: string;
}) {
  const max = Math.max(...rows.map((row) => row.raw), 1);

  return (
    <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div>
          <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
            {title}
          </h2>
          <p className="mt-1 mb-0 text-sm text-[var(--muted)]">{subtitle}</p>
        </div>
        <Link
          className="rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 py-2 text-sm font-bold text-[var(--muted)] no-underline"
          href={href}
        >
          Open
        </Link>
      </div>
      <div className="grid gap-3">
        {rows.map((row) => (
          <div className="grid gap-2" key={row.label}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 text-sm">
              <div>
                <strong className="block">{row.label}</strong>
                <span className="text-[var(--muted)]">{row.note}</span>
              </div>
              <strong className="text-right tabular-nums">{row.value}</strong>
            </div>
            <span className="block h-3 rounded-full bg-[rgb(16_20_15_/_7%)]">
              <span
                className="block h-3 rounded-full bg-[var(--green)]"
                style={{
                  width: `${Math.max(0, Math.round((row.raw / max) * 100))}%`,
                }}
              />
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

function AgingComparisonPanel({
  rows,
}: {
  rows: Array<{
    label: string;
    payable: string;
    payableRaw: number;
    receivable: string;
    receivableRaw: number;
  }>;
}) {
  const max = Math.max(
    ...rows.flatMap((row) => [row.receivableRaw, row.payableRaw]),
    1,
  );

  return (
    <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <div className="mb-4">
        <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
          Receivables vs payables age
        </h2>
        <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
          Customer money due against supplier money owed by aging bucket.
        </p>
      </div>

      <div className="grid gap-4">
        {rows.map((row) => (
          <div className="grid gap-2" key={row.label}>
            <div className="grid grid-cols-[76px_minmax(0,1fr)_auto] items-center gap-3 text-sm">
              <span className="font-semibold text-[var(--muted)]">
                {row.label}
              </span>
              <span className="grid gap-1">
                <span className="h-2 rounded-full bg-[rgb(16_20_15_/_7%)]">
                  <span
                    className="block h-2 rounded-full bg-[var(--green)]"
                    style={{
                      width: `${Math.max(5, Math.round((row.receivableRaw / max) * 100))}%`,
                    }}
                  />
                </span>
                <span className="h-2 rounded-full bg-[rgb(16_20_15_/_7%)]">
                  <span
                    className="block h-2 rounded-full bg-[var(--amber)]"
                    style={{
                      width: `${Math.max(5, Math.round((row.payableRaw / max) * 100))}%`,
                    }}
                  />
                </span>
              </span>
              <span className="grid min-w-[110px] gap-1 text-right text-xs tabular-nums">
                <strong>{row.receivable}</strong>
                <strong>{row.payable}</strong>
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex gap-4 text-xs font-bold text-[var(--muted)]">
        <span className="inline-flex items-center gap-2">
          <span className="size-2 rounded-full bg-[var(--green)]" />
          Receivable
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-2 rounded-full bg-[var(--amber)]" />
          Payable
        </span>
      </div>
    </article>
  );
}

function buildAgingComparison(data: ReportsData | null, currency: string) {
  const rows = [
    {
      label: "Current",
      payable: data?.payables.currentMinor ?? 0,
      receivable: data?.receivables.currentMinor ?? 0,
    },
    {
      label: "1-30",
      payable: data?.payables.days1To30Minor ?? 0,
      receivable: data?.receivables.days1To30Minor ?? 0,
    },
    {
      label: "31-60",
      payable: data?.payables.days31To60Minor ?? 0,
      receivable: data?.receivables.days31To60Minor ?? 0,
    },
    {
      label: "61-90",
      payable: data?.payables.days61To90Minor ?? 0,
      receivable: data?.receivables.days61To90Minor ?? 0,
    },
    {
      label: "Over 90",
      payable: data?.payables.over90Minor ?? 0,
      receivable: data?.receivables.over90Minor ?? 0,
    },
  ];

  return rows.map((row) => ({
    label: row.label,
    payable: formatMoney(row.payable, currency),
    payableRaw: row.payable,
    receivable: formatMoney(row.receivable, currency),
    receivableRaw: row.receivable,
  }));
}

function Notice({ message }: { message: string }) {
  return <AppNotice message={message} />;
}

function EmptyState({ message }: { message: string }) {
  return <AppEmptyState message={message} />;
}

function StatusPill({ state }: { state: string }) {
  return (
    <span className="rounded-full bg-[rgb(185_108_0_/_10%)] px-3 py-1 text-xs font-bold text-[var(--amber)]">
      {state}
    </span>
  );
}

function FormField({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      <input
        className="min-h-10 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)] outline-none transition focus:border-[rgb(0_123_95_/_42%)]"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      />
    </label>
  );
}

function FormSelect({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      <select
        className="min-h-10 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)] outline-none transition focus:border-[rgb(0_123_95_/_42%)]"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

async function loadReports(accessToken: string): Promise<ReportsData> {
  const [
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
    savedReports,
  ] = await Promise.all([
    ordraApi.salesControlSummary(accessToken),
    ordraApi.salesFulfilmentExceptions(accessToken),
    ordraApi.salesReceivablesAging(accessToken),
    ordraApi.purchasingControlSummary(accessToken),
    ordraApi.purchasingExceptions(accessToken),
    ordraApi.payablesAging(accessToken),
    ordraApi.trialBalance(accessToken),
    ordraApi.inventoryAvailability(accessToken),
    ordraApi.inventoryReservations(accessToken),
    ordraApi.usageSummary(accessToken),
    ordraApi.savedReports(accessToken),
  ]);

  return {
    availability,
    payables,
    purchasingExceptions,
    purchasingSummary,
    receivables,
    reservations,
    salesExceptions,
    salesSummary,
    savedReports,
    trialBalance,
    usage,
  };
}

function resolveCurrency(data: ReportsData | null) {
  return (
    data?.receivables.invoices[0]?.currencyCode ??
    data?.payables.bills[0]?.currencyCode ??
    "USD"
  );
}

function reportKeyOptions() {
  return [
    "STOCK_AVAILABILITY",
    "STOCK_VALUATION",
    "SALES_CONTROL_SUMMARY",
    "SALES_FULFILMENT_EXCEPTIONS",
    "RECEIVABLES_AGING",
    "PURCHASING_CONTROL_SUMMARY",
    "PURCHASING_EXCEPTIONS",
    "PAYABLES_AGING",
    "TRIAL_BALANCE",
    "ACCOUNT_LEDGER",
    "CASH_NOT_RECONCILED",
    "SHIPPED_NOT_INVOICED",
  ].map((value) => ({ label: reportLabel(value), value }));
}

function reportLabel(value: string) {
  return humanize(value);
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

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    return error.message;
  }

  return fallback;
}

function humanize(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
