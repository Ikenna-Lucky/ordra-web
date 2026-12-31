"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Edit3,
  FileText,
  PackageCheck,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  Truck,
  UserRound,
  Warehouse,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { useConfirmationDialog } from "@/components/app/confirmation-dialog";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import { useWorkflowRefresh } from "@/components/app/workflow-refresh";
import { Panel } from "@/components/app/panel";
import {
  CurrentUserContext,
  SalesFulfilmentExceptions,
  SalesInvoice,
  SalesOrder,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";
import {
  failureFeedback,
  successFeedback,
  warningFeedback,
  type Feedback,
} from "@/lib/feedback";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type LoadState = "loading" | "ready" | "signed-out" | "error";
type ActionState = "idle" | "running" | "success" | "error";
type DetailData = {
  context: CurrentUserContext;
  exceptions: SalesFulfilmentExceptions;
  invoices: SalesInvoice[];
  order: SalesOrder;
};

export default function OrderDetailPage() {
  const { confirm, confirmationDialog } = useConfirmationDialog();
  const workflow = useWorkflowRefresh();
  const params = useParams<{ orderId: string }>();
  const orderId = params.orderId;
  const [data, setData] = useState<DetailData | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [actionState, setActionState] = useState<ActionState>("idle");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [decisionNote, setDecisionNote] = useState("");

  const loadOrder = useCallback(
    async (afterAction = false) => {
      const session = readSession();

      if (!session) {
        setLoadState("signed-out");
        return false;
      }

      try {
        const [context, nextOrder, invoices, exceptions] = await Promise.all([
          ordraApi.me(session.accessToken),
          ordraApi.salesOrder(session.accessToken, orderId),
          ordraApi.salesInvoices(session.accessToken),
          ordraApi.salesFulfilmentExceptions(session.accessToken),
        ]);
        setData({ context, exceptions, invoices, order: nextOrder });
        setLoadState("ready");
        return true;
      } catch {
        if (!afterAction) setLoadState("error");
        return false;
      }
    },
    [orderId],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadOrder());
  }, [loadOrder]);

  const view = useMemo(() => buildOrderView(data), [data]);

  async function runAction(
    label: string,
    action: (accessToken: string, note?: string) => Promise<unknown>,
    confirmation?: string,
    doneMessage = `${label} completed.`,
  ) {
    const session = readSession();

    if (!session) {
      setActionState("error");
      setFeedback(warningFeedback("Sign in before changing this order."));
      return;
    }

    let submittedNote = decisionNote;
    if (
      confirmation &&
      !(await confirm({
        confirmLabel: label,
        description: confirmation,
        decisionNote: ["Approve", "Return", "Reject"].includes(label)
          ? {
              initialValue: decisionNote,
              onChange: (value) => {
                submittedNote = value;
                setDecisionNote(value);
              },
            }
          : undefined,
        title: `${label} order`,
        tone: label === "Reject" ? "danger" : "default",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setActionState("running");
    setFeedback(null);

    try {
      await action(session.accessToken, submittedNote.trim() || undefined);
      if (["Approve", "Return", "Reject"].includes(label)) setDecisionNote("");
      await workflow.refresh(() => loadOrder(true));
      setActionState("success");
      setFeedback(successFeedback(doneMessage));
    } catch (error) {
      setActionState("error");
      setFeedback(failureFeedback(error, `${label} could not be completed.`));
    } finally {
      workflow.finish();
    }
  }

  async function cancelOrder() {
    const { doneMessage, needsReason, ...dialog } = view.cancelDialog;
    let reason = "";
    const confirmed = await confirm({
      ...dialog,
      dismissLabel: "Keep order",
      decisionNote: needsReason
        ? {
            hint: "Saved on the order.",
            initialValue: "",
            label: "Reason",
            onChange: (value) => {
              reason = value;
            },
            required: true,
          }
        : undefined,
      tone: "danger",
    });
    if (!confirmed) return;

    await runAction(
      dialog.confirmLabel,
      (accessToken) =>
        ordraApi.cancelSalesOrder(accessToken, orderId, {
          reason: reason.trim() || undefined,
        }),
      undefined,
      doneMessage,
    );
  }

  if (loadState === "loading") {
    return (
      <AppShell active="orders">
        {confirmationDialog}
        <WorkspaceLoadingState label="Loading sales order" />
      </AppShell>
    );
  }

  return (
    <AppShell active="orders">
      {confirmationDialog}
      {loadState === "error" ? (
        <AppNotice
          message="This order could not be loaded from the backend."
          tone="error"
        />
      ) : null}

      {loadState === "signed-out" ? (
        <AppNotice message="Sign in to view and work this order." />
      ) : null}

      {feedback ? <AppNotice {...feedback} /> : null}
      {workflow.notice}

      <section className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-6 shadow-[0_12px_35px_rgb(37_32_20_/_5%)] max-[900px]:grid-cols-1">
        <div>
          <Link
            className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)] no-underline"
            href="/orders"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Orders
          </Link>
          <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
            Sales order
          </p>
          <h1
            className={`${displayFont} mt-3 mb-0 max-w-[860px] text-[2.85rem] font-[390] leading-[1.05] tracking-0 max-[760px]:text-[2.2rem]`}
          >
            {view.reference}
          </h1>
          <p className="mt-3 mb-0 max-w-[780px] text-[1.02rem] leading-[1.55] text-[var(--muted)]">
            {view.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          {view.canEdit ? (
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[rgb(16_20_15_/_12%)] bg-[#fffdf7] px-4 text-sm font-semibold text-[var(--green-dark)] no-underline shadow-[0_14px_35px_rgb(0_87_67_/_10%)]"
              href={`/orders/new?edit=${orderId}`}
            >
              <Edit3 size={16} aria-hidden="true" />
              Edit draft
            </Link>
          ) : null}
          {view.canSubmit ? (
            <ActionButton
              disabled={workflow.blocked || actionState === "running"}
              icon={ArrowRight}
              label="Submit"
              onClick={() =>
                runAction("Submit", (accessToken) =>
                  ordraApi.submitSalesOrder(accessToken, orderId),
                )
              }
            />
          ) : null}
          {view.canCancel ? (
            <ActionButton
              disabled={workflow.blocked || actionState === "running"}
              icon={Ban}
              label={view.cancelDialog.confirmLabel}
              tone="warning"
              onClick={() => void cancelOrder()}
            />
          ) : null}
          {view.canApprove ? (
            <ActionButton
              disabled={workflow.blocked || actionState === "running"}
              icon={ShieldCheck}
              label="Approve"
              onClick={() =>
                runAction(
                  "Approve",
                  (accessToken, note) =>
                    ordraApi.approveSalesOrder(accessToken, orderId, {
                      decisionNote: note,
                    }),
                  `Approve ${view.reference}? Stock reservation and dispatch can follow after this.`,
                )
              }
            />
          ) : null}
          {view.canReturn ? (
            <ActionButton
              disabled={workflow.blocked || actionState === "running"}
              icon={RotateCcw}
              label="Return"
              tone="secondary"
              onClick={() =>
                runAction(
                  "Return",
                  (accessToken, note) =>
                    ordraApi.returnSalesOrder(accessToken, orderId, {
                      decisionNote: note,
                    }),
                  `Return ${view.reference} for changes? The draft owner will need to revise it.`,
                )
              }
            />
          ) : null}
          {view.canReject ? (
            <ActionButton
              disabled={workflow.blocked || actionState === "running"}
              icon={Ban}
              label="Reject"
              tone="warning"
              onClick={() =>
                runAction(
                  "Reject",
                  (accessToken, note) =>
                    ordraApi.rejectSalesOrder(accessToken, orderId, {
                      decisionNote: note,
                    }),
                  `Reject ${view.reference}? This records a negative approval decision.`,
                )
              }
            />
          ) : null}
          {view.canReserve ? (
            <ActionButton
              disabled={workflow.blocked || actionState === "running"}
              icon={PackageCheck}
              label="Reserve"
              onClick={() =>
                runAction(
                  "Reserve stock",
                  (accessToken) =>
                    ordraApi.reserveSalesOrder(accessToken, orderId),
                  `Reserve stock for ${view.reference}? Available inventory will be committed to this order.`,
                )
              }
            />
          ) : null}
          {view.canDispatch ? (
            <ActionButton
              disabled={workflow.blocked || actionState === "running"}
              icon={Truck}
              label="Dispatch"
              onClick={() =>
                runAction(
                  "Dispatch",
                  (accessToken) =>
                    ordraApi.dispatchSalesOrder(accessToken, orderId, {
                      note: "Dispatched from Ordra workspace.",
                      reference: suggestedDispatchReference(view.reference),
                    }),
                  `Dispatch ${view.reference}? This posts stock movement out of the warehouse.`,
                )
              }
            />
          ) : null}
          {view.canGenerateInvoice ? (
            <ActionButton
              disabled={workflow.blocked || actionState === "running"}
              icon={ReceiptText}
              label="Generate invoice"
              onClick={() =>
                runAction(
                  "Generate invoice",
                  (accessToken) =>
                    ordraApi.generateInvoiceFromDispatch(
                      accessToken,
                      view.dispatchToInvoiceId,
                      {},
                    ),
                  `Generate an invoice for ${view.reference}? Finance will own posting and payment after this.`,
                )
              }
            />
          ) : null}
        </div>
      </section>

      <section className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[680px]:grid-cols-1">
        {view.metrics.map(({ label, tone, value }) => (
          <article
            className={`rounded-[14px] border p-5 shadow-[0_12px_32px_rgb(37_32_20_/_5%)] ${
              tone === "warning"
                ? "border-[rgb(185_108_0_/_16%)] bg-[#f4ead8]"
                : "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1]"
            }`}
            key={label}
          >
            <p className="m-0 text-sm font-semibold text-[var(--muted)]">
              {label}
            </p>
            <strong className="mt-2 block text-[1.65rem] leading-tight text-[var(--ink)]">
              {value}
            </strong>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-[minmax(0,1fr)_minmax(330px,0.38fr)] gap-4 max-[1120px]:grid-cols-1">
        <Panel
          title="Order lines"
          meta={
            view.lines.length === 1 ? "1 line" : `${view.lines.length} lines`
          }
        >
          {view.lines.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-y border-[rgb(16_20_15_/_10%)] whitespace-nowrap text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
                      <th className="py-3 pr-4">Product</th>
                      <th className="py-3 pr-4">Ordered</th>
                      <th className="py-3 pr-4">Reserved</th>
                      <th className="py-3 pr-4">Dispatched</th>
                      {view.hasCancelledLines ? (
                        <th className="py-3 pr-4">Cancelled</th>
                      ) : null}
                      <th className="py-3 pr-4">Unit price</th>
                      <th className="py-3 pr-4">Tax</th>
                      <th className="py-3 pr-4">Line total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.lines.map((line) => (
                      <tr
                        className="border-b border-[rgb(16_20_15_/_8%)]"
                        key={line.id}
                      >
                        <td className="py-4 pr-4">
                          <strong className="block text-[var(--ink)]">
                            {line.productName}
                          </strong>
                          <span className="text-[var(--muted)]">
                            {line.sku}
                          </span>
                        </td>
                        <td className="py-4 pr-4 font-bold">{line.ordered}</td>
                        <td className="py-4 pr-4 font-bold">{line.reserved}</td>
                        <td className="py-4 pr-4 font-bold">
                          {line.dispatched}
                        </td>
                        {view.hasCancelledLines ? (
                          <td className="py-4 pr-4 font-bold">
                            {line.cancelled}
                          </td>
                        ) : null}
                        <td className="py-4 pr-4 font-bold">
                          {line.unitPrice}
                        </td>
                        <td className="py-4 pr-4 font-bold">{line.tax}</td>
                        <td className="py-4 pr-4 font-bold">{line.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <dl className="mt-4 mb-0 ml-auto grid w-fit grid-cols-[auto_auto] gap-x-6 gap-y-2 text-sm">
                {view.totals.map((row) => (
                  <Fragment key={row.label}>
                    <dt className="text-[var(--muted)]">{row.label}</dt>
                    <dd className="m-0 text-right font-bold">{row.value}</dd>
                  </Fragment>
                ))}
              </dl>
            </>
          ) : (
            <EmptyState message="No lines found for this order." />
          )}
        </Panel>

        <div className="grid gap-4">
          <Panel title="Order context" meta={view.statusLabel}>
            <div className="grid gap-4">
              {view.context.map(({ Icon, label, value }) => (
                <div
                  className="grid grid-cols-[38px_1fr] items-center gap-3"
                  key={label}
                >
                  <span className="inline-flex size-9 items-center justify-center rounded-2xl bg-[rgb(0_123_95_/_8%)] text-[var(--green)]">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 break-words">
                    <span className="block text-xs font-black uppercase tracking-[0.08em] text-[var(--muted)]">
                      {label}
                    </span>
                    <strong className="block text-sm">{value}</strong>
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Approval trail" meta="Audit">
            {view.approvalEvents.length > 0 ? (
              <div className="grid gap-4">
                {view.approvalEvents.map((event) => (
                  <div
                    className="grid grid-cols-[12px_1fr] gap-3"
                    key={event.id}
                  >
                    <span className="mt-2 size-2.5 rounded-full bg-[var(--green)]" />
                    <div>
                      <strong className="block text-sm">
                        {event.decision}
                      </strong>
                      <span className="text-sm text-[var(--muted)]">
                        {event.note}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState message="Approval decisions will appear here." />
            )}
          </Panel>
        </div>
      </section>

      <section className="grid grid-cols-[minmax(0,1fr)_minmax(330px,0.38fr)] gap-4 pb-4 max-[1120px]:grid-cols-1">
        <Panel title="Invoices and payments" meta={view.invoiceMeta}>
          {view.invoices.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-y border-[rgb(16_20_15_/_10%)] text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
                    <th className="py-3 pr-4">Invoice</th>
                    <th className="py-3 pr-4">Dispatch</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Payment</th>
                    <th className="py-3 pr-4">Outstanding</th>
                    <th className="py-3 pr-4">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {view.invoices.map((invoice) => (
                    <tr
                      className="border-b border-[rgb(16_20_15_/_8%)]"
                      key={invoice.id}
                    >
                      <td className="py-4 pr-4">
                        <strong className="block text-[var(--ink)]">
                          {invoice.reference}
                        </strong>
                        <span className="text-[var(--muted)]">
                          Due {invoice.dueDate}
                        </span>
                      </td>
                      <td className="py-4 pr-4 text-[var(--muted)]">
                        {invoice.dispatchReference}
                      </td>
                      <td className="py-4 pr-4 font-bold">{invoice.status}</td>
                      <td className="py-4 pr-4 font-bold">
                        {invoice.paymentStatus}
                      </td>
                      <td className="py-4 pr-4 font-bold">
                        {invoice.outstanding}
                      </td>
                      <td className="py-4 pr-4 font-bold">{invoice.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState message="Generate an invoice after a dispatch is posted." />
          )}
        </Panel>

        <Panel title="Finance next step" meta={view.financeMeta} tone="warm">
          <div className="grid gap-4">
            {view.financeSteps.map((step) => (
              <div className="grid grid-cols-[12px_1fr] gap-3" key={step.title}>
                <span
                  className={`mt-2 size-2.5 rounded-full ${
                    step.active
                      ? "bg-[var(--green)]"
                      : "bg-[rgb(16_20_15_/_22%)]"
                  }`}
                />
                <div>
                  <strong className="block text-sm">{step.title}</strong>
                  <span className="text-sm text-[var(--muted)]">
                    {step.detail}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </section>
    </AppShell>
  );
}

function ActionButton({
  disabled,
  icon: Icon,
  label,
  onClick,
  tone = "primary",
}: {
  disabled: boolean;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  tone?: "primary" | "secondary" | "warning";
}) {
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold shadow-[0_14px_35px_rgb(0_87_67_/_16%)] disabled:cursor-not-allowed disabled:opacity-60 ${
        tone === "warning"
          ? "border border-[rgb(185_108_0_/_20%)] bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]"
          : tone === "secondary"
            ? "border border-[rgb(16_20_15_/_12%)] bg-[#fffdf7] text-[var(--green-dark)]"
            : "bg-[var(--green-dark)] text-white"
      }`}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={16} aria-hidden="true" />
      {label}
    </button>
  );
}

function EmptyState({ message }: { message: string }) {
  return <AppEmptyState message={message} />;
}

function buildOrderView(data: DetailData | null) {
  const order = data?.order ?? null;
  const permissions = data?.context.permissions ?? [];
  const canApproveOrders = hasPermission(permissions, "sales.orders.approve");
  const canManageFinance = hasPermission(permissions, "finance.ledger.manage");
  const canManageInventory = hasPermission(permissions, "inventory.manage");
  const canManageOrders = hasPermission(permissions, "sales.orders.manage");
  const currency = order?.currencyCode ?? "USD";
  const lines = order?.lines ?? [];
  const partSent = lines.some((line) => Number(line.dispatchedQty) > 0);
  const notSent = lines
    .map((line) => ({
      name: line.product.name,
      quantity:
        Number(line.orderedQty) -
        Number(line.dispatchedQty) -
        Number(line.cancelledQty),
      unit: line.unit.code,
    }))
    .filter((line) => line.quantity > 0);
  const isApproved = ["APPROVED", "PARTIALLY_FULFILLED"].includes(
    order?.status ?? "",
  );
  const approvalEvents = order?.approvalEvents ?? [];
  const invoicesForOrder =
    data?.invoices.filter((invoice) => invoice.salesOrder.id === order?.id) ??
    [];
  const shippedNotInvoiced =
    data?.exceptions.shippedNotInvoiced.find(
      (dispatch) => dispatch.orderReference === order?.reference,
    ) ?? null;
  const invoiceToPost =
    invoicesForOrder.find((invoice) => invoice.status === "DRAFT") ?? null;
  const invoiceToPay =
    invoicesForOrder.find(
      (invoice) => invoice.status === "POSTED" && invoice.outstandingMinor > 0,
    ) ?? null;

  return {
    approvalEvents: approvalEvents.map((event) => ({
      decision: humanize(event.decision),
      id: event.id,
      note:
        event.decisionNote ??
        event.decidedByUser?.displayName ??
        event.decidedByUser?.email ??
        "Decision recorded",
    })),
    canApprove:
      canApproveOrders &&
      order?.status === "AWAITING_APPROVAL" &&
      order?.approvalStatus === "PENDING",
    canCancel:
      canManageOrders &&
      (isApproved ||
        order?.status === "DRAFT" ||
        order?.status === "AWAITING_APPROVAL"),
    cancelDialog: {
      confirmLabel: partSent ? "Cancel the rest" : "Cancel order",
      description: isApproved
        ? `This will not be sent, and any stock reserved for it becomes free again.${partSent ? " What was already sent and invoiced stays." : ""}`
        : "This order will stop here. It cannot be opened again.",
      details: isApproved
        ? notSent.map(
            (line) =>
              `${line.name}: ${formatQuantity(line.quantity)} ${line.unit} not sent`,
          )
        : [],
      doneMessage: partSent ? "The rest was cancelled." : "Order cancelled.",
      needsReason: isApproved,
      title: partSent
        ? `Cancel the rest of ${order?.reference}?`
        : `Cancel ${order?.reference}?`,
    },
    canDispatch:
      canManageInventory &&
      order?.reservationStatus === "RESERVED" &&
      (order?.status === "APPROVED" || order?.status === "PARTIALLY_FULFILLED"),
    canEdit: canManageOrders && order?.status === "DRAFT",
    canReject:
      canApproveOrders &&
      order?.status === "AWAITING_APPROVAL" &&
      order?.approvalStatus === "PENDING",
    canReserve:
      canManageInventory &&
      order?.status === "APPROVED" &&
      (order?.reservationStatus === "NOT_RESERVED" ||
        order?.reservationStatus === "SHORTAGE"),
    canReturn:
      canApproveOrders &&
      order?.status === "AWAITING_APPROVAL" &&
      order?.approvalStatus === "PENDING",
    canSubmit: canManageOrders && order?.status === "DRAFT",
    canGenerateInvoice: canManageFinance && Boolean(shippedNotInvoiced),
    context: [
      {
        Icon: UserRound,
        label: "Customer",
        value: order?.customer.name ?? "Waiting for data",
      },
      {
        Icon: Warehouse,
        label: "Warehouse",
        value: order?.warehouse.name ?? "Waiting for data",
      },
      {
        Icon: FileText,
        label: "Branch",
        value: order?.branch.name ?? "Waiting for data",
      },
      {
        Icon: CheckCircle2,
        label: "Created by",
        value:
          order?.createdByUser?.displayName ??
          order?.createdByUser?.email ??
          "Workspace user",
      },
      ...(order?.cancelledAt
        ? [
            {
              Icon: Ban,
              label: partSent ? "Rest cancelled" : "Cancelled",
              value: [formatDate(order.cancelledAt), order.cancelReason]
                .filter(Boolean)
                .join(" - "),
            },
          ]
        : []),
    ],
    hasCancelledLines: lines.some((line) => Number(line.cancelledQty) > 0),
    dispatchToInvoiceId: shippedNotInvoiced?.dispatchId ?? "",
    financeMeta:
      shippedNotInvoiced || invoiceToPost || invoiceToPay
        ? "Action ready"
        : "Clear",
    financeSteps: [
      {
        active: Boolean(shippedNotInvoiced),
        detail: shippedNotInvoiced
          ? `${shippedNotInvoiced.reference} is dispatched but not invoiced`
          : "No uninvoiced dispatch for this order",
        title: "Generate invoice",
      },
      {
        active: Boolean(invoiceToPost),
        detail: invoiceToPost
          ? `${invoiceToPost.reference} is still draft`
          : "No draft invoice waiting to post",
        title: "Post receivable",
      },
      {
        active: Boolean(invoiceToPay),
        detail: invoiceToPay
          ? `${formatMoney(invoiceToPay.outstandingMinor, invoiceToPay.currencyCode)} outstanding`
          : "No posted invoice awaiting payment",
        title: "Record payment",
      },
    ],
    invoices: invoicesForOrder.map((invoice) => ({
      dispatchReference: invoice.dispatch.reference,
      dueDate: formatDate(invoice.dueDate),
      id: invoice.id,
      outstanding: formatMoney(invoice.outstandingMinor, invoice.currencyCode),
      paymentStatus: humanize(invoice.paymentStatus),
      reference: invoice.reference,
      status: humanize(invoice.status),
      total: formatMoney(invoice.grandTotalMinor, invoice.currencyCode),
    })),
    invoiceMeta:
      invoicesForOrder.length === 1
        ? "1 invoice"
        : `${invoicesForOrder.length} invoices`,
    lines: lines.map((line) => ({
      cancelled: formatQuantity(line.cancelledQty),
      dispatched: formatQuantity(line.dispatchedQty),
      id: line.id,
      ordered: `${formatQuantity(line.orderedQty)} ${line.unit.code}`,
      productName: line.product.name,
      reserved: formatQuantity(line.reservedQty),
      sku: line.product.sku,
      tax: formatMoney(line.taxTotalMinor, currency),
      total: formatMoney(line.lineTotalMinor, currency),
      unitPrice: formatMoney(line.unitPriceMinor, currency),
    })),
    totals: [
      {
        label: "Subtotal",
        value: formatMoney(order?.subtotalMinor ?? 0, currency),
      },
      { label: "Tax", value: formatMoney(order?.taxTotalMinor ?? 0, currency) },
      {
        label: "Total",
        value: formatMoney(order?.grandTotalMinor ?? 0, currency),
      },
    ],
    metrics: [
      {
        label: "Status",
        tone: statusTone(order?.status),
        value: order ? humanize(order.status) : "Loading",
      },
      {
        label: "Approval",
        tone: statusTone(order?.approvalStatus),
        value: order ? humanize(order.approvalStatus) : "Loading",
      },
      {
        label: "Reservation",
        tone: statusTone(order?.reservationStatus),
        value: order ? humanize(order.reservationStatus) : "Loading",
      },
      {
        label: "Order total",
        tone: "normal",
        value: formatMoney(order?.grandTotalMinor ?? 0, currency),
      },
    ],
    reference: order?.reference ?? "Loading order",
    statusLabel: order ? humanize(order.status) : "Loading",
    subtitle: order
      ? `${order.customer.name} - ${order.warehouse.name} - ${formatMoney(order.grandTotalMinor, currency)}`
      : "Loading order details from the backend.",
  };
}

function statusTone(value: string | undefined) {
  if (!value) {
    return "normal";
  }

  if (
    ["PENDING", "SHORTAGE", "AWAITING_APPROVAL", "PARTIALLY_RESERVED"].includes(
      value,
    )
  ) {
    return "warning";
  }

  return "normal";
}

function suggestedDispatchReference(orderReference: string) {
  const suffix = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  return `DSP-${orderReference.replace(/^SO-/, "")}-${suffix}`.slice(0, 80);
}

function hasPermission(permissions: string[], permission: string) {
  return permissions.includes(permission);
}

function humanize(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatQuantity(value: number | string) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function formatMoney(valueMinor: number, currencyCode: string) {
  return new Intl.NumberFormat("en", {
    currency: currencyCode,
    trailingZeroDisplay: "stripIfInteger",
    style: "currency",
  }).format(valueMinor / 100);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}
