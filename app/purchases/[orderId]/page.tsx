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
  Landmark,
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
  PurchaseOrder,
  SupplierBill,
  SupplierPayment,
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
  bills: SupplierBill[];
  context: CurrentUserContext;
  order: PurchaseOrder;
  payments: SupplierPayment[];
};

export default function PurchaseOrderDetailPage() {
  const { confirm, confirmationDialog } = useConfirmationDialog();
  const workflow = useWorkflowRefresh();
  const params = useParams<{ orderId: string }>();
  const orderId = params.orderId;
  const [data, setData] = useState<DetailData | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [actionState, setActionState] = useState<ActionState>("idle");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptQuantities, setReceiptQuantities] = useState<
    Record<string, string>
  >({});
  const [receiptReference, setReceiptReference] = useState("");
  const [receiptNote, setReceiptNote] = useState("");

  const loadOrder = useCallback(
    async (afterAction = false) => {
      const session = readSession();

      if (!session) {
        setLoadState("signed-out");
        return false;
      }

      try {
        const [context, order, bills, payments] = await Promise.all([
          ordraApi.me(session.accessToken),
          ordraApi.purchaseOrder(session.accessToken, orderId),
          ordraApi.supplierBills(session.accessToken),
          ordraApi.supplierPayments(session.accessToken),
        ]);
        setData({ bills, context, order, payments });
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

  const view = useMemo(() => buildPurchaseOrderView(data), [data]);

  async function receiveSelectedStock() {
    if (!view.canReceive || workflow.blocked) return;
    const lines = view.receiveLines.map((line) => ({
      purchaseOrderLineId: line.purchaseOrderLineId,
      receivedQty: Number(receiptQuantities[line.purchaseOrderLineId] || 0),
    }));
    if (
      !receiptReference.trim() ||
      lines.some(
        (line, index) =>
          !Number.isFinite(line.receivedQty) ||
          line.receivedQty < 0 ||
          (line.receivedQty > 0 && line.receivedQty < 0.000001) ||
          line.receivedQty >
            Math.min(999999999, view.receiveLines[index].receivedQty),
      ) ||
      !lines.some((line) => line.receivedQty > 0)
    ) {
      setFeedback(
        warningFeedback(
          "Enter a receipt reference and at least one quantity within the remaining amount. Leave quantities blank or zero for products that have not arrived.",
        ),
      );
      return;
    }
    const selectedLines = lines.filter((line) => line.receivedQty > 0);
    const summary = selectedLines
      .map((line) => {
        const product = data?.order.lines.find(
          (item) => item.id === line.purchaseOrderLineId,
        );
        return `${product?.product.sku}: ${line.receivedQty} ${product?.unit.code}`;
      })
      .join("; ");
    await runAction(
      "Receive",
      async (accessToken) => {
        await ordraApi.receivePurchaseOrder(accessToken, orderId, {
          reference: receiptReference.trim(),
          note: receiptNote.trim() || undefined,
          lines: selectedLines,
        });
        setReceiptOpen(false);
        setReceiptQuantities({});
        setReceiptNote("");
      },
      `Receive ${receiptReference.trim()} for ${view.reference}? ${summary}. Inventory will increase by these quantities.`,
    );
  }

  async function runAction(
    label: string,
    action: (accessToken: string, note?: string) => Promise<unknown>,
    confirmation?: string,
    doneMessage = `${label} completed.`,
  ) {
    const session = readSession();

    if (!session) {
      setActionState("error");
      setFeedback(
        warningFeedback("Sign in before changing this purchase order."),
      );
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
        title: `${label} purchase order`,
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
        ordraApi.cancelPurchaseOrder(accessToken, orderId, {
          reason: reason.trim() || undefined,
        }),
      undefined,
      doneMessage,
    );
  }

  if (loadState === "loading") {
    return (
      <AppShell active="purchases">
        {confirmationDialog}
        <WorkspaceLoadingState label="Loading purchase order" />
      </AppShell>
    );
  }

  return (
    <AppShell active="purchases">
      {confirmationDialog}
      {loadState === "error" ? (
        <AppNotice
          message="We couldn’t load this purchase order. Please refresh to try again."
          tone="error"
        />
      ) : null}

      {feedback ? <AppNotice {...feedback} /> : null}
      {workflow.notice}

      <section className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-6 shadow-[0_12px_35px_rgb(37_32_20_/_5%)] max-[900px]:grid-cols-1">
        <div>
          <Link
            className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)] no-underline"
            href="/purchases"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Purchases
          </Link>
          <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
            Purchase order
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
              href={`/purchases/new?edit=${orderId}`}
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
                  ordraApi.submitPurchaseOrder(accessToken, orderId),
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
                    ordraApi.approvePurchaseOrder(accessToken, orderId, {
                      decisionNote: note,
                    }),
                  `Approve ${view.reference}? The warehouse team can then record goods received.`,
                )
              }
            />
          ) : null}
          {view.canReturn ? (
            <ActionButton
              disabled={workflow.blocked || actionState === "running"}
              icon={RotateCcw}
              label="Send back for changes"
              tone="secondary"
              onClick={() =>
                runAction(
                  "Return",
                  (accessToken, note) =>
                    ordraApi.returnPurchaseOrder(accessToken, orderId, {
                      decisionNote: note,
                    }),
                  `Return ${view.reference} for changes? The buyer will need to revise it.`,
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
                    ordraApi.rejectPurchaseOrder(accessToken, orderId, {
                      decisionNote: note,
                    }),
                  `Reject ${view.reference}? The order will be marked as rejected.`,
                )
              }
            />
          ) : null}
          {view.canReceive ? (
            <ActionButton
              disabled={workflow.blocked || actionState === "running"}
              icon={Truck}
              label="Receive goods"
              onClick={() => {
                if (!receiptOpen)
                  setReceiptReference(
                    suggestedReceiptReference(view.reference),
                  );
                setReceiptOpen(true);
              }}
            />
          ) : null}
          {view.canGenerateBill ? (
            <ActionButton
              disabled={workflow.blocked || actionState === "running"}
              icon={ReceiptText}
              label="Create supplier bill"
              onClick={() =>
                runAction(
                  "Generate bill",
                  (accessToken) =>
                    ordraApi.generateSupplierBillFromReceipt(
                      accessToken,
                      view.receiptToBillId,
                      {},
                    ),
                  `Generate a supplier bill for ${view.reference}? The finance team can then post the bill and record payment.`,
                )
              }
            />
          ) : null}
        </div>
      </section>

      {receiptOpen && view.canReceive ? (
        <section
          aria-label="Receive purchase order"
          className="rounded-[14px] border border-[var(--line)] bg-[#fffaf1] p-6"
        >
          <h2 className="text-xl font-bold">Receive delivered stock</h2>
          <p>
            Enter the quantities delivered. Leave quantities blank or zero for
            products that have not arrived.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void receiveSelectedStock();
            }}
          >
            <fieldset
              disabled={workflow.blocked || actionState === "running"}
              className="grid gap-4 disabled:opacity-60"
            >
              <label className="grid gap-2">
                Receipt reference
                <input
                  required
                  maxLength={80}
                  value={receiptReference}
                  onChange={(event) => setReceiptReference(event.target.value)}
                  className="min-h-11 rounded-md border border-[var(--field-border)] bg-white p-3"
                />
              </label>
              {view.receiveLines.map((line) => {
                const product = data?.order.lines.find(
                  (item) => item.id === line.purchaseOrderLineId,
                );
                return (
                  <label key={line.purchaseOrderLineId} className="grid gap-2">
                    <span>
                      {product?.product.sku} — {product?.product.name} ·{" "}
                      {formatQuantity(line.receivedQty)} {product?.unit.code}{" "}
                      remaining
                    </span>
                    <input
                      aria-label={`Receive quantity for ${product?.product.sku}`}
                      type="number"
                      min="0"
                      max={Math.min(999999999, line.receivedQty)}
                      step="0.000001"
                      value={receiptQuantities[line.purchaseOrderLineId] ?? ""}
                      onChange={(event) =>
                        setReceiptQuantities((current) => ({
                          ...current,
                          [line.purchaseOrderLineId]: event.target.value,
                        }))
                      }
                      className="min-h-11 rounded-md border border-[var(--field-border)] bg-white p-3"
                    />
                  </label>
                );
              })}
              <label className="grid gap-2">
                Receipt note (optional)
                <textarea
                  maxLength={500}
                  value={receiptNote}
                  onChange={(event) => setReceiptNote(event.target.value)}
                  className="rounded-md border border-[var(--field-border)] bg-white p-3"
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  className="min-h-11 rounded-md bg-[var(--green-dark)] px-4 py-2 font-bold text-white"
                >
                  Review receipt
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptOpen(false)}
                  className="min-h-11 rounded-md border border-[var(--line)] px-4 py-2 font-bold"
                >
                  Close
                </button>
              </div>
            </fieldset>
          </form>
        </section>
      ) : null}

      <section className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[680px]:grid-cols-1">
        {view.metrics.map(({ label, tone, value }) => (
          <article
            className={`rounded-[14px] border p-5 shadow-[0_12px_32px_rgb(37_32_20_/_5%)] ${
              tone === "warning"
                ? "border-[rgb(185_108_0_/_16%)] bg-[#f4ead8]"
                : "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1]"
            } text-[var(--ink)]`}
            key={label}
          >
            <p className="m-0 text-sm font-semibold text-[var(--muted)]">
              {label}
            </p>
            <strong className="mt-2 block min-w-0 max-w-full break-all text-[2rem] leading-tight tabular-nums">
              {value}
            </strong>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-[minmax(0,0.58fr)_minmax(340px,0.42fr)] gap-4 max-[1100px]:grid-cols-1">
        <Panel title="Order summary" meta={view.statusMeta}>
          <div className="grid gap-4">
            {view.workflow.map(({ Icon, active, detail, label }) => (
              <div
                className={`grid grid-cols-[42px_1fr] gap-3 rounded-[12px] border p-4 ${
                  active
                    ? "border-[rgb(0_123_95_/_18%)] bg-[rgb(0_123_95_/_7%)]"
                    : "border-[rgb(16_20_15_/_8%)] bg-[#fffdf7]"
                }`}
                key={label}
              >
                <span className="inline-flex size-10 items-center justify-center rounded-[13px] bg-[rgb(0_123_95_/_8%)] text-[var(--green)]">
                  <Icon size={19} aria-hidden="true" />
                </span>
                <div>
                  <strong className="block text-sm">{label}</strong>
                  <span className="text-sm text-[var(--muted)]">{detail}</span>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Order details" meta={view.currency}>
          <div className="grid gap-3">
            {view.facts.map(({ Icon, label, value }) => (
              <div className="grid grid-cols-[36px_1fr] gap-3" key={label}>
                <Icon size={20} className="text-[var(--muted)]" />
                <div className="min-w-0 break-words">
                  <span className="block text-xs font-black uppercase tracking-[0.08em] text-[var(--muted)]">
                    {label}
                  </span>
                  <strong className="mt-1 block text-sm">{value}</strong>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid grid-cols-[minmax(0,1fr)_minmax(340px,0.42fr)] gap-4 pb-4 max-[1180px]:grid-cols-1">
        <Panel
          title="Order lines"
          meta={
            view.lines.length === 1
              ? "1 product"
              : `${view.lines.length} products`
          }
        >
          {view.lines.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-y border-[rgb(16_20_15_/_10%)] text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
                      <th className="py-3 pr-4">Product</th>
                      <th className="py-3 pr-4">Ordered</th>
                      <th className="py-3 pr-4">Received</th>
                      <th className="py-3 pr-4">Remaining</th>
                      {view.hasCancelledLines ? (
                        <th className="py-3 pr-4">Cancelled</th>
                      ) : null}
                      <th className="py-3 pr-4">Tax</th>
                      <th className="py-3 pr-4">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.lines.map((line) => (
                      <tr
                        className="border-b border-[rgb(16_20_15_/_8%)]"
                        key={line.id}
                      >
                        <td className="py-4 pr-4">
                          <strong className="block">{line.product}</strong>
                          <span className="text-[var(--muted)]">
                            {line.sku}
                          </span>
                        </td>
                        <td className="py-4 pr-4 font-bold">{line.ordered}</td>
                        <td className="py-4 pr-4 font-bold">{line.received}</td>
                        <td className="py-4 pr-4 font-bold">
                          {line.remaining}
                        </td>
                        {view.hasCancelledLines ? (
                          <td className="py-4 pr-4 font-bold">
                            {line.cancelled}
                          </td>
                        ) : null}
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
            <EmptyState message="This order has no products yet." />
          )}
        </Panel>

        <div className="grid gap-4">
          <Panel title="Receipts" meta={view.receiptMeta} tone="warm">
            {view.receipts.length > 0 ? (
              <Timeline items={view.receipts} />
            ) : (
              <EmptyState message="Goods received against this order will appear here." />
            )}
          </Panel>

          <Panel title="Bills and payments" meta={view.payableMeta}>
            {view.payables.length > 0 ? (
              <Timeline items={view.payables} />
            ) : (
              <EmptyState message="Supplier bills and payments will appear here." />
            )}
          </Panel>
        </div>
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
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold shadow-[0_14px_35px_rgb(0_87_67_/_16%)] disabled:cursor-not-allowed disabled:opacity-55 ${
        tone === "warning"
          ? "border border-[rgb(185_108_0_/_20%)] bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]"
          : tone === "secondary"
            ? "border border-[rgb(16_20_15_/_12%)] bg-[#fffdf7] text-[var(--green-dark)]"
            : "bg-[var(--green-dark)] text-white"
      }`}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <Icon size={16} aria-hidden="true" />
      {label}
    </button>
  );
}

function Timeline({
  items,
}: {
  items: Array<{ detail: string; id: string; meta: string; title: string }>;
}) {
  return (
    <div className="grid gap-4">
      {items.map(({ detail, id, meta, title }) => (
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
  );
}

function EmptyState({ message }: { message: string }) {
  return <AppEmptyState message={message} />;
}

function buildPurchaseOrderView(data: DetailData | null) {
  const order = data?.order;
  const permissions = data?.context.permissions ?? [];
  const canApproveOrders = hasPermission(
    permissions,
    "purchasing.orders.approve",
  );
  const canManageFinance = hasPermission(permissions, "finance.ledger.manage");
  const canManageInventory = hasPermission(permissions, "inventory.manage");
  const canManageOrders = hasPermission(
    permissions,
    "purchasing.orders.manage",
  );
  const bills = (data?.bills ?? []).filter(
    (bill) => bill.purchaseOrder.id === order?.id,
  );
  const payments = (data?.payments ?? []).filter((payment) =>
    payment.allocations?.some((allocation) =>
      bills.some((bill) => bill.id === allocation.supplierBill.id),
    ),
  );
  const receipts = order?.receipts ?? [];
  const currency = order?.currencyCode ?? bills[0]?.currencyCode ?? "USD";
  const receiveLines =
    order?.lines
      .map((line) => ({
        purchaseOrderLineId: line.id,
        receivedQty:
          toNumber(line.orderedQty) -
          toNumber(line.receivedQty) -
          toNumber(line.cancelledQty),
      }))
      .filter((line) => line.receivedQty > 0) ?? [];
  const partArrived = Boolean(
    order?.lines.some((line) => toNumber(line.receivedQty) > 0),
  );
  const isApproved = ["APPROVED", "PARTIALLY_RECEIVED"].includes(
    order?.status ?? "",
  );
  const receiptToBill = receipts.find((receipt) => !receipt.supplierBill);
  const billToPay = bills.find(
    (bill) => bill.status === "POSTED" && bill.outstandingMinor > 0,
  );

  return {
    canApprove:
      canApproveOrders &&
      order?.status === "AWAITING_APPROVAL" &&
      order.approvalStatus === "PENDING",
    canCancel:
      canManageOrders &&
      (isApproved ||
        order?.status === "DRAFT" ||
        order?.status === "AWAITING_APPROVAL"),
    cancelDialog: {
      confirmLabel: partArrived ? "Close the rest" : "Cancel order",
      description: isApproved
        ? `You will not be able to receive this any more.${partArrived ? " What already arrived stays in stock and can still be billed." : ""}`
        : "This order will stop here. It cannot be opened again.",
      details: isApproved
        ? receiveLines.map((line) => {
            const product = order?.lines.find(
              (item) => item.id === line.purchaseOrderLineId,
            );
            return `${product?.product.name}: ${formatQuantity(line.receivedQty)} ${product?.unit.code} not arrived`;
          })
        : [],
      doneMessage: partArrived ? "The rest was closed." : "Order cancelled.",
      needsReason: isApproved,
      title: partArrived
        ? `Close the rest of ${order?.reference}?`
        : `Cancel ${order?.reference}?`,
    },
    canEdit: canManageOrders && order?.status === "DRAFT",
    canReceive:
      canManageInventory &&
      Boolean(order) &&
      ["APPROVED", "PARTIALLY_RECEIVED"].includes(order!.status) &&
      receiveLines.length > 0,
    canReject:
      canApproveOrders &&
      order?.status === "AWAITING_APPROVAL" &&
      order.approvalStatus === "PENDING",
    canReturn:
      canApproveOrders &&
      order?.status === "AWAITING_APPROVAL" &&
      order.approvalStatus === "PENDING",
    canSubmit: canManageOrders && order?.status === "DRAFT",
    canGenerateBill: canManageFinance && Boolean(receiptToBill),
    currency,
    facts: [
      {
        Icon: UserRound,
        label: "Supplier",
        value: order?.supplier.name ?? "Supplier",
      },
      {
        Icon: Warehouse,
        label: "Warehouse",
        value: order?.warehouse.name ?? "Warehouse",
      },
      {
        Icon: CheckCircle2,
        label: "Approval",
        value: humanize(order?.approvalStatus ?? "NOT_READY"),
      },
      {
        Icon: Landmark,
        label: "Payable",
        value:
          billToPay !== undefined
            ? formatMoney(billToPay.outstandingMinor, billToPay.currencyCode)
            : "No open payable",
      },
      ...(order?.cancelledAt
        ? [
            {
              Icon: Ban,
              label: partArrived ? "Rest closed" : "Cancelled",
              value: [formatDate(order.cancelledAt), order.cancelReason]
                .filter(Boolean)
                .join(" - "),
            },
          ]
        : []),
    ],
    hasCancelledLines: Boolean(
      order?.lines.some((line) => toNumber(line.cancelledQty) > 0),
    ),
    lines:
      order?.lines.map((line) => {
        const remaining = Math.max(
          0,
          toNumber(line.orderedQty) -
            toNumber(line.receivedQty) -
            toNumber(line.cancelledQty),
        );

        return {
          cancelled: `${formatQuantity(line.cancelledQty)} ${line.unit.code}`,
          id: line.id,
          ordered: `${formatQuantity(line.orderedQty)} ${line.unit.code}`,
          product: line.product.name,
          received: `${formatQuantity(line.receivedQty)} ${line.unit.code}`,
          remaining: `${formatQuantity(remaining)} ${line.unit.code}`,
          sku: line.product.sku,
          tax: formatMoney(line.taxTotalMinor, currency),
          total: formatMoney(line.lineTotalMinor, currency),
        };
      }) ?? [],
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
        label: "Order total",
        tone: "good" as const,
        value: formatMoney(order?.grandTotalMinor, currency),
      },
      {
        label: "Products",
        tone: "good" as const,
        value: formatCount(order?.lines.length),
      },
      {
        label: "Receipts",
        tone: receipts.length > 0 ? ("good" as const) : ("warning" as const),
        value: formatCount(receipts.length),
      },
      {
        label: "Outstanding",
        tone: billToPay ? ("warning" as const) : ("good" as const),
        value: formatMoney(billToPay?.outstandingMinor, currency),
      },
    ],
    payableMeta: bills.length > 0 ? `${bills.length} bills` : "No bills",
    payables: [
      ...bills.map((bill) => ({
        detail: `${humanize(bill.status)} - ${humanize(bill.paymentStatus)}`,
        id: `bill-${bill.id}`,
        meta: formatMoney(bill.outstandingMinor, bill.currencyCode),
        title: bill.reference,
      })),
      ...payments.map((payment) => ({
        detail: `${payment.supplier.name} - ${payment.status === "VOIDED" ? "Reversed" : humanize(payment.method)}`,
        id: `payment-${payment.id}`,
        meta: formatMoney(payment.amountMinor, payment.currencyCode),
        title: payment.reference,
      })),
    ],
    receiptMeta: receipts.length > 0 ? `${receipts.length} posted` : "None",
    receiptToBillId: receiptToBill?.id ?? "",
    receipts: receipts.map((receipt) => ({
      detail: `${receipt.warehouse?.name ?? "Warehouse details unavailable"} - ${receipt.lines?.length === 1 ? "1 product" : `${receipt.lines?.length ?? 0} products`}`,
      id: receipt.id,
      meta: humanize(receipt.status),
      title: receipt.reference,
    })),
    receiveLines,
    reference: order?.reference ?? "Purchase order",
    statusMeta: order ? humanize(order.status) : "Loading",
    subtitle: order
      ? `${order.supplier.name} into ${order.warehouse.name}.`
      : "Purchase order details are not available yet.",
    workflow: [
      {
        active: Boolean(order && order.status !== "DRAFT"),
        detail: "Order summary submitted for approval.",
        Icon: ArrowRight,
        label: "Submit",
      },
      {
        active: order?.approvalStatus === "APPROVED",
        detail: "Owner or buyer approval recorded.",
        Icon: ShieldCheck,
        label: "Approve",
      },
      {
        active: receipts.length > 0,
        detail: "Warehouse received stock against the order.",
        Icon: Truck,
        label: "Receive",
      },
      {
        active: bills.length > 0,
        detail: "Supplier bill generated and tracked for payment.",
        Icon: ReceiptText,
        label: "Bill",
      },
    ] satisfies Array<{
      active: boolean;
      detail: string;
      Icon: LucideIcon;
      label: string;
    }>,
  };
}

function suggestedReceiptReference(reference: string) {
  return `GRN-${reference}-${Date.now().toString().slice(-5)}`.toUpperCase();
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function hasPermission(permissions: string[], permission: string) {
  return permissions.includes(permission);
}

function toNumber(value: number | string | null | undefined) {
  return Number(value ?? 0);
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

function formatQuantity(value: number | string | null | undefined) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  }).format(toNumber(value));
}

function formatCount(value: number | undefined) {
  return new Intl.NumberFormat("en").format(value ?? 0);
}
