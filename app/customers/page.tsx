"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CircleDollarSign,
  Clock3,
  MailWarning,
  ReceiptText,
  UserCheck,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  MasterDataCustomer,
  SalesInvoice,
  SalesOrder,
  SalesPayment,
  SalesReceivablesAging,
  UsageSummary,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type CustomersData = {
  aging: SalesReceivablesAging;
  customers: MasterDataCustomer[];
  invoices: SalesInvoice[];
  orders: SalesOrder[];
  payments: SalesPayment[];
  usage: UsageSummary;
};

export default function CustomersPage() {
  const [data, setData] = useState<CustomersData | null>(null);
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
      ordraApi.masterDataCustomers(session.accessToken),
      ordraApi.salesReceivablesAging(session.accessToken),
      ordraApi.salesOrders(session.accessToken),
      ordraApi.salesInvoices(session.accessToken),
      ordraApi.salesPayments(session.accessToken),
      ordraApi.usageSummary(session.accessToken),
    ])
      .then(([customers, aging, orders, invoices, payments, usage]) => {
        if (!isMounted) {
          return;
        }

        setData({ aging, customers, invoices, orders, payments, usage });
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

  const view = useMemo(() => buildCustomersView(data), [data]);

  return (
    <AppShell active="customers">
      {loadState === "error" ? (
        <Notice message="Customer data could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to load customers, receivables, orders, invoices, and payments." />
      ) : null}

      <section className="grid grid-cols-[minmax(0,0.64fr)_minmax(320px,0.36fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Customer control
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[870px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
            >
              Know who can buy, who owes money, and who needs attention.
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
                Receivable age
              </h2>
              <p className="mt-1 mb-0 text-sm text-[rgb(255_246_223_/_70%)]">
                Open customer balances by overdue window.
              </p>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">
              {view.totalReceivable}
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
              Account quality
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
                Customer register
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Master record, payment terms, currency, and sales exposure.
              </p>
            </div>
            <span className="rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 py-2 text-sm font-bold text-[var(--muted)]">
              {view.customerRows.length} visible
            </span>
          </div>

          {view.customerRows.length > 0 ? (
            <div className="grid gap-2">
              {view.customerRows.map((customer) => (
                <div
                  className="grid grid-cols-[minmax(170px,0.9fr)_minmax(0,1fr)_100px_110px_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[980px]:grid-cols-2 max-[560px]:grid-cols-1"
                  key={customer.id}
                >
                  <div>
                    <strong className="block">{customer.name}</strong>
                    <span className="text-[var(--muted)]">{customer.code}</span>
                  </div>
                  <div>
                    <strong className="block font-semibold">{customer.contact}</strong>
                    <span className="text-[var(--muted)]">{customer.currency}</span>
                  </div>
                  <span className="font-semibold">{customer.terms}</span>
                  <span className="font-semibold">{customer.open}</span>
                  <StatusPill state={customer.state} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="Customers will appear after the customer master is configured." />
          )}
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.52fr)_minmax(0,0.48fr)] gap-4 max-[1120px]:grid-cols-1">
        <WorkPanel
          empty="No customer balances need follow-up yet."
          rows={view.followUps}
          title="Receivable follow-up"
        />
        <WorkPanel
          empty="Customer payments will appear after invoices are collected."
          rows={view.paymentRows}
          title="Recent customer cash"
        />
      </section>
    </AppShell>
  );
}

function buildCustomersView(data: CustomersData | null) {
  const customers = data?.customers ?? [];
  const activeCustomers = customers.filter((customer) => customer.isActive);
  const missingContact = customers.filter((customer) => !customer.email && !customer.phone);
  const noTerms = customers.filter((customer) => customer.paymentTermsDays <= 0);
  const currency = resolveCurrency(data);
  const exposure = customerExposure(data?.aging.invoices ?? [], currency);
  const maxAge = Math.max(
    data?.aging.currentMinor ?? 0,
    data?.aging.days1To30Minor ?? 0,
    data?.aging.days31To60Minor ?? 0,
    data?.aging.days61To90Minor ?? 0,
    data?.aging.over90Minor ?? 0,
    1,
  );
  const cleanCount = customers.filter(
    (customer) =>
      customer.isActive &&
      Boolean(customer.email || customer.phone) &&
      customer.paymentTermsDays > 0,
  ).length;
  const qualityScore =
    customers.length > 0 ? `${Math.round((cleanCount / customers.length) * 100)}% clean` : "No records";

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
    customerRows: customers.slice(0, 10).map((customer) => {
      const open = exposure.find((item) => item.customerId === customer.id);

      return {
        code: customer.code ?? "No code",
        contact: customer.email ?? customer.phone ?? "No contact",
        currency: `${customer.countryCode} - ${customer.currencyCode}`,
        id: customer.id,
        name: customer.name,
        open: open?.amount ?? formatMoney(0, customer.currencyCode),
        state: customer.isActive ? "Active" : "Inactive",
        terms:
          customer.paymentTermsDays > 0
            ? `${customer.paymentTermsDays} days`
            : "Due now",
      };
    }),
    followUps: exposure
      .filter((item) => item.total > 0)
      .slice(0, 6)
      .map((item) => ({
        amount: item.amount,
        meta: `${item.count} open invoices - oldest ${item.oldestDays} days`,
        reference: item.name,
        state: item.oldestDays > 0 ? "Overdue" : "Open",
      })),
    metrics: [
      {
        Icon: UsersRound,
        danger: customers.length === 0,
        label: "Customers",
        note: `${activeCustomers.length} active`,
        value: String(data?.usage.masterData.activeCustomers ?? customers.length),
      },
      {
        Icon: CircleDollarSign,
        danger: (data?.aging.totalOutstandingMinor ?? 0) > 0,
        label: "Open balance",
        note: `${data?.aging.invoices.length ?? 0} open invoices`,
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
      meta: `${payment.customer.name} - ${formatDate(payment.paymentDate)}`,
      reference: payment.reference,
      state: humanize(payment.status),
    })),
    qualityRows: [
      {
        Icon: BadgeCheck,
        detail: `${cleanCount} of ${customers.length} records pass base checks`,
        label: "Usable accounts",
        state: cleanCount === customers.length && customers.length > 0 ? "Clear" : "Review",
      },
      {
        Icon: MailWarning,
        detail: `${missingContact.length} customers have no email or phone`,
        label: "Contact coverage",
        state: missingContact.length === 0 ? "Clear" : "Open",
      },
      {
        Icon: Clock3,
        detail: `${noTerms.length} customers have immediate terms`,
        label: "Payment terms",
        state: noTerms.length === 0 ? "Clear" : "Review",
      },
      {
        Icon: UserCheck,
        detail: `${activeCustomers.length} active customer accounts`,
        label: "Account status",
        state: activeCustomers.length === customers.length && customers.length > 0 ? "Clear" : "Open",
      },
    ],
    qualityScore,
    totalReceivable: formatCompactMoney(data?.aging.totalOutstandingMinor ?? 0, currency),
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
          {rows.map((row) => (
            <div
              className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[640px]:grid-cols-1"
              key={`${row.reference}-${row.meta}`}
            >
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
            </div>
          ))}
        </div>
      ) : (
        <EmptyState message={empty} />
      )}
    </article>
  );
}

function customerExposure(
  invoices: SalesReceivablesAging["invoices"],
  currency: string,
) {
  const totals = new Map<
    string,
    { count: number; customerId: string; oldestDays: number; total: number }
  >();

  invoices.forEach((invoice) => {
    const current = totals.get(invoice.customerName) ?? {
      count: 0,
      customerId: invoice.customerId,
      oldestDays: 0,
      total: 0,
    };
    totals.set(invoice.customerName, {
      count: current.count + 1,
      customerId: invoice.customerId,
      oldestDays: Math.max(current.oldestDays, invoice.daysOverdue),
      total: current.total + invoice.outstandingMinor,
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

function resolveCurrency(data: CustomersData | null) {
  return (
    data?.invoices[0]?.currencyCode ??
    data?.payments[0]?.currencyCode ??
    data?.customers[0]?.currencyCode ??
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
