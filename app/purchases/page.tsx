"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ClipboardCheck,
  FileSpreadsheet,
  ReceiptText,
  Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import {
  ListFilters,
  ListPager,
  ListSearch,
  NothingFound,
  useListAddress,
  useSearchResults,
} from "@/components/app/list-controls";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  PayablesAging,
  PurchaseOrderSearch,
  PurchasingControlSummary,
  PurchasingExceptions,
  SupplierBill,
  SupplierPayment,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type PurchasesData = {
  aging: PayablesAging;
  bills: SupplierBill[];
  currency: string;
  exceptions: PurchasingExceptions;
  payments: SupplierPayment[];
  summary: PurchasingControlSummary;
};

const orderFilters = [
  { label: "All", value: "all" },
  { label: "To approve", value: "approve" },
  { label: "To receive", value: "receive" },
  { label: "Received", value: "received" },
  { label: "Cancelled or closed", value: "stopped" },
] as const;
type ListedOrder = PurchaseOrderSearch["items"][number];

export default function PurchasesPage() {
  return (
    <Suspense
      fallback={
        <AppShell active="purchases">
          <WorkspaceLoadingState label="Loading your purchases" />
        </AppShell>
      }
    >
      <Purchases />
    </Suspense>
  );
}

function Purchases() {
  const [data, setData] = useState<PurchasesData | null>(null);
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const list = useListAddress(orderFilters.map((item) => item.value));
  const found = useSearchResults(list, ordraApi.searchPurchaseOrders);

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
      ordraApi.me(session.accessToken),
      ordraApi.purchasingControlSummary(session.accessToken),
      ordraApi.purchasingExceptions(session.accessToken),
      ordraApi.payablesAging(session.accessToken),
      ordraApi.supplierBills(session.accessToken),
      ordraApi.supplierPayments(session.accessToken),
    ])
      .then(([context, summary, exceptions, aging, bills, payments]) => {
        if (!isMounted) {
          return;
        }

        const currency =
          context.tenant.marketSettings?.baseCurrency ??
          context.tenant.baseCurrency ??
          "USD";
        setData({ aging, bills, currency, exceptions, payments, summary });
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

  const view = useMemo(
    () => buildPurchasesView(data, found.result),
    [data, found.result],
  );

  const isFirstLoad =
    loadState === "loading" ||
    (loadState === "ready" && !found.result && !found.failed);

  if (isFirstLoad) {
    return (
      <AppShell active="purchases">
        <WorkspaceLoadingState label="Loading your purchases" />
      </AppShell>
    );
  }

  return (
    <AppShell active="purchases">
      {loadState === "error" ? (
        <Notice message="We couldn’t load your purchases. Please refresh the page to try again." />
      ) : null}

      <section className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-5 max-[860px]:grid-cols-1">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Purchasing
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[900px] text-[2.7rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.15rem]`}
            >
              Purchase orders
            </h1>
            <p className="mt-3 text-sm text-[var(--muted)]">
              Track supplier orders, deliveries, bills and payments.
            </p>
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white no-underline shadow-[0_14px_35px_rgb(0_87_67_/_16%)]"
            href="/purchases/new"
          >
            <FileSpreadsheet size={16} aria-hidden="true" />
            New purchase order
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
                {data ? note : "Available when your workspace is connected"}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-4 gap-4 max-[1280px]:grid-cols-2 max-[720px]:grid-cols-1">
        {view.lanes.map((lane) => (
          <Lane key={lane.title} lane={lane} />
        ))}
      </section>

      <section className="grid grid-cols-[minmax(0,0.62fr)_minmax(360px,0.38fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="scroll-mt-28 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Purchase order list
            </h2>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.orderMeta}
            </span>
          </div>

          <div className="mb-4 grid gap-3">
            <ListSearch
              label="Search order number or supplier"
              value={list.search}
            />
            <ListFilters filters={orderFilters} value={list.filter} />
          </div>

          {found.failed && !found.loading ? (
            <Notice message="We couldn’t load this list. Please refresh the page to try again." />
          ) : view.orders.length > 0 ? (
            <div
              aria-busy={found.loading}
              className={`grid grid-cols-[1fr_0.8fr_auto] gap-x-4 gap-y-2 max-[760px]:grid-cols-1 ${found.loading ? "opacity-60" : ""}`}
            >
              {view.orders.map((order) => (
                <Link
                  className="col-span-full grid grid-cols-subgrid items-center gap-y-4 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm text-[var(--ink)] no-underline transition hover:border-[rgb(0_123_95_/_24%)] hover:shadow-[0_10px_26px_rgb(37_32_20_/_6%)] max-[760px]:grid-cols-1"
                  href={`/purchases/${order.id}`}
                  key={order.id}
                >
                  <div>
                    <strong className="block">{order.reference}</strong>
                    <span className="text-[var(--muted)]">
                      {order.supplier}
                    </span>
                  </div>
                  <div className="text-[var(--muted)]">
                    <span className="block">{order.warehouse}</span>
                    <span>{order.statusLabel}</span>
                  </div>
                  <div className="flex items-center justify-end gap-2 max-[760px]:justify-start">
                    <StatusPill state={order.tone}>
                      {order.stateLabel}
                    </StatusPill>
                    <strong>{order.total}</strong>
                  </div>
                </Link>
              ))}
            </div>
          ) : list.search || list.filter !== "all" ? (
            <NothingFound search={list.search} />
          ) : (
            <AppEmptyState
              title={data ? "No records yet" : "Not available yet"}
              message={
                data
                  ? "No purchase orders yet. Create an order to start buying from a supplier."
                  : "Your records will appear here when your workspace is connected."
              }
            />
          )}
          {found.result ? <ListPager {...found.result} /> : null}
        </article>

        <article className="rounded-[14px] border border-[rgb(81_61_30_/_12%)] bg-[#f4ead8] p-5 shadow-[0_14px_38px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Payables
            </h2>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.payablesMeta}
            </span>
          </div>

          {view.payableItems.length > 0 ? (
            <div className="grid gap-4">
              {view.payableItems.map(({ detail, id, meta, title }) => (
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
            <AppEmptyState
              title={data ? "No records yet" : "Not available yet"}
              message={
                data
                  ? "Supplier bills and recent payments will appear here."
                  : "Your records will appear here when your workspace is connected."
              }
            />
          )}
        </article>
      </section>
    </AppShell>
  );
}

type LaneView = {
  count: string;
  empty: string;
  Icon: LucideIcon;
  items: Array<{
    detail: string;
    id: string;
    meta: string;
    title: string;
    tone: "good" | "neutral" | "warning";
  }>;
  title: string;
};

function Lane({ lane }: { lane: LaneView }) {
  const Icon = lane.Icon;

  return (
    <article className="grid min-h-[360px] grid-rows-[auto_1fr] rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <header className="flex items-center justify-between gap-3 border-b border-[rgb(16_20_15_/_8%)] px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex shrink-0 size-10 items-center justify-center rounded-[12px] bg-[rgb(0_123_95_/_8%)] text-[var(--green)]">
            <Icon size={19} aria-hidden="true" />
          </span>
          <h2 className="m-0 text-sm font-black uppercase tracking-[0.08em]">
            {lane.title}
          </h2>
        </div>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-[#fffdf7] px-3 py-1 text-xs font-black text-[var(--green-dark)]">
          {lane.count}
        </span>
      </header>

      {lane.items.length > 0 ? (
        <div className="grid content-start gap-3 p-3">
          {lane.items.map((item) => (
            <div
              className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4 transition hover:border-[rgb(0_123_95_/_24%)] hover:shadow-[0_10px_26px_rgb(37_32_20_/_6%)]"
              key={item.id}
            >
              <div className="flex items-start justify-between gap-3">
                <strong className="text-sm">{item.title}</strong>
                <StatusPill state={item.tone}>{item.meta}</StatusPill>
              </div>
              <p className="mt-2 mb-0 text-sm leading-[1.45] text-[var(--muted)]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid place-items-center p-5 text-center text-sm text-[var(--muted)]">
          {lane.empty}
        </div>
      )}
    </article>
  );
}

function Notice({ message }: { message: string }) {
  return <AppNotice message={message} tone="error" />;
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
    warning: "bg-[rgb(185_108_0_/_12%)] text-[var(--amber-text)]",
  }[state];

  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-black ${classes}`}
    >
      {children}
    </span>
  );
}

function buildPurchasesView(
  data: PurchasesData | null,
  result: PurchaseOrderSearch | null,
) {
  const orders = result?.items ?? [];
  const bills = data?.bills ?? [];
  const payments = data?.payments ?? [];
  const summary = data?.summary;
  const exceptions = data?.exceptions;
  const aging = data?.aging;
  const currency = data?.currency ?? "USD";

  const approvalItems =
    exceptions?.approvalQueue.slice(0, 4).map((order) => ({
      detail: `${order.supplierName} - ${order.warehouseName}`,
      id: `approval-${order.purchaseOrderId}`,
      meta: formatMoney(order.grandTotalMinor, currency),
      title: order.reference,
      tone: "warning" as const,
    })) ?? [];

  const receivingItems =
    exceptions?.receivingQueue.slice(0, 4).map((order) => ({
      detail: `${order.supplierName} - expected ${order.expectedDate ? formatDate(order.expectedDate) : "not set"}`,
      id: `receiving-${order.purchaseOrderId}`,
      meta: humanize(order.status),
      title: order.reference,
      tone:
        order.status === "PARTIALLY_RECEIVED"
          ? ("warning" as const)
          : ("neutral" as const),
    })) ?? [];

  const billingItems =
    exceptions?.receivedNotBilled.slice(0, 4).map((receipt) => ({
      detail: `${receipt.supplierName} - ${receipt.warehouseName}`,
      id: `billing-${receipt.purchaseReceiptId}`,
      meta: formatDate(receipt.receivedAt),
      title: `${receipt.reference} from ${receipt.purchaseOrderReference}`,
      tone: "neutral" as const,
    })) ?? [];

  const riskItems =
    exceptions?.overduePayables.slice(0, 4).map((bill) => ({
      detail: `${bill.supplierName} - due ${formatDate(bill.dueDate)}`,
      id: `risk-${bill.supplierBillId}`,
      meta: `${bill.daysOverdue}d`,
      title: `${bill.reference} - ${formatMoney(bill.outstandingMinor, currency)}`,
      tone: "warning" as const,
    })) ?? [];

  return {
    lanes: [
      {
        count: formatCount(exceptions?.approvalQueue.length),
        empty: "No supplier commitments are waiting for approval.",
        Icon: ClipboardCheck,
        items: approvalItems,
        title: "Approve",
      },
      {
        count: formatCount(exceptions?.receivingQueue.length),
        empty: "No approved purchase orders are waiting at receiving.",
        Icon: Truck,
        items: receivingItems,
        title: "Receive",
      },
      {
        count: formatCount(exceptions?.receivedNotBilled.length),
        empty: "No posted receipts are waiting for supplier bills.",
        Icon: ReceiptText,
        items: billingItems,
        title: "Bill",
      },
      {
        count: formatCount(exceptions?.overduePayables.length),
        empty: "No overdue supplier balances right now.",
        Icon: AlertTriangle,
        items: riskItems,
        title: "Overdue bills",
      },
    ] satisfies LaneView[],
    metrics: [
      {
        danger: false,
        Icon: FileSpreadsheet,
        label: "Orders opened",
        note: `${summary?.pendingApprovalCount ?? 0} waiting for approval`,
        value: formatCount(summary?.orderCount),
      },
      {
        danger: (summary?.approvedAwaitingReceiptCount ?? 0) > 0,
        Icon: Truck,
        label: "Awaiting receipt",
        note: `${summary?.partiallyReceivedCount ?? 0} partially received`,
        value: formatCount(summary?.approvedAwaitingReceiptCount),
      },
      {
        danger: false,
        Icon: ClipboardCheck,
        label: "Goods received",
        note: "Posted receiving records",
        value: formatCount(summary?.receiptCount),
      },
      {
        danger: (summary?.overdueBillCount ?? 0) > 0,
        Icon: AlertTriangle,
        label: "Unpaid supplier bills",
        note: `${summary?.overdueBillCount ?? 0} overdue bills`,
        value: formatMoney(summary?.billOutstandingMinor, currency),
      },
    ],
    orderMeta:
      data === null
        ? "Waiting for data"
        : `${formatCount(result?.total)} orders`,
    orders: orders.map((order) => ({
      id: order.id,
      reference: order.reference,
      stateLabel: purchaseStateLabel(order),
      statusLabel: humanize(order.status),
      supplier: order.supplier.name,
      tone: purchaseTone(order.status, order.approvalStatus),
      total: formatMoney(order.grandTotalMinor, order.currencyCode),
      warehouse: order.warehouse.name,
    })),
    payableItems: [
      ...bills
        .filter((bill) => bill.outstandingMinor > 0)
        .slice(0, 3)
        .map((bill) => ({
          detail: `${bill.supplier.name} - due ${formatDate(bill.dueDate)}`,
          id: `bill-${bill.id}`,
          meta: formatMoney(bill.outstandingMinor, bill.currencyCode),
          title: bill.reference,
        })),
      ...payments.slice(0, 2).map((payment) => ({
        detail: `${payment.supplier.name} - ${payment.status === "VOIDED" ? "reversed" : payment.method.toLowerCase()}`,
        id: `payment-${payment.id}`,
        meta: formatMoney(payment.amountMinor, payment.currencyCode),
        title: payment.reference,
      })),
    ].slice(0, 5),
    payablesMeta:
      (aging?.totalOutstandingMinor ?? 0) > 0
        ? formatMoney(aging?.totalOutstandingMinor, currency)
        : "Clear",
  };
}

function purchaseStateLabel(order: ListedOrder) {
  if (order.approvalStatus === "PENDING") {
    return "Approval";
  }

  if (order.status === "APPROVED") {
    return "Receive";
  }

  if (order.status === "PARTIALLY_RECEIVED") {
    return "Partial";
  }

  if (order.status === "RECEIVED") {
    return "Received";
  }

  return humanize(order.status);
}

function purchaseTone(
  status: string,
  approvalStatus: string,
): "good" | "neutral" | "warning" {
  if (approvalStatus === "PENDING" || status === "APPROVED") {
    return "warning";
  }

  if (status === "RECEIVED") {
    return "good";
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
    trailingZeroDisplay: "stripIfInteger",
    style: "currency",
  }).format((valueMinor ?? 0) / 100);
}

function formatCount(value: number | undefined) {
  return new Intl.NumberFormat("en").format(value ?? 0);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}
