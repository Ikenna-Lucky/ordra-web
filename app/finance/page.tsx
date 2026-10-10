"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Landmark,
  ReceiptText,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  AccountingPeriod,
  BankStatement,
  Journal,
  PayablesAging,
  SalesInvoice,
  SalesPayment,
  SalesReceivablesAging,
  SupplierBill,
  SupplierPayment,
  TrialBalance,
  UsageSummary,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type FinanceData = {
  bankStatements: BankStatement[];
  bills: SupplierBill[];
  journals: Journal[];
  payables: PayablesAging;
  periods: AccountingPeriod[];
  receivables: SalesReceivablesAging;
  salesInvoices: SalesInvoice[];
  salesPayments: SalesPayment[];
  supplierPayments: SupplierPayment[];
  trialBalance: TrialBalance;
  usage: UsageSummary;
};

type CloseControlSeverity = "clear" | "review" | "blocked";

export default function FinancePage() {
  const [data, setData] = useState<FinanceData | null>(null);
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
      ordraApi.accountingPeriods(session.accessToken),
      ordraApi.financeJournals(session.accessToken),
      ordraApi.trialBalance(session.accessToken),
      ordraApi.bankStatements(session.accessToken),
      ordraApi.salesReceivablesAging(session.accessToken),
      ordraApi.payablesAging(session.accessToken),
      ordraApi.salesInvoices(session.accessToken),
      ordraApi.supplierBills(session.accessToken),
      ordraApi.salesPayments(session.accessToken),
      ordraApi.supplierPayments(session.accessToken),
      ordraApi.usageSummary(session.accessToken),
    ])
      .then(
        ([
          periods,
          journals,
          trialBalance,
          bankStatements,
          receivables,
          payables,
          salesInvoices,
          bills,
          salesPayments,
          supplierPayments,
          usage,
        ]) => {
          if (!isMounted) {
            return;
          }

          setData({
            bankStatements,
            bills,
            journals,
            payables,
            periods,
            receivables,
            salesInvoices,
            salesPayments,
            supplierPayments,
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

  const view = useMemo(() => buildFinanceView(data), [data]);

  return (
    <AppShell active="finance">
      {loadState === "error" ? (
        <Notice message="Finance data could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to load ledger periods, journals, receivables, payables, and bank statements." />
      ) : null}

      <section className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-5 max-[860px]:grid-cols-1">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Finance close desk
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[940px] text-[2.7rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.15rem]`}
            >
              Reconcile the money trail before the month becomes a report.
            </h1>
          </div>
          <div className="grid min-w-[250px] gap-2 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4 text-sm max-[860px]:min-w-0">
            <span className="font-bold text-[var(--muted)]">Ledger balance</span>
            <strong className="text-[1.7rem] leading-none">
              {view.trialBalanceState}
            </strong>
            <span className="text-[var(--muted)]">
              Debits {view.totalDebits} / Credits {view.totalCredits}
            </span>
          </div>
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
      </section>

      <section className="grid grid-cols-[minmax(280px,0.34fr)_minmax(0,0.66fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Close controls
            </h2>
            <RiskPill severity={view.closeSeverity} state={view.closeMeta} />
          </div>

          <div className="mb-4 grid grid-cols-3 gap-2">
            <MiniStat label="Blockers" value={String(view.closeBlockers)} />
            <MiniStat label="Review" value={String(view.closeReviews)} />
            <MiniStat label="Periods" value={view.closePeriodMeta} />
          </div>

          <div className="grid gap-3">
            {view.closeControls.map((step) => (
              <div
                className="grid grid-cols-[34px_minmax(0,1fr)_auto] items-start gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-3"
                key={step.label}
              >
                <span
                  className={`inline-flex size-8 items-center justify-center rounded-full ${
                    step.severity === "clear"
                      ? "bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]"
                      : step.severity === "blocked"
                        ? "bg-[rgb(120_37_16_/_10%)] text-[#8d2d11]"
                        : "bg-[rgb(185_108_0_/_10%)] text-[var(--amber)]"
                  }`}
                >
                  {step.severity === "clear" ? (
                    <CheckCircle2 size={17} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={16} aria-hidden="true" />
                  )}
                </span>
                <div>
                  <strong className="block text-sm">{step.label}</strong>
                  <span className="text-sm text-[var(--muted)]">
                    {step.detail}
                  </span>
                </div>
                <RiskPill severity={step.severity} state={step.state} />
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Money exposure
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Customer money due and supplier money owed, from posted
                documents.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 max-[760px]:grid-cols-1">
            <AgingPanel
              buckets={view.receivableBuckets}
              label="Receivables"
              total={view.totalReceivables}
            />
            <AgingPanel
              buckets={view.payableBuckets}
              label="Payables"
              total={view.totalPayables}
            />
          </div>
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.62fr)_minmax(300px,0.38fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Posting queue
            </h2>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.queue.length} items
            </span>
          </div>

          {view.queue.length > 0 ? (
            <div className="grid gap-2">
              {view.queue.map((item) => (
                <Link
                  className="grid grid-cols-[minmax(150px,0.8fr)_minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm text-[var(--ink)] no-underline transition hover:border-[rgb(0_123_95_/_30%)] hover:bg-[rgb(0_123_95_/_5%)] max-[720px]:grid-cols-1"
                  href={item.href}
                  key={`${item.type}-${item.reference}`}
                >
                  <div>
                    <strong className="block">{item.reference}</strong>
                    <span className="text-[var(--muted)]">{item.type}</span>
                  </div>
                  <div>
                    <strong className="block font-semibold">
                      {item.partner}
                    </strong>
                    <span className="text-[var(--muted)]">{item.detail}</span>
                  </div>
                  <strong>{item.amount}</strong>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState message="No draft invoices or supplier bills are waiting for posting." />
          )}
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Bank reconciliation
            </h2>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.bankMeta}
            </span>
          </div>

          {view.bankStatements.length > 0 ? (
            <div className="grid gap-3">
              {view.bankStatements.map((statement) => (
                <div
                  className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4"
                  key={statement.id}
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <strong className="block text-sm">
                        {statement.reference}
                      </strong>
                      <span className="text-sm text-[var(--muted)]">
                        {statement.bank}
                      </span>
                    </div>
                    <StatusPill state={statement.status} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <MiniStat label="Lines" value={statement.lines} />
                    <MiniStat label="Unmatched" value={statement.unmatched} />
                    <MiniStat label="Closing" value={statement.closing} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="Bank statements will appear after finance imports a statement." />
          )}
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.55fr)_minmax(0,0.45fr)] gap-4 max-[1120px]:grid-cols-1">
        <ActivityPanel title="Recent ledger activity" rows={view.ledgerRows} />
        <ActivityPanel title="Recent cash movement" rows={view.cashRows} />
      </section>
    </AppShell>
  );
}

function buildFinanceView(data: FinanceData | null) {
  const currency = resolveCurrency(data);
  const openPeriods = data?.periods.filter((period) =>
    ["OPEN", "REOPENED"].includes(period.status),
  ).length ?? 0;
  const unpostedJournals =
    data?.journals.filter((journal) => journal.status !== "POSTED").length ?? 0;
  const unmatchedBankLines =
    data?.bankStatements.reduce(
      (total, statement) =>
        total +
        statement.lines.filter((line) => line.status !== "MATCHED").length,
      0,
    ) ?? 0;

  const totalReceivables = data?.receivables.totalOutstandingMinor ?? 0;
  const totalPayables = data?.payables.totalOutstandingMinor ?? 0;
  const netPosition = totalReceivables - totalPayables;
  const draftDocuments =
    (data?.usage.operations.draftInvoices ?? 0) +
    (data?.usage.operations.draftSupplierBills ?? 0);
  const hasBankStatements = (data?.bankStatements.length ?? 0) > 0;
  const closeControls = [
    {
      detail:
        unpostedJournals === 0
          ? "All journals are posted for the open ledger."
          : `${unpostedJournals} draft or pending journals block period lock.`,
      label: "Journal lock gate",
      severity: unpostedJournals === 0 ? "clear" : "blocked",
      state: unpostedJournals === 0 ? "Clear" : "Blocked",
    },
    {
      detail: `${openPeriods} open / ${data?.usage.finance.lockedAccountingPeriods ?? 0} locked`,
      label: "Accounting period",
      severity: openPeriods > 0 ? "clear" : "blocked",
      state: openPeriods > 0 ? "Open" : "Missing",
    },
    {
      detail: `${data?.usage.operations.draftInvoices ?? 0} draft invoices / ${data?.usage.operations.draftSupplierBills ?? 0} draft bills`,
      label: "Unposted documents",
      severity: draftDocuments === 0 ? "clear" : "review",
      state: draftDocuments === 0 ? "Clear" : "Review",
    },
    {
      detail: hasBankStatements
        ? `${unmatchedBankLines} bank lines need a match`
        : "No bank statement has been imported yet.",
      label: "Bank reconciliation",
      severity:
        !hasBankStatements || unmatchedBankLines > 0 ? "review" : "clear",
      state: hasBankStatements
        ? unmatchedBankLines === 0
          ? "Matched"
          : "Review"
        : "Waiting",
    },
  ] satisfies Array<{
    detail: string;
    label: string;
    severity: CloseControlSeverity;
    state: string;
  }>;
  const closeBlockers = closeControls.filter(
    (item) => item.severity === "blocked",
  ).length;
  const closeReviews = closeControls.filter(
    (item) => item.severity === "review",
  ).length;
  const closeSeverity: CloseControlSeverity =
    closeBlockers > 0 ? "blocked" : closeReviews > 0 ? "review" : "clear";

  return {
    bankMeta: `${data?.bankStatements.length ?? 0} statements`,
    bankStatements: (data?.bankStatements ?? []).slice(0, 3).map((statement) => ({
      bank: statement.bankAccount.bankName ?? statement.bankAccount.name,
      closing:
        statement.closingBalanceMinor === null ||
        statement.closingBalanceMinor === undefined
          ? "-"
          : formatMoney(statement.closingBalanceMinor, statement.currencyCode),
      id: statement.id,
      lines: String(statement.lines.length),
      reference: statement.reference,
      status: humanize(statement.status),
      unmatched: String(
        statement.lines.filter((line) => line.status !== "MATCHED").length,
      ),
    })),
    cashRows: [
      ...(data?.salesPayments ?? []).map((payment) => ({
        amount: formatMoney(payment.amountMinor, payment.currencyCode),
        meta: `${payment.customer.name} - ${formatDate(payment.paymentDate)}`,
        reference: payment.reference,
        tone: "in" as const,
      })),
      ...(data?.supplierPayments ?? []).map((payment) => ({
        amount: formatMoney(payment.amountMinor, payment.currencyCode),
        meta: `${payment.supplier.name} - ${formatDate(payment.paymentDate)}`,
        reference: payment.reference,
        tone: "out" as const,
      })),
    ]
      .sort((a, b) => (a.meta < b.meta ? 1 : -1))
      .slice(0, 5),
    closeBlockers,
    closeControls,
    closeMeta:
      closeBlockers > 0
        ? `${closeBlockers} blocker${closeBlockers === 1 ? "" : "s"}`
        : closeReviews > 0
          ? `${closeReviews} review`
          : "Ready",
    closePeriodMeta: `${openPeriods}/${data?.usage.finance.lockedAccountingPeriods ?? 0}`,
    closeReviews,
    closeSeverity,
    ledgerRows: (data?.journals ?? []).slice(0, 6).map((journal) => ({
      amount: formatMoney(
        journal.lines.reduce((total, line) => total + line.debitMinor, 0),
        currency,
      ),
      meta: `${humanize(journal.sourceType)} - ${formatDate(journal.journalDate)}`,
      reference: journal.reference,
      tone: journal.status === "POSTED" ? ("in" as const) : ("out" as const),
    })),
    metrics: [
      {
        Icon: CalendarClock,
        danger: openPeriods === 0,
        label: "Open periods",
        note: `${data?.usage.finance.lockedAccountingPeriods ?? 0} locked`,
        value: String(openPeriods),
      },
      {
        Icon: BookOpenCheck,
        danger: unpostedJournals > 0,
        label: "Posted journals",
        note: `${unpostedJournals} not posted`,
        value: String(data?.usage.finance.postedJournals ?? 0),
      },
      {
        Icon: CircleDollarSign,
        danger: totalReceivables > 0,
        label: "Receivables",
        note: `${data?.receivables.invoices.length ?? 0} open invoices`,
        value: formatCompactMoney(totalReceivables, currency),
      },
      {
        Icon: Banknote,
        danger: totalPayables > 0,
        label: "Payables",
        note: `${data?.payables.bills.length ?? 0} open bills`,
        value: formatCompactMoney(totalPayables, currency),
      },
    ] satisfies Array<{
      danger: boolean;
      Icon: LucideIcon;
      label: string;
      note: string;
      value: string;
    }>,
    payableBuckets: agingBuckets(data?.payables, currency),
    queue: [
      ...(data?.salesInvoices ?? [])
        .filter((invoice) => invoice.status !== "POSTED")
        .map((invoice) => ({
          amount: formatMoney(invoice.grandTotalMinor, invoice.currencyCode),
          detail: `${humanize(invoice.status)} - due ${formatDate(invoice.dueDate)}`,
          href: `/orders/${invoice.salesOrder.id}`,
          partner: invoice.customer.name,
          reference: invoice.reference,
          type: "Customer invoice",
        })),
      ...(data?.bills ?? [])
        .filter((bill) => bill.status !== "POSTED")
        .map((bill) => ({
          amount: formatMoney(bill.grandTotalMinor, bill.currencyCode),
          detail: `${humanize(bill.status)} - due ${formatDate(bill.dueDate)}`,
          href: `/purchases/${bill.purchaseOrder.id}`,
          partner: bill.supplier.name,
          reference: bill.reference,
          type: "Supplier bill",
        })),
    ].slice(0, 7),
    receivableBuckets: agingBuckets(data?.receivables, currency),
    totalCredits: formatMoney(data?.trialBalance.totalCreditMinor ?? 0, currency),
    totalDebits: formatMoney(data?.trialBalance.totalDebitMinor ?? 0, currency),
    totalPayables: formatMoney(totalPayables, currency),
    totalReceivables: formatMoney(totalReceivables, currency),
    trialBalanceState: data?.trialBalance.isBalanced
      ? "Balanced"
      : netPosition >= 0
        ? `Net ${formatCompactMoney(netPosition, currency)}`
        : `Net (${formatCompactMoney(Math.abs(netPosition), currency)})`,
  };
}

function AgingPanel({
  buckets,
  label,
  total,
}: {
  buckets: Array<{ label: string; value: string; weight: number }>;
  label: string;
  total: string;
}) {
  return (
    <div className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <strong className="block">{label}</strong>
          <span className="text-sm text-[var(--muted)]">Aging position</span>
        </div>
        <strong className="text-lg">{total}</strong>
      </div>
      <div className="grid gap-3">
        {buckets.map((bucket) => (
          <div className="grid gap-1" key={bucket.label}>
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--muted)]">{bucket.label}</span>
              <strong>{bucket.value}</strong>
            </div>
            <span className="h-2 rounded-full bg-[rgb(16_20_15_/_7%)]">
              <span
                className="block h-2 rounded-full bg-[var(--green)]"
                style={{ width: `${bucket.weight}%` }}
              />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ActivityPanel({
  rows,
  title,
}: {
  rows: Array<{
    amount: string;
    meta: string;
    reference: string;
    tone: "in" | "out";
  }>;
  title: string;
}) {
  return (
    <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <h2 className={`${displayFont} m-0 mb-4 text-[1.14rem] font-[520]`}>
        {title}
      </h2>
      {rows.length > 0 ? (
        <div className="grid gap-2">
          {rows.map((row) => (
            <div
              className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm"
              key={`${row.reference}-${row.meta}`}
            >
              <span
                className={`inline-flex size-8 items-center justify-center rounded-full ${
                  row.tone === "in"
                    ? "bg-[rgb(0_123_95_/_9%)] text-[var(--green-dark)]"
                    : "bg-[rgb(185_108_0_/_10%)] text-[var(--amber)]"
                }`}
              >
                {row.tone === "in" ? (
                  <ReceiptText size={16} aria-hidden="true" />
                ) : (
                  <Landmark size={16} aria-hidden="true" />
                )}
              </span>
              <div>
                <strong className="block">{row.reference}</strong>
                <span className="text-[var(--muted)]">{row.meta}</span>
              </div>
              <strong>{row.amount}</strong>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState message="Ledger and cash activity will appear after posting starts." />
      )}
    </article>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[10px] bg-[rgb(16_20_15_/_4%)] p-3">
      <span className="block text-xs font-bold text-[var(--muted)]">{label}</span>
      <strong className="mt-1 block">{value}</strong>
    </div>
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
  const normalized = state.toLowerCase();
  const calm = ["clear", "open", "posted", "matched"].some((word) =>
    normalized.includes(word),
  );

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-bold ${
        calm
          ? "bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]"
          : "bg-[rgb(185_108_0_/_10%)] text-[var(--amber)]"
      }`}
    >
      {state}
    </span>
  );
}

function RiskPill({
  severity,
  state,
}: {
  severity: CloseControlSeverity;
  state: string;
}) {
  const styles = {
    blocked: "bg-[rgb(120_37_16_/_10%)] text-[#8d2d11]",
    clear: "bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]",
    review: "bg-[rgb(185_108_0_/_10%)] text-[var(--amber)]",
  };

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-bold ${styles[severity]}`}>
      {state}
    </span>
  );
}

function agingBuckets(
  aging: PayablesAging | SalesReceivablesAging | undefined,
  currency: string,
) {
  const values = [
    { label: "Current", value: aging?.currentMinor ?? 0 },
    { label: "1-30 days", value: aging?.days1To30Minor ?? 0 },
    { label: "31-60 days", value: aging?.days31To60Minor ?? 0 },
    { label: "61-90 days", value: aging?.days61To90Minor ?? 0 },
    { label: "Over 90", value: aging?.over90Minor ?? 0 },
  ];
  const max = Math.max(...values.map((item) => item.value), 1);

  return values.map((item) => ({
    label: item.label,
    value: formatMoney(item.value, currency),
    weight: Math.max(6, Math.round((item.value / max) * 100)),
  }));
}

function resolveCurrency(data: FinanceData | null) {
  return (
    data?.salesInvoices[0]?.currencyCode ??
    data?.bills[0]?.currencyCode ??
    data?.salesPayments[0]?.currencyCode ??
    data?.supplierPayments[0]?.currencyCode ??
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
