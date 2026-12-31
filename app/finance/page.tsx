"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { useConfirmationDialog } from "@/components/app/confirmation-dialog";
import { MetricSymbol } from "@/components/app/metric-symbol";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import { useWorkflowRefresh } from "@/components/app/workflow-refresh";
import { barWidth } from "@/lib/bar-width";
import {
  AccountingPeriod,
  ApiError,
  BankMatchSuggestionResponse,
  BankStatement,
  CurrentUserContext,
  Journal,
  MasterDataBankAccount,
  MasterDataChartAccount,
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
import {
  errorFeedback,
  failureFeedback,
  successFeedback,
  warningFeedback,
  type Feedback,
} from "@/lib/feedback";

const monthOptions = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
].map((label, index) => ({ label, value: String(index + 1) }));

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

const paymentMethodOptions = [
  { label: "Bank transfer", value: "BANK_TRANSFER" },
  { label: "Card", value: "CARD" },
  { label: "Cash", value: "CASH" },
  { label: "Cheque", value: "CHEQUE" },
  { label: "Other", value: "OTHER" },
];

type FinanceData = {
  bankAccounts: MasterDataBankAccount[];
  bankStatements: BankStatement[];
  bills: SupplierBill[];
  chartAccounts: MasterDataChartAccount[];
  context: CurrentUserContext;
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

type PeriodForm = {
  name: string;
  periodEnd: string;
  periodStart: string;
};

type JournalForm = {
  amount: string;
  creditAccountId: string;
  debitAccountId: string;
  journalDate: string;
  memo: string;
  reference: string;
};

type BankStatementForm = {
  amount: string;
  bankAccountId: string;
  closingBalance: string;
  currencyCode: string;
  description: string;
  direction: "INFLOW" | "OUTFLOW";
  externalReference: string;
  openingBalance: string;
  periodEnd: string;
  periodStart: string;
  reference: string;
  transactionDate: string;
};

type PaymentForm = {
  amount: string;
  bankAccountId: string;
  method: string;
  note: string;
  paymentDate: string;
  reference: string;
};

type FinanceQueueItem = ReturnType<typeof buildFinanceView>["queue"][number];

export default function FinancePage() {
  const financeSection = usePathname().split("/")[2] ?? "overview";
  const { confirm, confirmationDialog } = useConfirmationDialog();
  const workflow = useWorkflowRefresh();
  const [data, setData] = useState<FinanceData | null>(null);
  const [formState, setFormState] = useState<
    | "creating-journal"
    | "creating-period"
    | "creating-year"
    | "importing-bank-statement"
    | "idle"
    | "locking-period"
    | "matching-bank-line"
    | "posting-document"
    | "posting-journal"
    | "recording-payment"
    | "reversing-bank-match"
    | "reversing-journal"
    | "reversing-payment"
  >("idle");
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = new Date();
  monthStart.setDate(1);
  const [bankStatementForm, setBankStatementForm] = useState<BankStatementForm>(
    {
      amount: "",
      bankAccountId: "",
      closingBalance: "",
      currencyCode: "",
      description: "",
      direction: "INFLOW",
      externalReference: "",
      openingBalance: "",
      periodEnd: today,
      periodStart: monthStart.toISOString().slice(0, 10),
      reference: suggestedBankStatementReference(),
      transactionDate: today,
    },
  );
  const [journalForm, setJournalForm] = useState<JournalForm>({
    amount: "",
    creditAccountId: "",
    debitAccountId: "",
    journalDate: new Date().toISOString().slice(0, 10),
    memo: "",
    reference: suggestedJournalReference(),
  });
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentForm>({
    amount: "",
    bankAccountId: "",
    method: "BANK_TRANSFER",
    note: "",
    paymentDate: today,
    reference: "",
  });
  const [periodForm, setPeriodForm] = useState<PeriodForm>({
    name: "",
    periodEnd: "",
    periodStart: "",
  });
  const [startMonth, setStartMonth] = useState("1");
  const [selectedPaymentItem, setSelectedPaymentItem] =
    useState<FinanceQueueItem | null>(null);
  const [suggestionLineKey, setSuggestionLineKey] = useState("");
  const [suggestions, setSuggestions] =
    useState<BankMatchSuggestionResponse | null>(null);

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

    loadFinance(session.accessToken)
      .then((nextData) => {
        if (!isMounted) {
          return;
        }

        setData(nextData);
        setBankStatementForm((current) => ({
          ...current,
          bankAccountId:
            current.bankAccountId || nextData.bankAccounts[0]?.id || "",
          currencyCode:
            current.currencyCode ||
            nextData.bankAccounts[0]?.currencyCode ||
            "",
        }));
        setJournalForm((current) => ({
          ...current,
          creditAccountId:
            current.creditAccountId || nextData.chartAccounts[1]?.id || "",
          debitAccountId:
            current.debitAccountId || nextData.chartAccounts[0]?.id || "",
        }));
        setPaymentForm((current) => ({
          ...current,
          bankAccountId:
            current.bankAccountId || nextData.bankAccounts[0]?.id || "",
        }));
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

  const view = useMemo(() => buildFinanceView(data), [data]);

  async function refreshFinance(accessToken: string) {
    const nextData = await loadFinance(accessToken);
    setData(nextData);
    setLoadState("ready");
  }

  async function createPeriod() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageFinance(data)) {
      setFeedback(
        errorFeedback(
          "Your role doesn’t allow you to open accounting periods. Ask your workspace administrator for access.",
        ),
      );
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-period");
    setFeedback(null);

    try {
      await ordraApi.createAccountingPeriod(session.accessToken, {
        name: periodForm.name.trim(),
        periodEnd: periodForm.periodEnd,
        periodStart: periodForm.periodStart,
      });
      await workflow.refresh(() => refreshFinance(session.accessToken));
      setPeriodForm({ name: "", periodEnd: "", periodStart: "" });
      setFeedback(successFeedback("Accounting period opened."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Accounting period could not be opened."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createYear() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    const firstYear = !view.lastPeriodEnd;
    if (
      firstYear &&
      !(await confirm({
        confirmLabel: "Create periods",
        description: `Your financial year will start in ${monthOptions[Number(startMonth) - 1].label}. Ordra will create 12 monthly periods for the year that includes today. You can’t change the starting month later.`,
        title: "Create your financial year",
      }))
    )
      return;

    if (!workflow.begin()) return;
    setFormState("creating-year");
    setFeedback(null);

    try {
      await ordraApi.createAccountingYear(
        session.accessToken,
        firstYear ? { startMonth: Number(startMonth) } : {},
      );
      await workflow.refresh(() => refreshFinance(session.accessToken));
      setFeedback(successFeedback("12 monthly periods added."));
    } catch (error) {
      setFeedback(failureFeedback(error, "The periods could not be added."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function lockPeriod(periodId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageFinance(data)) {
      setFeedback(
        errorFeedback(
          "Your role doesn’t allow you to lock accounting periods. Ask your workspace administrator for access.",
        ),
      );
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Lock period",
        description:
          "After you lock this period, transactions can no longer be posted to dates within it.",
        title: "Lock accounting period",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("locking-period");
    setFeedback(null);

    try {
      await ordraApi.lockAccountingPeriod(session.accessToken, periodId);
      await workflow.refresh(() => refreshFinance(session.accessToken));
      setFeedback(successFeedback("Accounting period locked."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Accounting period could not be locked."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createManualJournal() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageFinance(data)) {
      setFeedback(
        errorFeedback(
          "Your role doesn’t allow you to create manual journals. Ask your workspace administrator for access.",
        ),
      );
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-journal");
    setFeedback(null);

    try {
      const amountMinor = Math.round(Number(journalForm.amount) * 100);

      await ordraApi.createManualJournal(session.accessToken, {
        journalDate: journalForm.journalDate,
        lines: [
          {
            accountId: journalForm.debitAccountId,
            debitMinor: amountMinor,
            memo: journalForm.memo.trim() || undefined,
          },
          {
            accountId: journalForm.creditAccountId,
            creditMinor: amountMinor,
            memo: journalForm.memo.trim() || undefined,
          },
        ],
        memo: journalForm.memo.trim() || undefined,
        reference: journalForm.reference.trim().toUpperCase(),
      });
      await workflow.refresh(() => refreshFinance(session.accessToken));
      setJournalForm((current) => ({
        ...current,
        amount: "",
        memo: "",
        reference: suggestedJournalReference(),
      }));
      setFeedback(successFeedback("Manual journal created."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Manual journal could not be created."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function runJournalAction(
    journalId: string,
    action: "post" | "reverse",
  ) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageFinance(data)) {
      setFeedback(
        errorFeedback(
          "Your role doesn’t allow you to post or reverse journals. Ask your workspace administrator for access.",
        ),
      );
      return;
    }

    if (
      !view.ledgerRows.some(
        (row) => row.journalId === journalId && row.action === action,
      )
    ) {
      setFeedback(
        warningFeedback(
          "This journal is not eligible for that action. Refresh its status before continuing.",
        ),
      );
      return;
    }

    if (
      !(await confirm({
        confirmLabel: action === "post" ? "Post journal" : "Reverse journal",
        description:
          action === "post"
            ? "Posting this journal updates your accounts and financial reports."
            : "A new journal will offset the original entry. The original journal remains in your records.",
        title: action === "post" ? "Post journal" : "Reverse journal",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState(action === "post" ? "posting-journal" : "reversing-journal");
    setFeedback(null);

    try {
      if (action === "post") {
        await ordraApi.postJournal(session.accessToken, journalId);
      } else {
        await ordraApi.reverseJournal(session.accessToken, journalId, {
          reason: "Manual reversal from finance desk.",
          reference: suggestedReversalReference(),
          reversalDate: new Date().toISOString().slice(0, 10),
        });
      }
      await workflow.refresh(() => refreshFinance(session.accessToken));
      setFeedback(
        successFeedback(
          action === "post" ? "Journal posted." : "Journal reversed.",
        ),
      );
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Journal action could not be completed."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function reversePayment(paymentId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    const payment = view.payments.find((row) => row.paymentId === paymentId);
    if (!payment?.canReverse) return;

    let reason = "";
    if (
      !(await confirm({
        confirmLabel: "Reverse payment",
        decisionNote: {
          hint: "Saved on the payment.",
          initialValue: "",
          label: "Reason",
          onChange: (value) => {
            reason = value;
          },
          required: true,
        },
        description: `Use this when ${payment.amount} was recorded by mistake. The payment stays in your records, marked as reversed. No real money is moved.`,
        details: payment.balances,
        dismissLabel: "Keep payment",
        title: `Reverse ${payment.reference}?`,
        tone: "danger",
      }))
    )
      return;

    if (!workflow.begin()) return;
    setFormState("reversing-payment");
    setFeedback(null);

    try {
      const body = { reason: reason.trim() };
      if (payment.tone === "in")
        await ordraApi.reverseCustomerPayment(
          session.accessToken,
          paymentId,
          body,
        );
      else
        await ordraApi.reverseSupplierPayment(
          session.accessToken,
          paymentId,
          body,
        );
      // An open payment form would still show the old balance.
      setSelectedPaymentItem(null);
      await workflow.refresh(() => refreshFinance(session.accessToken));
      setFeedback(successFeedback("Payment reversed."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Payment could not be reversed."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  function selectPaymentItem(item: FinanceQueueItem) {
    setSelectedPaymentItem(item);
    setPaymentForm({
      amount: String(item.amountMinor / 100),
      bankAccountId:
        paymentForm.bankAccountId || data?.bankAccounts[0]?.id || "",
      method: "BANK_TRANSFER",
      note: "",
      paymentDate: today,
      reference: suggestedPaymentReference(item.reference),
    });
    setFeedback(null);
  }

  async function runFinanceQueueAction(item: FinanceQueueItem) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageFinance(data)) {
      setFeedback(
        errorFeedback(
          "Your role doesn’t allow you to work this finance queue. Ask your workspace administrator for access.",
        ),
      );
      return;
    }

    if (
      !view.queue.some(
        (row) => row.id === item.id && row.action === item.action,
      )
    ) {
      setFeedback(
        warningFeedback(
          "This document is no longer eligible for that action. Refresh the finance queue.",
        ),
      );
      return;
    }

    if (
      item.action === "record-customer-payment" ||
      item.action === "record-supplier-payment"
    ) {
      selectPaymentItem(item);
      return;
    }

    if (
      !(await confirm({
        confirmLabel: item.actionLabel,
        description: `This applies ${item.reference} to your accounts and updates the related balances.`,
        title: `${item.actionLabel} ${item.reference}`,
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("posting-document");
    setFeedback(null);

    try {
      if (item.action === "post-invoice") {
        await ordraApi.postSalesInvoice(session.accessToken, item.id);
      }

      if (item.action === "post-bill") {
        await ordraApi.postSupplierBill(session.accessToken, item.id);
      }

      await workflow.refresh(() => refreshFinance(session.accessToken));
      setFeedback(successFeedback(`${item.actionLabel} completed.`));
    } catch (error) {
      setFeedback(
        failureFeedback(error, `${item.actionLabel} could not be completed.`),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function recordSelectedPayment() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageFinance(data)) {
      setFeedback(
        errorFeedback(
          "Your role doesn’t allow you to record payments. Ask your workspace administrator for access.",
        ),
      );
      return;
    }

    if (!selectedPaymentItem) {
      setFeedback(
        warningFeedback(
          "Choose an invoice or supplier bill before recording a payment.",
        ),
      );
      return;
    }

    if (!paymentForm.reference.trim()) {
      setFeedback(
        warningFeedback("Enter a reference to identify this payment."),
      );
      return;
    }

    const amountMinor = moneyToMinor(paymentForm.amount);

    if (amountMinor <= 0 || amountMinor > selectedPaymentItem.amountMinor) {
      setFeedback(
        warningFeedback(
          "Enter a payment amount within the outstanding balance.",
        ),
      );
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Record payment",
        description: `Record ${formatMoney(amountMinor, selectedPaymentItem.currencyCode)} against ${selectedPaymentItem.reference}.`,
        title: "Record payment",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("recording-payment");
    setFeedback(null);

    const body = {
      amountMinor,
      bankAccountId: paymentForm.bankAccountId || undefined,
      method: paymentForm.method || undefined,
      note: paymentForm.note.trim() || undefined,
      paymentDate: paymentForm.paymentDate || undefined,
      reference: paymentForm.reference.trim(),
    };

    try {
      if (selectedPaymentItem.action === "record-customer-payment") {
        await ordraApi.recordInvoicePayment(
          session.accessToken,
          selectedPaymentItem.id,
          body,
        );
      }

      if (selectedPaymentItem.action === "record-supplier-payment") {
        await ordraApi.recordSupplierPayment(
          session.accessToken,
          selectedPaymentItem.id,
          body,
        );
      }

      await workflow.refresh(() => refreshFinance(session.accessToken));
      setSelectedPaymentItem(null);
      setPaymentForm({
        amount: "",
        bankAccountId: paymentForm.bankAccountId,
        method: "BANK_TRANSFER",
        note: "",
        paymentDate: today,
        reference: "",
      });
      setFeedback(successFeedback("Payment recorded."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Payment could not be recorded."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function importBankStatement() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageFinance(data)) {
      setFeedback(
        errorFeedback(
          "Your role doesn’t allow you to import bank statements. Ask your workspace administrator for access.",
        ),
      );
      return;
    }

    if (!workflow.begin()) return;
    setFormState("importing-bank-statement");
    setFeedback(null);

    try {
      await ordraApi.createBankStatement(session.accessToken, {
        bankAccountId: bankStatementForm.bankAccountId,
        closingBalanceMinor: optionalMoneyToMinor(
          bankStatementForm.closingBalance,
        ),
        currencyCode: bankStatementForm.currencyCode.trim() || undefined,
        lines: [
          {
            amountMinor: moneyToMinor(bankStatementForm.amount),
            description: bankStatementForm.description.trim() || undefined,
            direction: bankStatementForm.direction,
            externalReference:
              bankStatementForm.externalReference.trim() || undefined,
            transactionDate: bankStatementForm.transactionDate,
          },
        ],
        openingBalanceMinor: optionalMoneyToMinor(
          bankStatementForm.openingBalance,
        ),
        periodEnd: bankStatementForm.periodEnd,
        periodStart: bankStatementForm.periodStart,
        reference: bankStatementForm.reference.trim().toUpperCase(),
      });
      await workflow.refresh(() => refreshFinance(session.accessToken));
      setSuggestions(null);
      setSuggestionLineKey("");
      setBankStatementForm((current) => ({
        ...current,
        amount: "",
        description: "",
        externalReference: "",
        reference: suggestedBankStatementReference(),
      }));
      setFeedback(successFeedback("Bank statement imported."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Bank statement could not be imported."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function loadBankSuggestions(statementId: string, lineId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    const lineKey = `${statementId}:${lineId}`;
    setSuggestionLineKey(lineKey);
    setFeedback(null);

    try {
      const response = await ordraApi.bankStatementLineSuggestions(
        session.accessToken,
        statementId,
        lineId,
        { toleranceDays: 7 },
      );
      setSuggestions(response);
      setFeedback(
        response.suggestions.length > 0
          ? successFeedback("Match suggestions loaded.")
          : warningFeedback(
              "No exact payment suggestions found for this line.",
            ),
      );
    } catch (error) {
      setSuggestions(null);
      setFeedback(
        errorFeedback(
          errorMessage(
            error,
            "We couldn’t find matching payments. Please try again.",
          ),
        ),
      );
    }
  }

  async function acceptBankSuggestion(
    statementId: string,
    lineId: string,
    suggestion: BankMatchSuggestionResponse["suggestions"][number],
  ) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageFinance(data)) {
      setFeedback(
        errorFeedback(
          "Your role doesn’t allow you to match bank statement lines. Ask your workspace administrator for access.",
        ),
      );
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Match transaction",
        description: `This links the bank transaction to payment ${suggestion.reference}.`,
        title: "Match bank transaction",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("matching-bank-line");
    setFeedback(null);

    try {
      await ordraApi.matchBankStatementLine(
        session.accessToken,
        statementId,
        lineId,
        {
          amountMinor: suggestion.unmatchedAmountMinor,
          matchedEntityId: suggestion.matchedEntityId,
          matchedEntityType: suggestion.matchedEntityType,
          note: "Accepted from finance reconciliation suggestions.",
        },
      );
      await workflow.refresh(() => refreshFinance(session.accessToken));
      setSuggestions(null);
      setSuggestionLineKey("");
      setFeedback(successFeedback("Bank transaction matched to the payment."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Bank statement line could not be matched."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function reverseBankMatch(
    statementId: string,
    lineId: string,
    matchId: string,
  ) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageFinance(data)) {
      setFeedback(
        errorFeedback(
          "Your role doesn’t allow you to reverse bank matches. Ask your workspace administrator for access.",
        ),
      );
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Reverse match",
        description:
          "This removes the link between the bank transaction and the recorded payment. It does not delete the payment.",
        title: "Reverse bank match",
        tone: "danger",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("reversing-bank-match");
    setFeedback(null);

    try {
      await ordraApi.reverseBankReconciliationMatch(
        session.accessToken,
        statementId,
        lineId,
        matchId,
        { reason: "Reversed from finance reconciliation desk." },
      );
      await workflow.refresh(() => refreshFinance(session.accessToken));
      setFeedback(successFeedback("Bank reconciliation match reversed."));
    } catch (error) {
      setFeedback(
        failureFeedback(
          error,
          "We couldn’t undo this match. Please try again.",
        ),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  if (loadState === "loading") {
    return (
      <AppShell active="finance">
        {confirmationDialog}
        <WorkspaceLoadingState label="Loading your finances" />
      </AppShell>
    );
  }

  return (
    <AppShell active="finance">
      {confirmationDialog}
      {loadState === "error" ? (
        <Notice message="We couldn’t load your finances. Please refresh the page to try again." />
      ) : null}

      {feedback ? <AppNotice {...feedback} /> : null}
      {workflow.notice}

      <section className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-5 max-[860px]:grid-cols-1">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              {financeSection === "overview"
                ? "Finance overview"
                : `Finance / ${financeSection === "accounting" ? "Accounting" : financeSection === "payments" ? "Payments & reconciliation" : "Ledger activity"}`}
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[940px] text-[2.7rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.15rem]`}
            >
              {financeSection === "overview"
                ? "Finance overview"
                : financeSection === "accounting"
                  ? "Accounting periods and journals"
                  : financeSection === "payments"
                    ? "Payments and bank reconciliation"
                    : "Accounting and payment activity"}
            </h1>
          </div>
          <div className="grid min-w-[250px] gap-2 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4 text-sm max-[860px]:min-w-0">
            <span className="font-bold text-[var(--muted)]">
              Ledger balance
            </span>
            <strong className="min-w-0 max-w-full break-all text-[1.7rem] leading-tight tabular-nums">
              {data ? view.trialBalanceState : "—"}
            </strong>
            <span className="text-[var(--muted)]">
              Debits {data ? view.totalDebits : "—"} / Credits{" "}
              {data ? view.totalCredits : "—"}
            </span>
          </div>
        </div>

        {financeSection === "overview" && (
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
                    danger
                      ? "text-[var(--amber-text)]"
                      : "text-[var(--green-dark)]"
                  }`}
                >
                  {data ? note : "Available when your finances are loaded"}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {(financeSection === "overview" || financeSection === "accounting") && (
        <section className="grid grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] gap-4 max-[1120px]:grid-cols-1">
          <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
            <div className="mb-4">
              <div>
                <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                  Accounting periods
                </h2>
                <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                  An accounting period is the date range for recording
                  transactions. Lock it after completing your checks to prevent
                  further posting.
                </p>
              </div>
            </div>
            {view.canManageFinance ? (
              <div className="grid gap-3 rounded-[12px] border border-[rgb(0_123_95_/_18%)] bg-[rgb(0_123_95_/_6%)] p-4">
                {view.lastPeriodEnd ? (
                  <p className="m-0 text-sm leading-relaxed">
                    Your periods run to{" "}
                    <strong>{formatPeriodDate(view.lastPeriodEnd)}</strong>.
                  </p>
                ) : (
                  <FormSelect
                    label="Financial year starts in"
                    onChange={setStartMonth}
                    options={monthOptions}
                    value={startMonth}
                  />
                )}
                <button
                  className="inline-flex min-h-10 w-fit cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={
                    workflow.blocked ||
                    formState !== "idle" ||
                    !view.canAddPeriods
                  }
                  onClick={createYear}
                  type="button"
                >
                  {formState === "creating-year"
                    ? "Adding…"
                    : view.lastPeriodEnd
                      ? "Add the next 12 months"
                      : "Create 12 monthly periods"}
                </button>
              </div>
            ) : null}
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--green-dark)]">
                Add a period with your own dates
              </summary>
              <div className="mt-3 grid gap-3">
                <div className="grid grid-cols-1 gap-3 max-[760px]:grid-cols-1">
                  <FormField
                    label="Period name"
                    onChange={(value) =>
                      setPeriodForm((current) => ({ ...current, name: value }))
                    }
                    value={periodForm.name}
                  />
                  <FormField
                    label="Start date"
                    onChange={(value) =>
                      setPeriodForm((current) => ({
                        ...current,
                        periodStart: value,
                      }))
                    }
                    type="date"
                    value={periodForm.periodStart}
                  />
                  <FormField
                    label="End date"
                    onChange={(value) =>
                      setPeriodForm((current) => ({
                        ...current,
                        periodEnd: value,
                      }))
                    }
                    type="date"
                    value={periodForm.periodEnd}
                  />
                </div>
                <button
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={
                    workflow.blocked ||
                    formState !== "idle" ||
                    !view.canManageFinance ||
                    !periodForm.name.trim() ||
                    !periodForm.periodStart ||
                    !periodForm.periodEnd
                  }
                  onClick={createPeriod}
                  type="button"
                >
                  {formState === "creating-period" ? "Opening" : "Open period"}
                </button>
              </div>
            </details>
            <div className="mt-4 grid max-h-[430px] gap-2 overflow-y-auto">
              {view.openPeriodRows.length > 0 ? (
                view.openPeriodRows.map((period) => (
                  <div
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm"
                    key={period.id}
                  >
                    <div>
                      <strong className="block">{period.name}</strong>
                      <span className="text-[var(--muted)]">
                        {period.range}
                      </span>
                    </div>
                    <button
                      className="min-h-9 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                      disabled={
                        workflow.blocked ||
                        formState !== "idle" ||
                        !view.canManageFinance
                      }
                      onClick={() => lockPeriod(period.id)}
                      type="button"
                    >
                      {formState === "locking-period" ? "Locking" : "Lock"}
                    </button>
                  </div>
                ))
              ) : (
                <AppEmptyState
                  title={data ? "No records yet" : "Not available yet"}
                  message={
                    data
                      ? "No accounting period is open. Open a period before posting transactions."
                      : "Your financial records will appear when your workspace is connected."
                  }
                />
              )}
            </div>
          </article>

          <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
            <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
              <div>
                <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                  Manual journal
                </h2>
                <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                  Use a journal to record an accounting adjustment. The debit
                  and credit must balance. Posting applies it to your accounts.
                </p>
              </div>
              <button
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                disabled={
                  workflow.blocked ||
                  formState !== "idle" ||
                  !view.canManageFinance ||
                  !journalForm.reference.trim() ||
                  !journalForm.journalDate ||
                  !journalForm.debitAccountId ||
                  !journalForm.creditAccountId ||
                  journalForm.debitAccountId === journalForm.creditAccountId ||
                  Number(journalForm.amount) <= 0
                }
                onClick={createManualJournal}
                type="button"
              >
                {formState === "creating-journal"
                  ? "Creating"
                  : "Create journal"}
              </button>
            </div>
            <div className="grid gap-3 max-[980px]:grid-cols-2 max-[640px]:grid-cols-1">
              <FormField
                label="Reference"
                onChange={(value) =>
                  setJournalForm((current) => ({
                    ...current,
                    reference: value,
                  }))
                }
                value={journalForm.reference}
              />
              <FormField
                label="Date"
                onChange={(value) =>
                  setJournalForm((current) => ({
                    ...current,
                    journalDate: value,
                  }))
                }
                type="date"
                value={journalForm.journalDate}
              />
              <FormSelect
                label="Debit account"
                onChange={(value) =>
                  setJournalForm((current) => ({
                    ...current,
                    debitAccountId: value,
                  }))
                }
                options={view.accountOptions}
                value={journalForm.debitAccountId}
              />
              <FormSelect
                label="Credit account"
                onChange={(value) =>
                  setJournalForm((current) => ({
                    ...current,
                    creditAccountId: value,
                  }))
                }
                options={view.accountOptions}
                value={journalForm.creditAccountId}
              />
              <FormField
                label="Amount"
                onChange={(value) =>
                  setJournalForm((current) => ({ ...current, amount: value }))
                }
                type="number"
                value={journalForm.amount}
              />
              <div className="col-span-3 max-[980px]:col-span-1">
                <FormField
                  label="Journal description"
                  onChange={(value) =>
                    setJournalForm((current) => ({ ...current, memo: value }))
                  }
                  value={journalForm.memo}
                />
              </div>
            </div>
          </article>
        </section>
      )}

      {(financeSection === "overview" || financeSection === "overview") && (
        <section className="grid grid-cols-[minmax(280px,0.34fr)_minmax(0,0.66fr)] gap-4 max-[1120px]:grid-cols-1">
          <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Period-end checks
              </h2>
              <RiskPill severity={view.closeSeverity} state={view.closeMeta} />
            </div>

            <div className="mb-4 grid grid-cols-3 gap-2">
              <MiniStat
                label="Must resolve"
                value={String(view.closeBlockers)}
              />
              <MiniStat label="To review" value={String(view.closeReviews)} />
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
                          : "bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]"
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
                  Customer and supplier balances
                </h2>
                <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                  Amounts customers owe you and amounts you owe suppliers, based
                  on posted invoices and bills.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 max-[760px]:grid-cols-1">
              <AgingPanel
                buckets={view.receivableBuckets}
                label="Customer amounts due"
                total={view.totalReceivables}
              />
              <AgingPanel
                buckets={view.payableBuckets}
                label="Supplier amounts owed"
                total={view.totalPayables}
              />
            </div>
          </article>
        </section>
      )}

      {(financeSection === "overview" || financeSection === "payments") && (
        <section className="grid grid-cols-[minmax(0,0.62fr)_minmax(300px,0.38fr)] gap-4 max-[1120px]:grid-cols-1">
          <div
            className={`grid min-w-0 gap-4 ${financeSection === "payments" ? "content-start" : ""}`}
          >
            <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                  Invoices, bills and payments to review
                </h2>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
                  {view.queue.length} items
                </span>
              </div>

              {view.queue.length > 0 ? (
                <div className="grid gap-3">
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Finance work queue"
                    className="grid max-h-[640px] gap-2 overflow-y-auto p-1 focus-visible:outline-2"
                  >
                    {view.queue.map((item) => (
                      <div
                        className={`grid grid-cols-[minmax(150px,0.8fr)_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-[12px] border px-4 py-3 text-sm text-[var(--ink)] max-[860px]:grid-cols-1 ${
                          selectedPaymentItem?.id === item.id
                            ? "border-[rgb(0_123_95_/_34%)] bg-[rgb(0_123_95_/_5%)]"
                            : "border-[rgb(16_20_15_/_8%)] bg-[#fffdf7]"
                        }`}
                        key={`${item.type}-${item.reference}`}
                      >
                        <div>
                          <strong className="block">{item.reference}</strong>
                          <span className="text-[var(--muted)]">
                            {item.type}
                          </span>
                        </div>
                        <Link
                          className="text-[var(--ink)] no-underline transition hover:text-[var(--green-dark)]"
                          href={item.href}
                        >
                          <strong className="block font-semibold">
                            {item.partner}
                          </strong>
                          <span className="text-[var(--muted)]">
                            {item.detail}
                          </span>
                        </Link>
                        <strong>{item.amount}</strong>
                        <button
                          className="min-h-9 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                          disabled={
                            workflow.blocked ||
                            formState !== "idle" ||
                            !view.canManageFinance
                          }
                          onClick={() => runFinanceQueueAction(item)}
                          type="button"
                        >
                          {item.action.includes("payment")
                            ? "Prepare payment"
                            : item.actionLabel}
                        </button>
                      </div>
                    ))}
                  </div>

                  {selectedPaymentItem ? (
                    <div className="grid gap-4 rounded-[12px] border border-[rgb(0_123_95_/_20%)] bg-[#fffdf7] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <strong className="block">Record payment</strong>
                          <span className="text-sm text-[var(--muted)]">
                            {selectedPaymentItem.reference} -{" "}
                            {selectedPaymentItem.partner}
                          </span>
                        </div>
                        <strong className="text-sm">
                          {selectedPaymentItem.amount}
                        </strong>
                      </div>

                      <div className="grid grid-cols-2 gap-3 max-[760px]:grid-cols-1">
                        <FormField
                          label="Amount"
                          onChange={(value) =>
                            setPaymentForm((current) => ({
                              ...current,
                              amount: value,
                            }))
                          }
                          type="number"
                          value={paymentForm.amount}
                        />
                        <FormField
                          label="Reference"
                          onChange={(value) =>
                            setPaymentForm((current) => ({
                              ...current,
                              reference: value,
                            }))
                          }
                          value={paymentForm.reference}
                        />
                        <FormField
                          label="Payment date"
                          onChange={(value) =>
                            setPaymentForm((current) => ({
                              ...current,
                              paymentDate: value,
                            }))
                          }
                          type="date"
                          value={paymentForm.paymentDate}
                        />
                        <FormSelect
                          label="Payment method"
                          onChange={(value) =>
                            setPaymentForm((current) => ({
                              ...current,
                              method: value,
                            }))
                          }
                          options={paymentMethodOptions}
                          value={paymentForm.method}
                        />
                        <FormSelect
                          label="Bank account"
                          onChange={(value) =>
                            setPaymentForm((current) => ({
                              ...current,
                              bankAccountId: value,
                            }))
                          }
                          options={view.bankAccountOptions}
                          value={paymentForm.bankAccountId}
                        />
                        <FormField
                          label="Note"
                          onChange={(value) =>
                            setPaymentForm((current) => ({
                              ...current,
                              note: value,
                            }))
                          }
                          value={paymentForm.note}
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          className="min-h-10 cursor-pointer rounded-md border border-[var(--green-dark)] bg-[var(--green-dark)] px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-55"
                          disabled={
                            workflow.blocked ||
                            formState !== "idle" ||
                            !view.canManageFinance
                          }
                          onClick={recordSelectedPayment}
                          type="button"
                        >
                          {formState === "recording-payment"
                            ? "Recording"
                            : "Record payment"}
                        </button>
                        <button
                          className="min-h-10 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 text-sm font-bold text-[var(--muted)] disabled:cursor-not-allowed disabled:opacity-55"
                          disabled={workflow.blocked || formState !== "idle"}
                          onClick={() => setSelectedPaymentItem(null)}
                          type="button"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <AppEmptyState
                  title={data ? "No records yet" : "Not available yet"}
                  message={
                    data
                      ? "No invoices, bills or payments need review right now."
                      : "Your financial records will appear when your workspace is connected."
                  }
                />
              )}
            </article>
            {financeSection === "payments" && (
              <ActivityPanel
                onPaymentReverse={reversePayment}
                rows={view.payments}
                running={workflow.blocked || formState !== "idle"}
                title="Recorded payments"
              />
            )}
          </div>

          <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
            <div className="mb-5 grid min-w-0 gap-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2
                  className={`${displayFont} m-0 min-w-0 text-[1.14rem] font-[520]`}
                >
                  Bank reconciliation
                </h2>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
                  {view.bankMeta}
                </span>
              </div>
              <p className="m-0 text-sm leading-relaxed text-[var(--muted)]">
                Match bank statement transactions to payments recorded in Ordra.
                Enter statement details and a transaction below to start.
              </p>
            </div>

            <div className="mb-4 grid gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
              <div className="grid grid-cols-1 gap-3 max-[620px]:grid-cols-1">
                <FormField
                  label="Reference"
                  onChange={(value) =>
                    setBankStatementForm((current) => ({
                      ...current,
                      reference: value,
                    }))
                  }
                  value={bankStatementForm.reference}
                />
                <FormSelect
                  label="Bank account"
                  onChange={(value) => {
                    const account = data?.bankAccounts.find(
                      (item) => item.id === value,
                    );
                    setBankStatementForm((current) => ({
                      ...current,
                      bankAccountId: value,
                      currencyCode:
                        account?.currencyCode ?? current.currencyCode,
                    }));
                  }}
                  options={view.bankAccountOptions}
                  value={bankStatementForm.bankAccountId}
                />
                <FormField
                  label="Period start"
                  onChange={(value) =>
                    setBankStatementForm((current) => ({
                      ...current,
                      periodStart: value,
                    }))
                  }
                  type="date"
                  value={bankStatementForm.periodStart}
                />
                <FormField
                  label="Period end"
                  onChange={(value) =>
                    setBankStatementForm((current) => ({
                      ...current,
                      periodEnd: value,
                    }))
                  }
                  type="date"
                  value={bankStatementForm.periodEnd}
                />
                <FormField
                  label="Opening balance"
                  onChange={(value) =>
                    setBankStatementForm((current) => ({
                      ...current,
                      openingBalance: value,
                    }))
                  }
                  type="number"
                  value={bankStatementForm.openingBalance}
                />
                <FormField
                  label="Closing balance"
                  onChange={(value) =>
                    setBankStatementForm((current) => ({
                      ...current,
                      closingBalance: value,
                    }))
                  }
                  type="number"
                  value={bankStatementForm.closingBalance}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 max-[860px]:grid-cols-1">
                <FormField
                  label="Transaction date"
                  onChange={(value) =>
                    setBankStatementForm((current) => ({
                      ...current,
                      transactionDate: value,
                    }))
                  }
                  type="date"
                  value={bankStatementForm.transactionDate}
                />
                <FormSelect
                  label="Money in or out"
                  onChange={(value) =>
                    setBankStatementForm((current) => ({
                      ...current,
                      direction: value as BankStatementForm["direction"],
                    }))
                  }
                  options={[
                    { label: "Money in", value: "INFLOW" },
                    { label: "Money out", value: "OUTFLOW" },
                  ]}
                  value={bankStatementForm.direction}
                />
                <FormField
                  label="Transaction amount"
                  onChange={(value) =>
                    setBankStatementForm((current) => ({
                      ...current,
                      amount: value,
                    }))
                  }
                  type="number"
                  value={bankStatementForm.amount}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 max-[760px]:grid-cols-1">
                <FormField
                  label="Description"
                  onChange={(value) =>
                    setBankStatementForm((current) => ({
                      ...current,
                      description: value,
                    }))
                  }
                  value={bankStatementForm.description}
                />
                <FormField
                  label="Bank transaction reference (optional)"
                  onChange={(value) =>
                    setBankStatementForm((current) => ({
                      ...current,
                      externalReference: value,
                    }))
                  }
                  value={bankStatementForm.externalReference}
                />
              </div>

              <button
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                disabled={
                  workflow.blocked ||
                  formState !== "idle" ||
                  !view.canManageFinance ||
                  !bankStatementForm.reference.trim() ||
                  !bankStatementForm.bankAccountId ||
                  !bankStatementForm.periodStart ||
                  !bankStatementForm.periodEnd ||
                  !bankStatementForm.transactionDate ||
                  Number(bankStatementForm.amount) <= 0
                }
                onClick={importBankStatement}
                type="button"
              >
                {formState === "importing-bank-statement"
                  ? "Adding statement…"
                  : "Add bank statement"}
              </button>
            </div>

            {view.bankStatements.length > 0 ? (
              <div
                tabIndex={0}
                role="region"
                aria-label="Bank statements"
                className="grid max-h-[640px] gap-3 overflow-y-auto p-1 focus-visible:outline-2"
              >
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
                      <MiniStat label="Transactions" value={statement.lines} />
                      <MiniStat
                        label="Not yet matched"
                        value={statement.unmatched}
                      />
                      <MiniStat
                        label="Closing balance"
                        value={statement.closing}
                      />
                    </div>
                    {statement.workLines.length > 0 ? (
                      <div className="mt-3 grid gap-2">
                        {statement.workLines.map((line) => {
                          const activeSuggestions =
                            suggestionLineKey === `${statement.id}:${line.id}`
                              ? suggestions
                              : null;

                          return (
                            <div
                              className="rounded-[10px] border border-[rgb(16_20_15_/_8%)] bg-[#fffaf0] p-3 text-sm"
                              key={line.id}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <strong className="block">
                                    {line.amount} {line.direction}
                                  </strong>
                                  <span className="text-[var(--muted)]">
                                    {line.description}
                                  </span>
                                </div>
                                {line.canSuggest ? (
                                  <button
                                    className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                                    disabled={
                                      workflow.blocked ||
                                      formState !== "idle" ||
                                      !view.canManageFinance
                                    }
                                    onClick={() =>
                                      loadBankSuggestions(statement.id, line.id)
                                    }
                                    type="button"
                                  >
                                    Suggest
                                  </button>
                                ) : null}
                              </div>

                              {line.matches.length > 0 ? (
                                <div className="mt-2 grid gap-2">
                                  {line.matches.map((match) => (
                                    <div
                                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-[9px] bg-[rgb(0_123_95_/_6%)] px-3 py-2"
                                      key={match.id}
                                    >
                                      <span>
                                        {match.amount} matched to{" "}
                                        {humanize(match.matchedEntityType)}
                                      </span>
                                      <button
                                        className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--amber-text)] disabled:cursor-not-allowed disabled:opacity-55"
                                        disabled={
                                          workflow.blocked ||
                                          formState !== "idle" ||
                                          !view.canManageFinance
                                        }
                                        onClick={() =>
                                          reverseBankMatch(
                                            statement.id,
                                            line.id,
                                            match.id,
                                          )
                                        }
                                        type="button"
                                      >
                                        Reverse
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              ) : null}

                              {activeSuggestions ? (
                                <div className="mt-2 grid gap-2">
                                  {activeSuggestions.suggestions.length > 0 ? (
                                    activeSuggestions.suggestions.map(
                                      (suggestion) => (
                                        <button
                                          className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-[9px] border border-[rgb(0_123_95_/_20%)] bg-[rgb(0_123_95_/_5%)] px-3 py-2 text-left text-sm text-[var(--ink)] transition hover:border-[rgb(0_123_95_/_40%)] disabled:cursor-not-allowed disabled:opacity-55"
                                          disabled={
                                            workflow.blocked ||
                                            formState !== "idle" ||
                                            !view.canManageFinance
                                          }
                                          key={suggestion.matchedEntityId}
                                          onClick={() =>
                                            acceptBankSuggestion(
                                              statement.id,
                                              line.id,
                                              suggestion,
                                            )
                                          }
                                          type="button"
                                        >
                                          <span>
                                            <strong className="block">
                                              {suggestion.reference}
                                            </strong>
                                            <span className="text-[var(--muted)]">
                                              {suggestion.partnerName} - score{" "}
                                              {suggestion.score}
                                            </span>
                                          </span>
                                          <strong>
                                            {formatMoney(
                                              suggestion.unmatchedAmountMinor,
                                              statement.currencyCode,
                                            )}
                                          </strong>
                                        </button>
                                      ),
                                    )
                                  ) : (
                                    <span className="rounded-[9px] bg-[rgb(16_20_15_/_4%)] px-3 py-2 text-[var(--muted)]">
                                      No matching payments found. Check that the
                                      payment has been recorded and the amount
                                      and currency agree.
                                    </span>
                                  )}
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <AppEmptyState
                title={data ? "No records yet" : "Not available yet"}
                message={
                  data
                    ? "No bank statements yet. Add statement details above to begin matching transactions."
                    : "Your financial records will appear when your workspace is connected."
                }
              />
            )}
          </article>
        </section>
      )}

      {(financeSection === "overview" || financeSection === "activity") && (
        <section className="grid grid-cols-[minmax(0,0.55fr)_minmax(0,0.45fr)] gap-4 max-[1120px]:grid-cols-1">
          <ActivityPanel
            onJournalAction={runJournalAction}
            rows={view.ledgerRows}
            running={
              workflow.blocked || formState !== "idle" || !view.canManageFinance
            }
            title="Recent ledger activity"
          />
          <ActivityPanel
            onPaymentReverse={reversePayment}
            rows={
              financeSection === "overview"
                ? view.payments.slice(0, 5)
                : view.payments
            }
            running={workflow.blocked || formState !== "idle"}
            title={
              financeSection === "overview" ? "Recent payments" : "Payments"
            }
          />
        </section>
      )}
    </AppShell>
  );
}

function paymentRow(
  payment: SalesPayment | SupplierPayment,
  partner: string,
  canManageFinance: boolean,
) {
  const reversed = payment.status === "VOIDED";
  return {
    amount: formatMoney(payment.amountMinor, payment.currencyCode),
    canReverse: canManageFinance && !reversed,
    meta: `${partner} - ${formatDate(payment.paymentDate)}`,
    note: reversed ? `Reversed: ${payment.voidReason}` : undefined,
    paymentDate: payment.paymentDate,
    paymentId: payment.id,
    reference: payment.reference,
  };
}

function balanceChange(
  document: { outstandingMinor: number; reference: string },
  amountMinor: number,
  currency: string,
) {
  const now = formatMoney(document.outstandingMinor, currency);
  const after = formatMoney(document.outstandingMinor + amountMinor, currency);
  return `${document.reference}: ${now} owed now, ${after} after`;
}

function buildFinanceView(data: FinanceData | null) {
  const permissions = data?.context.permissions ?? [];
  const canManageFinance = hasPermission(permissions, "finance.ledger.manage");
  const currency = resolveCurrency(data);
  const lastPeriodEnd = (data?.periods ?? [])
    .map((period) => period.periodEnd)
    .sort()
    .at(-1);
  const oneYearAhead = new Date();
  oneYearAhead.setUTCFullYear(oneYearAhead.getUTCFullYear() + 1);
  const coversNextYear =
    lastPeriodEnd !== undefined && new Date(lastPeriodEnd) > oneYearAhead;
  const openPeriods =
    data?.periods.filter((period) =>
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
          ? "All journals in the open accounting period are posted."
          : `${unpostedJournals} draft or pending journals must be posted before the period can be locked.`,
      label: "Journals to post before locking",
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
    accountOptions: [
      { label: "Choose account", value: "" },
      ...(data?.chartAccounts ?? [])
        .filter((account) => account.isPosting)
        .map((account) => ({
          label: `${account.code} - ${account.name}`,
          value: account.id,
        })),
    ],
    bankAccountOptions: [
      { label: "Choose bank account", value: "" },
      ...(data?.bankAccounts ?? [])
        .filter((account) => account.isActive)
        .map((account) => ({
          label: `${account.bankName ?? account.name} - ${account.currencyCode}`,
          value: account.id,
        })),
    ],
    bankMeta: `${data?.bankStatements.length ?? 0} statements`,
    canManageFinance,
    bankStatements: (data?.bankStatements ?? []).map((statement) => ({
      bank: statement.bankAccount.bankName ?? statement.bankAccount.name,
      closing:
        statement.closingBalanceMinor === null ||
        statement.closingBalanceMinor === undefined
          ? "-"
          : formatMoney(statement.closingBalanceMinor, statement.currencyCode),
      currencyCode: statement.currencyCode,
      id: statement.id,
      lines: String(statement.lines.length),
      reference: statement.reference,
      status: humanize(statement.status),
      unmatched: String(
        statement.lines.filter((line) => line.status !== "MATCHED").length,
      ),
      workLines: statement.lines
        .filter(
          (line) =>
            line.status !== "MATCHED" ||
            (line.matches ?? []).some((match) => match.status === "ACCEPTED"),
        )
        .map((line) => ({
          amount: `${formatMoney(
            line.amountMinor - line.matchedAmountMinor,
            statement.currencyCode,
          )}`,
          canSuggest:
            statement.status !== "CANCELLED" &&
            line.amountMinor > line.matchedAmountMinor,
          description:
            line.description ??
            line.externalReference ??
            formatDate(line.transactionDate),
          direction: line.direction === "INFLOW" ? "Money in" : "Money out",
          id: line.id,
          matches: (line.matches ?? [])
            .filter(
              (match) =>
                statement.status !== "CANCELLED" && match.status === "ACCEPTED",
            )
            .map((match) => ({
              amount: formatMoney(match.amountMinor, statement.currencyCode),
              id: match.id,
              matchedEntityType: match.matchedEntityType,
            })),
        })),
    })),
    payments: [
      ...(data?.salesPayments ?? []).map((payment) => ({
        ...paymentRow(payment, payment.customer.name, canManageFinance),
        balances: (payment.allocations ?? []).map(({ amountMinor, invoice }) =>
          balanceChange(invoice, amountMinor, payment.currencyCode),
        ),
        tone: "in" as const,
      })),
      ...(data?.supplierPayments ?? []).map((payment) => ({
        ...paymentRow(payment, payment.supplier.name, canManageFinance),
        balances: (payment.allocations ?? []).map(
          ({ amountMinor, supplierBill }) =>
            balanceChange(supplierBill, amountMinor, payment.currencyCode),
        ),
        tone: "out" as const,
      })),
    ].sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)),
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
    ledgerRows: (data?.journals ?? []).map((journal) => ({
      action:
        journal.status === "DRAFT" &&
        ["OPEN", "REOPENED"].includes(journal.period.status)
          ? ("post" as const)
          : journal.status === "POSTED" &&
              journal.journalType === "MANUAL" &&
              (journal.reversals?.length ?? 0) === 0
            ? ("reverse" as const)
            : undefined,
      amount: formatMoney(
        journal.lines.reduce((total, line) => total + line.debitMinor, 0),
        currency,
      ),
      journalId: journal.id,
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
        label: "Customer amounts due",
        note: `${data?.receivables.invoices.length ?? 0} open invoices`,
        value: formatCompactMoney(totalReceivables, currency),
      },
      {
        Icon: Banknote,
        danger: totalPayables > 0,
        label: "Supplier amounts owed",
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
    canAddPeriods: data !== null && (!lastPeriodEnd || !coversNextYear),
    lastPeriodEnd,
    openPeriodRows: (data?.periods ?? [])
      .filter((period) => ["OPEN", "REOPENED"].includes(period.status))
      .sort((left, right) => left.periodStart.localeCompare(right.periodStart))
      .map((period) => ({
        id: period.id,
        name: period.name,
        range: `${formatPeriodDate(period.periodStart)} - ${formatPeriodDate(period.periodEnd)}`,
      })),
    queue: [
      ...(data?.salesInvoices ?? [])
        .filter((invoice) => invoice.status === "DRAFT")
        .map((invoice) => ({
          action: "post-invoice" as const,
          actionLabel: "Post",
          amount: formatMoney(invoice.grandTotalMinor, invoice.currencyCode),
          amountMinor: invoice.grandTotalMinor,
          currencyCode: invoice.currencyCode,
          detail: `${humanize(invoice.status)} - due ${formatDate(invoice.dueDate)}`,
          href: `/orders/${invoice.salesOrder.id}`,
          id: invoice.id,
          partner: invoice.customer.name,
          reference: invoice.reference,
          type: "Customer invoice",
        })),
      ...(data?.salesInvoices ?? [])
        .filter(
          (invoice) =>
            invoice.status === "POSTED" && invoice.outstandingMinor > 0,
        )
        .map((invoice) => ({
          action: "record-customer-payment" as const,
          actionLabel: "Record payment",
          amount: formatMoney(invoice.outstandingMinor, invoice.currencyCode),
          amountMinor: invoice.outstandingMinor,
          currencyCode: invoice.currencyCode,
          detail: `${humanize(invoice.paymentStatus)} - due ${formatDate(invoice.dueDate)}`,
          href: `/orders/${invoice.salesOrder.id}`,
          id: invoice.id,
          partner: invoice.customer.name,
          reference: invoice.reference,
          type: "Customer payment",
        })),
      ...(data?.bills ?? [])
        .filter((bill) => bill.status === "DRAFT")
        .map((bill) => ({
          action: "post-bill" as const,
          actionLabel: "Post",
          amount: formatMoney(bill.grandTotalMinor, bill.currencyCode),
          amountMinor: bill.grandTotalMinor,
          currencyCode: bill.currencyCode,
          detail: `${humanize(bill.status)} - due ${formatDate(bill.dueDate)}`,
          href: `/purchases/${bill.purchaseOrder.id}`,
          id: bill.id,
          partner: bill.supplier.name,
          reference: bill.reference,
          type: "Supplier bill",
        })),
      ...(data?.bills ?? [])
        .filter((bill) => bill.status === "POSTED" && bill.outstandingMinor > 0)
        .map((bill) => ({
          action: "record-supplier-payment" as const,
          actionLabel: "Record payment",
          amount: formatMoney(bill.outstandingMinor, bill.currencyCode),
          amountMinor: bill.outstandingMinor,
          currencyCode: bill.currencyCode,
          detail: `${humanize(bill.paymentStatus)} - due ${formatDate(bill.dueDate)}`,
          href: `/purchases/${bill.purchaseOrder.id}`,
          id: bill.id,
          partner: bill.supplier.name,
          reference: bill.reference,
          type: "Supplier payment",
        })),
    ],
    receivableBuckets: agingBuckets(data?.receivables, currency),
    totalCredits: formatMoney(
      data?.trialBalance.totalCreditMinor ?? 0,
      currency,
    ),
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
          <span className="text-sm text-[var(--muted)]">
            Balances by due date
          </span>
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
  onJournalAction,
  onPaymentReverse,
  rows,
  running = false,
  title,
}: {
  onJournalAction?: (journalId: string, action: "post" | "reverse") => void;
  onPaymentReverse?: (paymentId: string) => void;
  rows: Array<{
    action?: "post" | "reverse";
    amount: string;
    canReverse?: boolean;
    journalId?: string;
    meta: string;
    note?: string;
    paymentId?: string;
    reference: string;
    tone: "in" | "out";
  }>;
  running?: boolean;
  title: string;
}) {
  return (
    <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <h2 className={`${displayFont} m-0 mb-4 text-[1.14rem] font-[520]`}>
        {title}
      </h2>
      {rows.length > 0 ? (
        <div
          tabIndex={0}
          role="region"
          aria-label={title}
          className="grid max-h-[640px] gap-2 overflow-y-auto p-1 focus-visible:outline-2"
        >
          {rows.map((row) => (
            <div
              className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 max-[560px]:grid-cols-[32px_minmax(0,1fr)] rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm"
              key={row.paymentId ?? `${row.reference}-${row.meta}`}
            >
              <span
                className={`inline-flex size-8 items-center justify-center rounded-full ${
                  row.tone === "in"
                    ? "bg-[rgb(0_123_95_/_9%)] text-[var(--green-dark)]"
                    : "bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]"
                }`}
              >
                {row.tone === "in" ? (
                  <ReceiptText size={16} aria-hidden="true" />
                ) : (
                  <Landmark size={16} aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 break-words">
                <strong className="block">{row.reference}</strong>
                <span className="block text-[var(--muted)]">{row.meta}</span>
                {row.note ? (
                  <span className="block text-[var(--amber-text)]">
                    {row.note}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 max-[560px]:col-start-2 max-[560px]:justify-between">
                <strong
                  className={
                    row.note ? "text-[var(--muted)] line-through" : undefined
                  }
                >
                  {row.amount}
                </strong>
                {row.canReverse && row.paymentId && onPaymentReverse ? (
                  <button
                    aria-label={`Reverse payment ${row.reference}`}
                    className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                    disabled={running}
                    onClick={() => onPaymentReverse(row.paymentId!)}
                    type="button"
                  >
                    Reverse
                  </button>
                ) : null}
                {row.action && row.journalId && onJournalAction ? (
                  <button
                    className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                    disabled={running}
                    onClick={() => onJournalAction(row.journalId!, row.action!)}
                    type="button"
                  >
                    {row.action === "post" ? "Post" : "Reverse"}
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState message="Accounting and payment activity will appear after posting starts." />
      )}
    </article>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[10px] bg-[rgb(16_20_15_/_4%)] p-3">
      <span className="block text-xs font-bold text-[var(--muted)]">
        {label}
      </span>
      <strong className="mt-1 block">{value}</strong>
    </div>
  );
}

const financeFieldHelp: Record<string, string> = {
  "Period name":
    "A name such as January 2027, used to identify this accounting period.",
  "Debit account":
    "The account to debit for this adjustment. Choose accounts according to your accounting policy.",
  "Credit account": "The account to credit for the same amount.",
  "Journal description": "Explain why this adjustment is needed.",
  "Bank account":
    "The business bank account this payment or statement belongs to.",
  "Opening balance": "The balance shown at the start of the bank statement.",
  "Closing balance": "The balance shown at the end of the bank statement.",
  "Transaction amount":
    "Enter a positive amount and choose whether it is money in or money out.",
  "Bank transaction reference (optional)":
    "The identifier shown by your bank for this transaction.",
  "Period start": "The first date covered by this bank statement.",
  "Period end": "The last date covered by this bank statement.",
};

function FormField({
  label,
  onChange,
  type = "text",
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  type?: "date" | "number" | "text";
  value: string;
}) {
  return (
    <label className="grid min-w-0 content-start gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      <input
        className="min-h-10 w-full min-w-0 rounded-[10px] border border-[var(--field-border)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)]"
        onChange={(event) => onChange(event.target.value)}
        step={type === "number" ? "0.01" : undefined}
        type={type}
        value={value}
      />
      {financeFieldHelp[label] && (
        <span className="text-xs leading-relaxed text-[var(--muted)]">
          {financeFieldHelp[label]}
        </span>
      )}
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
    <label className="grid min-w-0 content-start gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      <select
        className="min-h-10 w-full min-w-0 rounded-[10px] border border-[var(--field-border)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)]"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {financeFieldHelp[label] && (
        <span className="text-xs leading-relaxed text-[var(--muted)]">
          {financeFieldHelp[label]}
        </span>
      )}
    </label>
  );
}

function Notice({ message }: { message: string }) {
  return <AppNotice message={message} tone="error" />;
}

function EmptyState({ message }: { message: string }) {
  return <AppEmptyState message={message} />;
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
          : "bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]"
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
    review: "bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-bold ${styles[severity]}`}
    >
      {state}
    </span>
  );
}

async function loadFinance(accessToken: string): Promise<FinanceData> {
  const [
    context,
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
    chartAccounts,
    bankAccounts,
  ] = await Promise.all([
    ordraApi.me(accessToken),
    ordraApi.accountingPeriods(accessToken),
    ordraApi.financeJournals(accessToken),
    ordraApi.trialBalance(accessToken),
    ordraApi.bankStatements(accessToken),
    ordraApi.salesReceivablesAging(accessToken),
    ordraApi.payablesAging(accessToken),
    ordraApi.salesInvoices(accessToken),
    ordraApi.supplierBills(accessToken),
    ordraApi.salesPayments(accessToken),
    ordraApi.supplierPayments(accessToken),
    ordraApi.usageSummary(accessToken),
    ordraApi.masterDataChartAccounts(accessToken),
    ordraApi.masterDataBankAccounts(accessToken),
  ]);

  return {
    bankAccounts,
    bankStatements,
    bills,
    chartAccounts,
    context,
    journals,
    payables,
    periods,
    receivables,
    salesInvoices,
    salesPayments,
    supplierPayments,
    trialBalance,
    usage,
  };
}

function canManageFinance(data: FinanceData | null) {
  return hasPermission(
    data?.context.permissions ?? [],
    "finance.ledger.manage",
  );
}

function hasPermission(permissions: string[], permission: string) {
  return permissions.includes(permission);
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
    weight: barWidth(item.value, max),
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

function moneyToMinor(value: string) {
  return Math.round(Number(value) * 100);
}

function optionalMoneyToMinor(value: string) {
  return value.trim() ? moneyToMinor(value) : undefined;
}

// Period dates have no time zone, so everyone sees the same day.
function formatPeriodDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  }).format(new Date(value));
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

function suggestedJournalReference() {
  const stamp = new Date();
  const date = stamp.toISOString().slice(2, 10).replaceAll("-", "");
  const time =
    String(stamp.getHours()).padStart(2, "0") +
    String(stamp.getMinutes()).padStart(2, "0");
  return `MJ-${date}-${time}`;
}

function suggestedReversalReference() {
  const stamp = new Date();
  const date = stamp.toISOString().slice(2, 10).replaceAll("-", "");
  const time =
    String(stamp.getHours()).padStart(2, "0") +
    String(stamp.getMinutes()).padStart(2, "0");
  return `REV-${date}-${time}`;
}

function suggestedBankStatementReference() {
  const stamp = new Date();
  const date = stamp.toISOString().slice(2, 10).replaceAll("-", "");
  const time =
    String(stamp.getHours()).padStart(2, "0") +
    String(stamp.getMinutes()).padStart(2, "0");
  return `BST-${date}-${time}`;
}

function suggestedPaymentReference(sourceReference: string) {
  const stamp = new Date();
  const date = stamp.toISOString().slice(2, 10).replaceAll("-", "");
  const time =
    String(stamp.getHours()).padStart(2, "0") +
    String(stamp.getMinutes()).padStart(2, "0");
  return `PAY-${sourceReference.replace(/[^a-zA-Z0-9]/g, "").slice(-8)}-${date}-${time}`;
}

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    return error.message;
  }

  return fallback;
}
