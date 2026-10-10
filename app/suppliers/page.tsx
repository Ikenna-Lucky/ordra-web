"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CircleDollarSign,
  Clock3,
  FileSpreadsheet,
  MailWarning,
  ReceiptText,
  Truck,
  UserCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  MasterDataSupplier,
  PayablesAging,
  PurchaseOrder,
  PurchasingExceptions,
  SupplierBill,
  SupplierPayment,
  UsageSummary,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type SuppliersData = {
  aging: PayablesAging;
  bills: SupplierBill[];
  exceptions: PurchasingExceptions;
  orders: PurchaseOrder[];
  payments: SupplierPayment[];
  suppliers: MasterDataSupplier[];
  usage: UsageSummary;
};

export default function SuppliersPage() {
  const [data, setData] = useState<SuppliersData | null>(null);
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
      ordraApi.masterDataSuppliers(session.accessToken),
      ordraApi.payablesAging(session.accessToken),
      ordraApi.purchaseOrders(session.accessToken),
      ordraApi.supplierBills(session.accessToken),
      ordraApi.supplierPayments(session.accessToken),
      ordraApi.purchasingExceptions(session.accessToken),
      ordraApi.usageSummary(session.accessToken),
    ])
      .then(([suppliers, aging, orders, bills, payments, exceptions, usage]) => {
        if (!isMounted) {
          return;
        }

        setData({
          aging,
          bills,
          exceptions,
          orders,
          payments,
          suppliers,
          usage,
        });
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

  const view = useMemo(() => buildSuppliersView(data), [data]);

  return (
    <AppShell active="suppliers">
      {loadState === "error" ? (
        <Notice message="Supplier data could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to load suppliers, payables, purchase orders, bills, and payments." />
      ) : null}

      <section className="grid grid-cols-[minmax(0,0.64fr)_minmax(320px,0.36fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-5 max-[860px]:grid-cols-1">
            <div>
              <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
                Supplier control
              </p>
              <h1
                className={`${displayFont} mt-3 mb-0 max-w-[870px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
              >
                Know who supplies stock, who is owed money, and what could stall buying.
              </h1>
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
                Payable age
              </h2>
              <p className="mt-1 mb-0 text-sm text-[rgb(255_246_223_/_70%)]">
                Supplier balances by due window.
              </p>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">
              {view.totalPayable}
            </span>
          </div>
          <div className="grid gap-4">
            {view.agingBars.map((bar) => (
              <div className="grid gap-2" key={bar.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[rgb(255_246_223_/_72%)]">{bar.label}</span>
                  <strong>{bar.value}</strong>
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

      <section className="grid grid-cols-[minmax(300px,0.36fr)_minmax(0,0.64fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Supplier quality
            </h2>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.qualityScore}
            </span>
          </div>

          <div className="grid gap-3">
            {view.qualityRows.map((row) => (
              <div
                className="grid grid-cols-[34px_minmax(0,1fr)_auto] items-start gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-3"
                key={row.label}
              >
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]">
                  <row.Icon size={16} aria-hidden="true" />
                </span>
                <div>
                  <strong className="block text-sm">{row.label}</strong>
                  <span className="text-sm text-[var(--muted)]">
                    {row.detail}
                  </span>
                </div>
                <StatusPill state={row.state} />
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Supplier register
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Master record, terms, currency, open bills, and account state.
              </p>
            </div>
            <span className="rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 py-2 text-sm font-bold text-[var(--muted)]">
              {view.supplierRows.length} visible
            </span>
          </div>

          {view.supplierRows.length > 0 ? (
            <div className="grid gap-2">
              {view.supplierRows.map((supplier) => (
                <div
                  className="grid grid-cols-[minmax(170px,0.9fr)_minmax(0,1fr)_100px_110px_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[980px]:grid-cols-2 max-[560px]:grid-cols-1"
                  key={supplier.id}
                >
                  <div>
                    <strong className="block">{supplier.name}</strong>
                    <span className="text-[var(--muted)]">{supplier.code}</span>
                  </div>
                  <div>
                    <strong className="block font-semibold">{supplier.contact}</strong>
                    <span className="text-[var(--muted)]">{supplier.currency}</span>
                  </div>
                  <span className="font-semibold">{supplier.terms}</span>
                  <span className="font-semibold">{supplier.open}</span>
                  <StatusPill state={supplier.state} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="Suppliers will appear after the supplier master is configured." />
          )}
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.52fr)_minmax(0,0.48fr)] gap-4 max-[1120px]:grid-cols-1">
        <WorkPanel
          empty="No supplier work needs attention yet."
          rows={view.procurementWork}
          title="Procurement work to unblock"
        />
        <WorkPanel
          empty="Supplier payments will appear after bills are paid."
          rows={view.paymentRows}
          title="Recent supplier payments"
        />
      </section>
    </AppShell>
  );
}

function buildSuppliersView(data: SuppliersData | null) {
  const suppliers = data?.suppliers ?? [];
  const activeSuppliers = suppliers.filter((supplier) => supplier.isActive);
  const missingContact = suppliers.filter((supplier) => !supplier.email && !supplier.phone);
  const noTerms = suppliers.filter((supplier) => supplier.paymentTermsDays <= 0);
  const currency = resolveCurrency(data);
  const exposure = supplierExposure(data?.aging.bills ?? [], currency);
  const maxAge = Math.max(
    data?.aging.currentMinor ?? 0,
    data?.aging.days1To30Minor ?? 0,
    data?.aging.days31To60Minor ?? 0,
    data?.aging.days61To90Minor ?? 0,
    data?.aging.over90Minor ?? 0,
    1,
  );
  const cleanCount = suppliers.filter(
    (supplier) =>
      supplier.isActive &&
      Boolean(supplier.email || supplier.phone) &&
      supplier.paymentTermsDays > 0,
  ).length;
  const qualityScore =
    suppliers.length > 0 ? `${Math.round((cleanCount / suppliers.length) * 100)}% clean` : "No records";

  return {
    agingBars: [
      { label: "Current", value: data?.aging.currentMinor ?? 0 },
      { label: "1-30 days", value: data?.aging.days1To30Minor ?? 0 },
      { label: "31-60 days", value: data?.aging.days31To60Minor ?? 0 },
      { label: "61-90 days", value: data?.aging.days61To90Minor ?? 0 },
      { label: "Over 90", value: data?.aging.over90Minor ?? 0 },
    ].map((bar) => ({
      label: bar.label,
      value: formatMoney(bar.value, currency),
      weight: Math.max(6, Math.round((bar.value / maxAge) * 100)),
    })),
    metrics: [
      {
        Icon: Truck,
        danger: suppliers.length === 0,
        label: "Suppliers",
        note: `${activeSuppliers.length} active`,
        value: String(data?.usage.masterData.activeSuppliers ?? suppliers.length),
      },
      {
        Icon: CircleDollarSign,
        danger: (data?.aging.totalOutstandingMinor ?? 0) > 0,
        label: "Open payable",
        note: `${data?.aging.bills.length ?? 0} open bills`,
        value: formatCompactMoney(data?.aging.totalOutstandingMinor ?? 0, currency),
      },
      {
        Icon: MailWarning,
        danger: missingContact.length > 0,
        label: "No contact",
        note: "Email or phone missing",
        value: String(missingContact.length),
      },
      {
        Icon: Clock3,
        danger: noTerms.length > 0,
        label: "No terms",
        note: "Payment terms missing",
        value: String(noTerms.length),
      },
    ] satisfies Array<{
      danger: boolean;
      Icon: LucideIcon;
      label: string;
      note: string;
      value: string;
    }>,
    paymentRows: (data?.payments ?? []).slice(0, 6).map((payment) => ({
      amount: formatMoney(payment.amountMinor, payment.currencyCode),
      href: undefined,
      meta: `${payment.supplier.name} - ${formatDate(payment.paymentDate)}`,
      reference: payment.reference,
      state: humanize(payment.status),
    })),
    procurementWork: [
      ...(data?.exceptions.approvalQueue ?? []).map((item) => ({
        amount: formatMoney(item.grandTotalMinor, currency),
        href: `/purchases/${item.purchaseOrderId}`,
        meta: `${item.supplierName} - ${item.warehouseName}`,
        reference: item.reference,
        state: "Approval",
      })),
      ...(data?.exceptions.receivingQueue ?? []).map((item) => ({
        amount: formatMoney(item.grandTotalMinor, currency),
        href: `/purchases/${item.purchaseOrderId}`,
        meta: `${item.supplierName} - ${item.warehouseName}`,
        reference: item.reference,
        state: "Receive",
      })),
      ...(data?.exceptions.receivedNotBilled ?? []).map((item) => ({
        amount: formatDate(item.receivedAt),
        href: "/purchases",
        meta: `${item.supplierName} - ${item.warehouseName}`,
        reference: item.reference,
        state: "Bill",
      })),
      ...(data?.exceptions.overduePayables ?? []).map((item) => ({
        amount: formatMoney(item.outstandingMinor, currency),
        href: "/purchases",
        meta: `${item.supplierName} - ${item.daysOverdue} days overdue`,
        reference: item.reference,
        state: "Pay",
      })),
    ].slice(0, 7),
    qualityRows: [
      {
        Icon: BadgeCheck,
        detail: `${cleanCount} of ${suppliers.length} records pass base checks`,
        label: "Usable suppliers",
        state: cleanCount === suppliers.length && suppliers.length > 0 ? "Clear" : "Review",
      },
      {
        Icon: MailWarning,
        detail: `${missingContact.length} suppliers have no email or phone`,
        label: "Contact coverage",
        state: missingContact.length === 0 ? "Clear" : "Open",
      },
      {
        Icon: Clock3,
        detail: `${noTerms.length} suppliers have immediate terms`,
        label: "Payment terms",
        state: noTerms.length === 0 ? "Clear" : "Review",
      },
      {
        Icon: UserCheck,
        detail: `${activeSuppliers.length} active supplier accounts`,
        label: "Account status",
        state: activeSuppliers.length === suppliers.length && suppliers.length > 0 ? "Clear" : "Open",
      },
    ],
    qualityScore,
    supplierRows: suppliers.slice(0, 10).map((supplier) => {
      const open = exposure.find((item) => item.supplierId === supplier.id);

      return {
        code: supplier.code ?? "No code",
        contact: supplier.email ?? supplier.phone ?? "No contact",
        currency: `${supplier.countryCode} - ${supplier.currencyCode}`,
        id: supplier.id,
        name: supplier.name,
        open: open?.amount ?? formatMoney(0, supplier.currencyCode),
        state: supplier.isActive ? "Active" : "Inactive",
        terms:
          supplier.paymentTermsDays > 0
            ? `${supplier.paymentTermsDays} days`
            : "Due now",
      };
    }),
    totalPayable: formatCompactMoney(data?.aging.totalOutstandingMinor ?? 0, currency),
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
                  <ReceiptText size={16} aria-hidden="true" />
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

function supplierExposure(bills: PayablesAging["bills"], currency: string) {
  const totals = new Map<
    string,
    { count: number; oldestDays: number; supplierId: string; total: number }
  >();

  bills.forEach((bill) => {
    const current = totals.get(bill.supplierName) ?? {
      count: 0,
      oldestDays: 0,
      supplierId: bill.supplierId,
      total: 0,
    };
    totals.set(bill.supplierName, {
      count: current.count + 1,
      oldestDays: Math.max(current.oldestDays, bill.daysOverdue),
      supplierId: bill.supplierId,
      total: current.total + bill.outstandingMinor,
    });
  });

  return Array.from(totals.entries())
    .map(([name, value]) => ({
      amount: formatMoney(value.total, currency),
      name,
      ...value,
    }))
    .sort((a, b) => b.total - a.total);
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
  const calm = ["active", "clear"].includes(normalized);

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

function resolveCurrency(data: SuppliersData | null) {
  return (
    data?.bills[0]?.currencyCode ??
    data?.payments[0]?.currencyCode ??
    data?.suppliers[0]?.currencyCode ??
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
