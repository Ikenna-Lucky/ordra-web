"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Edit3,
  FileText,
  Landmark,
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
import { Panel } from "@/components/app/panel";
import {
  ApiError,
  SalesFulfilmentExceptions,
  SalesInvoice,
  SalesOrder,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type LoadState = "loading" | "ready" | "signed-out" | "error";
type ActionState = "idle" | "running" | "success" | "error";
type DetailData = {
  exceptions: SalesFulfilmentExceptions;
  invoices: SalesInvoice[];
  order: SalesOrder;
};

export default function OrderDetailPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = params.orderId;
  const [data, setData] = useState<DetailData | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [actionState, setActionState] = useState<ActionState>("idle");
  const [message, setMessage] = useState("");

  const loadOrder = useCallback(async () => {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    try {
      const [nextOrder, invoices, exceptions] = await Promise.all([
        ordraApi.salesOrder(session.accessToken, orderId),
        ordraApi.salesInvoices(session.accessToken),
        ordraApi.salesFulfilmentExceptions(session.accessToken),
      ]);
      setData({ exceptions, invoices, order: nextOrder });
      setLoadState("ready");
    } catch {
      setLoadState("error");
    }
  }, [orderId]);

  useEffect(() => {
    void Promise.resolve().then(loadOrder);
  }, [loadOrder]);

  const view = useMemo(() => buildOrderView(data), [data]);

  async function runAction(
    label: string,
    action: (accessToken: string) => Promise<unknown>,
  ) {
    const session = readSession();

    if (!session) {
      setActionState("error");
      setMessage("Sign in before changing this order.");
      return;
    }

    setActionState("running");
    setMessage("");

    try {
      await action(session.accessToken);
      await loadOrder();
      setActionState("success");
      setMessage(`${label} completed.`);
    } catch (error) {
      setActionState("error");
      setMessage(
        error instanceof ApiError
          ? error.message
          : `${label} could not be completed.`,
      );
    }
  }

  return (
    <AppShell active="orders">
      {loadState === "error" ? (
        <Notice message="This order could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to view and work this order." />
      ) : null}

      {message ? (
        <Notice
          message={message}
          tone={actionState === "success" ? "success" : "warning"}
        />
      ) : null}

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
              disabled={actionState === "running"}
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
              disabled={actionState === "running"}
              icon={Ban}
              label="Cancel"
              tone="warning"
              onClick={() =>
                runAction("Cancel", (accessToken) =>
                  ordraApi.cancelSalesOrder(accessToken, orderId),
                )
              }
            />
          ) : null}
          {view.canApprove ? (
            <ActionButton
              disabled={actionState === "running"}
              icon={ShieldCheck}
              label="Approve"
              onClick={() =>
                runAction("Approve", (accessToken) =>
                  ordraApi.approveSalesOrder(accessToken, orderId, {
                    decisionNote: "Approved from Ordra workspace.",
                  }),
                )
              }
            />
          ) : null}
          {view.canReturn ? (
            <ActionButton
              disabled={actionState === "running"}
              icon={RotateCcw}
              label="Return"
              tone="secondary"
              onClick={() =>
                runAction("Return", (accessToken) =>
                  ordraApi.returnSalesOrder(accessToken, orderId, {
                    decisionNote: "Returned for changes from Ordra workspace.",
                  }),
                )
              }
            />
          ) : null}
          {view.canReject ? (
            <ActionButton
              disabled={actionState === "running"}
              icon={Ban}
              label="Reject"
              tone="warning"
              onClick={() =>
                runAction("Reject", (accessToken) =>
                  ordraApi.rejectSalesOrder(accessToken, orderId, {
                    decisionNote: "Rejected from Ordra workspace.",
                  }),
                )
              }
            />
          ) : null}
          {view.canReserve ? (
            <ActionButton
              disabled={actionState === "running"}
              icon={PackageCheck}
              label="Reserve"
              onClick={() =>
                runAction("Reserve stock", (accessToken) =>
                  ordraApi.reserveSalesOrder(accessToken, orderId),
                )
              }
            />
          ) : null}
          {view.canDispatch ? (
            <ActionButton
              disabled={actionState === "running"}
              icon={Truck}
              label="Dispatch"
              onClick={() =>
                runAction("Dispatch", (accessToken) =>
                  ordraApi.dispatchSalesOrder(accessToken, orderId, {
                    note: "Dispatched from Ordra workspace.",
                    reference: suggestedDispatchReference(view.reference),
                  }),
                )
              }
            />
          ) : null}
          {view.canGenerateInvoice ? (
            <ActionButton
              disabled={actionState === "running"}
              icon={ReceiptText}
              label="Generate invoice"
              onClick={() =>
                runAction("Generate invoice", (accessToken) =>
                  ordraApi.generateInvoiceFromDispatch(
                    accessToken,
                    view.dispatchToInvoiceId,
                    {
                      reference: suggestedInvoiceReference(view.reference),
                    },
                  ),
                )
              }
            />
          ) : null}
          {view.invoiceToPostId ? (
            <ActionButton
              disabled={actionState === "running"}
              icon={FileText}
              label="Post invoice"
              onClick={() =>
                runAction("Post invoice", (accessToken) =>
                  ordraApi.postSalesInvoice(accessToken, view.invoiceToPostId),
                )
              }
            />
          ) : null}
          {view.invoiceToPay ? (
            <ActionButton
              disabled={actionState === "running"}
              icon={Landmark}
              label="Record payment"
              onClick={() =>
                runAction("Record payment", (accessToken) =>
                  ordraApi.recordInvoicePayment(
                    accessToken,
                    view.invoiceToPay!.id,
                    {
                      amountMinor: view.invoiceToPay!.outstandingMinor,
                      method: "BANK_TRANSFER",
                      note: "Recorded from Ordra workspace.",
                      reference: suggestedPaymentReference(
                        view.invoiceToPay!.reference,
                      ),
                    },
                  ),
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
        <Panel title="Order lines" meta={`${view.lines.length} lines`}>
          {view.lines.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-y border-[rgb(16_20_15_/_10%)] text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
                    <th className="py-3 pr-4">Product</th>
                    <th className="py-3 pr-4">Ordered</th>
                    <th className="py-3 pr-4">Reserved</th>
                    <th className="py-3 pr-4">Dispatched</th>
                    <th className="py-3 pr-4">Unit price</th>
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
                        <span className="text-[var(--muted)]">{line.sku}</span>
                      </td>
                      <td className="py-4 pr-4 font-bold">{line.ordered}</td>
                      <td className="py-4 pr-4 font-bold">{line.reserved}</td>
                      <td className="py-4 pr-4 font-bold">{line.dispatched}</td>
                      <td className="py-4 pr-4 font-bold">{line.unitPrice}</td>
                      <td className="py-4 pr-4 font-bold">{line.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
                  <div>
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
                  <div className="grid grid-cols-[12px_1fr] gap-3" key={event.id}>
                    <span className="mt-2 size-2.5 rounded-full bg-[var(--green)]" />
                    <div>
                      <strong className="block text-sm">{event.decision}</strong>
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
                    step.active ? "bg-[var(--green)]" : "bg-[rgb(16_20_15_/_22%)]"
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
          ? "border border-[rgb(185_108_0_/_20%)] bg-[rgb(185_108_0_/_10%)] text-[var(--amber)]"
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

function Notice({
  message,
  tone = "warning",
}: {
  message: string;
  tone?: "success" | "warning";
}) {
  return (
    <section
      className={`rounded-[14px] border p-4 text-sm font-semibold ${
        tone === "success"
          ? "border-[rgb(0_123_95_/_18%)] bg-[rgb(0_123_95_/_8%)] text-[var(--green)]"
          : "border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_8%)] text-[var(--amber)]"
      }`}
    >
      {message}
    </section>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="grid min-h-[150px] place-items-center rounded-[12px] border border-dashed border-[rgb(16_20_15_/_16%)] bg-[#fffdf7] p-5 text-center text-sm text-[var(--muted)]">
      {message}
    </div>
  );
}

function buildOrderView(data: DetailData | null) {
  const order = data?.order ?? null;
  const currency = order?.currencyCode ?? "USD";
  const lines = order?.lines ?? [];
  const approvalEvents = order?.approvalEvents ?? [];
  const invoicesForOrder =
    data?.invoices.filter((invoice) => invoice.salesOrder.id === order?.id) ?? [];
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
      order?.status === "AWAITING_APPROVAL" &&
      order?.approvalStatus === "PENDING",
    canCancel:
      order?.status === "DRAFT" || order?.status === "AWAITING_APPROVAL",
    canDispatch:
      order?.reservationStatus === "RESERVED" &&
      (order?.status === "APPROVED" || order?.status === "PARTIALLY_FULFILLED"),
    canEdit: order?.status === "DRAFT",
    canReject:
      order?.status === "AWAITING_APPROVAL" &&
      order?.approvalStatus === "PENDING",
    canReserve:
      order?.status === "APPROVED" &&
      (order?.reservationStatus === "NOT_RESERVED" ||
        order?.reservationStatus === "SHORTAGE"),
    canReturn:
      order?.status === "AWAITING_APPROVAL" &&
      order?.approvalStatus === "PENDING",
    canSubmit: order?.status === "DRAFT",
    canGenerateInvoice: Boolean(shippedNotInvoiced),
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
    ],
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
    invoiceToPay,
    invoiceToPostId: invoiceToPost?.id ?? "",
    lines: lines.map((line) => ({
      dispatched: formatQuantity(line.dispatchedQty),
      id: line.id,
      ordered: `${formatQuantity(line.orderedQty)} ${line.unit.code}`,
      productName: line.product.name,
      reserved: formatQuantity(line.reservedQty),
      sku: line.product.sku,
      total: formatMoney(line.lineTotalMinor, currency),
      unitPrice: formatMoney(line.unitPriceMinor, currency),
    })),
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

function suggestedInvoiceReference(orderReference: string) {
  const suffix = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  return `INV-${orderReference.replace(/^SO-/, "")}-${suffix}`.slice(0, 80);
}

function suggestedPaymentReference(invoiceReference: string) {
  const suffix = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  return `PAY-${invoiceReference.replace(/^INV-/, "")}-${suffix}`.slice(0, 80);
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
    maximumFractionDigits: 0,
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
