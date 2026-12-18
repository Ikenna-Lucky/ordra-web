"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  CircleDollarSign,
  Clock3,
  Edit3,
  MailWarning,
  ReceiptText,
  Save,
  Search,
  UserCheck,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useWorkflowRefresh } from "@/components/app/workflow-refresh";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  ApiError,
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

type CustomerForm = {
  addressLine1: string;
  city: string;
  code: string;
  countryCode: string;
  currencyCode: string;
  email: string;
  name: string;
  paymentTermsDays: string;
  phone: string;
  state: string;
  taxIdentifier: string;
};

type CustomerFilter =
  | "all"
  | "open-balance"
  | "missing-contact"
  | "no-terms"
  | "inactive";

const customerFilters: Array<{ label: string; value: CustomerFilter }> = [
  { label: "All", value: "all" },
  { label: "Open balance", value: "open-balance" },
  { label: "Missing contact", value: "missing-contact" },
  { label: "Due immediately", value: "no-terms" },
  { label: "Inactive", value: "inactive" },
];

export default function CustomersPage() {
  const workflow = useWorkflowRefresh();
  const [data, setData] = useState<CustomersData | null>(null);
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(
    null,
  );
  const [formState, setFormState] = useState<
    "deactivating-customer" | "idle" | "saving-customer"
  >("idle");
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const [customerForm, setCustomerForm] = useState<CustomerForm>({
    addressLine1: "",
    city: "",
    code: "",
    countryCode: "",
    currencyCode: "",
    email: "",
    name: "",
    paymentTermsDays: "0",
    phone: "",
    state: "",
    taxIdentifier: "",
  });
  const [customerFilter, setCustomerFilter] = useState<CustomerFilter>("all");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "warning">(
    "warning",
  );
  const [customerQuery, setCustomerQuery] = useState("");

  function applyCustomersData(loadedData: CustomersData) {
    setData(loadedData);
    setCustomerForm((current) => ({
      ...current,
      countryCode:
        current.countryCode || loadedData.customers[0]?.countryCode || "",
      currencyCode:
        current.currencyCode || loadedData.customers[0]?.currencyCode || "",
    }));
  }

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

    loadCustomersData(session.accessToken)
      .then((loadedData) => {
        if (!isMounted) {
          return;
        }

        applyCustomersData(loadedData);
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
    () => buildCustomersView(data, customerQuery, customerFilter),
    [customerFilter, customerQuery, data],
  );

  if (loadState === "loading") {
    return (
      <AppShell active="customers">
        <WorkspaceLoadingState label="Loading customer control" />
      </AppShell>
    );
  }

  async function refreshCustomers(accessToken: string) {
    const loadedData = await loadCustomersData(accessToken);
    applyCustomersData(loadedData);
    setLoadState("ready");
  }

  function startEditCustomer(customer: MasterDataCustomer) {
    setEditingCustomerId(customer.id);
    setCustomerForm({
      addressLine1: customer.addressLine1 ?? "",
      city: customer.city ?? "",
      code: customer.code ?? "",
      countryCode: customer.countryCode,
      currencyCode: customer.currencyCode,
      email: customer.email ?? "",
      name: customer.name,
      paymentTermsDays: String(customer.paymentTermsDays ?? 0),
      phone: customer.phone ?? "",
      state: customer.state ?? "",
      taxIdentifier: customer.taxIdentifier ?? "",
    });
    setMessage("");
    setMessageTone("warning");
  }

  function cancelEditCustomer() {
    setEditingCustomerId(null);
    setCustomerForm((current) => ({
      ...current,
      addressLine1: "",
      city: "",
      code: "",
      email: "",
      name: "",
      paymentTermsDays: "0",
      phone: "",
      state: "",
      taxIdentifier: "",
    }));
  }

  async function saveCustomer() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("saving-customer");
    setMessage("");
    setMessageTone("warning");

    try {
      const body = {
        addressLine1: customerForm.addressLine1.trim() || undefined,
        city: customerForm.city.trim() || undefined,
        code: customerForm.code.trim().toUpperCase() || undefined,
        countryCode: customerForm.countryCode.trim().toUpperCase() || undefined,
        currencyCode:
          customerForm.currencyCode.trim().toUpperCase() || undefined,
        email: customerForm.email.trim().toLowerCase() || undefined,
        name: customerForm.name.trim(),
        paymentTermsDays: Number(customerForm.paymentTermsDays || 0),
        phone: customerForm.phone.trim() || undefined,
        state: customerForm.state.trim() || undefined,
        taxIdentifier: customerForm.taxIdentifier.trim() || undefined,
      };

      if (editingCustomerId) {
        await ordraApi.updateMasterDataCustomer(
          session.accessToken,
          editingCustomerId,
          body,
        );
      } else {
        await ordraApi.createMasterDataCustomer(session.accessToken, body);
      }

      await workflow.refresh(() => refreshCustomers(session.accessToken));
      setEditingCustomerId(null);
      setCustomerForm((current) => ({
        ...current,
        addressLine1: "",
        city: "",
        code: "",
        email: "",
        name: "",
        paymentTermsDays: "0",
        phone: "",
        state: "",
        taxIdentifier: "",
      }));
      setMessage(editingCustomerId ? "Customer updated." : "Customer created.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(errorMessage(error, "Customer could not be saved."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function deactivateCustomer(customerId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("deactivating-customer");
    setMessage("");
    setMessageTone("warning");

    try {
      await ordraApi.deactivateMasterDataCustomer(
        session.accessToken,
        customerId,
      );
      await workflow.refresh(() => refreshCustomers(session.accessToken));
      if (editingCustomerId === customerId) {
        cancelEditCustomer();
      }
      setMessage("Customer deactivated.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(errorMessage(error, "Customer could not be deactivated."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  return (
    <AppShell active="customers">
      {loadState === "error" ? (
        <Notice message="We couldn’t load your customers. Please refresh the page to try again." />
      ) : null}

      {message ? <AppNotice message={message} tone={messageTone} /> : null}
      {workflow.notice}

      <section className="grid grid-cols-[minmax(0,0.62fr)_minmax(320px,0.38fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Sales
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[870px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
            >
              Customers
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
              Manage customer details, credit limits and outstanding balances.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 max-[620px]:grid-cols-1">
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
                        ? "text-[var(--amber)]"
                        : "text-[#15934a]"
                  }`}
                >
                  {data ? note : "Available when your workspace is connected"}
                </p>
              </article>
            ))}
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Customer details check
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
      </section>

      <section className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
          <div>
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              {editingCustomerId ? "Edit customer" : "Create customer"}
            </h2>
            <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
              Keep buyer details ready for sales orders, invoices, and
              collections.
            </p>
          </div>
          <div className="flex flex-wrap justify-end gap-2 max-[760px]:justify-start">
            {editingCustomerId ? (
              <button
                className="min-h-10 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-4 text-sm font-semibold text-[var(--muted)]"
                onClick={cancelEditCustomer}
                type="button"
              >
                Cancel
              </button>
            ) : null}
            <button
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                workflow.blocked ||
                formState !== "idle" ||
                !customerForm.name.trim()
              }
              onClick={saveCustomer}
              type="button"
            >
              <Save size={16} aria-hidden="true" />
              {formState === "saving-customer"
                ? "Saving"
                : editingCustomerId
                  ? "Save changes"
                  : "Create customer"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3 max-[1040px]:grid-cols-2 max-[620px]:grid-cols-1">
          <FormField
            label="Name"
            onChange={(value) =>
              setCustomerForm((current) => ({ ...current, name: value }))
            }
            value={customerForm.name}
          />
          <FormField
            label="Code"
            onChange={(value) =>
              setCustomerForm((current) => ({ ...current, code: value }))
            }
            value={customerForm.code}
          />
          <FormField
            label="Email"
            onChange={(value) =>
              setCustomerForm((current) => ({ ...current, email: value }))
            }
            value={customerForm.email}
          />
          <FormField
            label="Phone"
            onChange={(value) =>
              setCustomerForm((current) => ({ ...current, phone: value }))
            }
            value={customerForm.phone}
          />
          <FormField
            label="Country"
            onChange={(value) =>
              setCustomerForm((current) => ({ ...current, countryCode: value }))
            }
            value={customerForm.countryCode}
          />
          <FormField
            label="Currency"
            onChange={(value) =>
              setCustomerForm((current) => ({
                ...current,
                currencyCode: value,
              }))
            }
            value={customerForm.currencyCode}
          />
          <FormField
            label="Payment terms"
            onChange={(value) =>
              setCustomerForm((current) => ({
                ...current,
                paymentTermsDays: value,
              }))
            }
            type="number"
            value={customerForm.paymentTermsDays}
          />
          <FormField
            label="Tax ID"
            onChange={(value) =>
              setCustomerForm((current) => ({
                ...current,
                taxIdentifier: value,
              }))
            }
            value={customerForm.taxIdentifier}
          />
          <div className="col-span-2 max-[620px]:col-auto">
            <FormField
              label="Address"
              onChange={(value) =>
                setCustomerForm((current) => ({
                  ...current,
                  addressLine1: value,
                }))
              }
              value={customerForm.addressLine1}
            />
          </div>
          <FormField
            label="City"
            onChange={(value) =>
              setCustomerForm((current) => ({ ...current, city: value }))
            }
            value={customerForm.city}
          />
          <FormField
            label="State"
            onChange={(value) =>
              setCustomerForm((current) => ({ ...current, state: value }))
            }
            value={customerForm.state}
          />
        </div>
      </section>

      <section className="grid grid-cols-[minmax(0,0.66fr)_minmax(320px,0.34fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Customer list
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Customer details, payment terms, currency and unpaid balances.
              </p>
            </div>
            <span className="rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 py-2 text-sm font-bold text-[var(--muted)]">
              {view.customerRows.length} of {view.customerTotal} visible
            </span>
          </div>

          <div className="mb-4 grid gap-3">
            <label className="grid grid-cols-[18px_minmax(0,1fr)] items-center gap-2 rounded-[12px] border border-[rgb(16_20_15_/_9%)] bg-[#fffdf7] px-3 py-2 text-sm text-[var(--muted)]">
              <Search size={16} aria-hidden="true" />
              <input
                className="min-w-0 bg-transparent text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
                onChange={(event) => setCustomerQuery(event.target.value)}
                placeholder="Search customer, code, contact, country, or currency"
                type="search"
                value={customerQuery}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {customerFilters.map((filter) => (
                <button
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    customerFilter === filter.value
                      ? "border-[var(--green)] bg-[rgb(0_123_95_/_10%)] text-[var(--green-dark)]"
                      : "border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] text-[var(--muted)] hover:border-[rgb(0_123_95_/_30%)] hover:text-[var(--green-dark)]"
                  }`}
                  key={filter.value}
                  onClick={() => setCustomerFilter(filter.value)}
                  type="button"
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {view.customerRows.length > 0 ? (
            <div className="grid gap-2">
              {view.customerRows.map((customer) => (
                <div
                  className="grid grid-cols-[minmax(170px,0.9fr)_minmax(0,1fr)_100px_110px_auto_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[1120px]:grid-cols-2 max-[560px]:grid-cols-1"
                  key={customer.id}
                >
                  <div>
                    <strong className="block">{customer.name}</strong>
                    <span className="text-[var(--muted)]">{customer.code}</span>
                  </div>
                  <div>
                    <strong className="block font-semibold">
                      {customer.contact}
                    </strong>
                    <span className="text-[var(--muted)]">
                      {customer.currency}
                    </span>
                  </div>
                  <span className="font-semibold">{customer.terms}</span>
                  <span className="font-semibold">{customer.open}</span>
                  <StatusPill state={customer.state} />
                  <div className="flex justify-end gap-2 max-[1120px]:justify-start">
                    <button
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-xs font-bold text-[var(--green-dark)]"
                      onClick={() => startEditCustomer(customer.raw)}
                      type="button"
                    >
                      <Edit3 size={14} aria-hidden="true" />
                      Edit
                    </button>
                    {customer.raw.isActive ? (
                      <button
                        className="min-h-9 cursor-pointer rounded-md border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_8%)] px-3 text-xs font-bold text-[var(--amber)] disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={workflow.blocked || formState !== "idle"}
                        onClick={() => deactivateCustomer(customer.id)}
                        type="button"
                      >
                        Deactivate
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <AppEmptyState
              title={data ? "No records yet" : "Not available yet"}
              message={
                data
                  ? "No customers yet. Add your first customer to start creating orders."
                  : "Your records will appear here when your workspace is connected."
              }
            />
          )}
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[var(--green-dark)] p-5 text-white shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.18rem] font-[520]`}>
                Customer balances by age
              </h2>
              <p className="mt-1 mb-0 text-sm text-[rgb(255_246_223_/_70%)]">
                See unpaid amounts that are not yet due and those overdue by 30,
                60 or 90 days.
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
                  <span className="text-[rgb(255_246_223_/_72%)]">
                    {bar.label}
                  </span>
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

      <section className="grid grid-cols-[minmax(0,0.52fr)_minmax(0,0.48fr)] gap-4 max-[1120px]:grid-cols-1">
        <WorkPanel
          empty="No customer balances need follow-up yet."
          rows={view.followUps}
          title="Payments to follow up"
        />
        <WorkPanel
          empty="Customer payments will appear after invoices are collected."
          rows={view.paymentRows}
          title="Recent customer payments"
        />
      </section>
    </AppShell>
  );
}

function buildCustomersView(
  data: CustomersData | null,
  customerQuery: string,
  customerFilter: CustomerFilter,
) {
  const customers = data?.customers ?? [];
  const activeCustomers = customers.filter((customer) => customer.isActive);
  const missingContact = customers.filter(
    (customer) => !customer.email && !customer.phone,
  );
  const noTerms = customers.filter(
    (customer) => customer.paymentTermsDays <= 0,
  );
  const currency = resolveCurrency(data);
  const exposure = customerExposure(data?.aging.invoices ?? [], currency);
  const exposureByCustomerId = new Map(
    exposure.map((item) => [item.customerId, item]),
  );
  const filteredCustomers = filterCustomers(
    customers,
    customerQuery,
    customerFilter,
    exposureByCustomerId,
  );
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
    customers.length > 0
      ? `${Math.round((cleanCount / customers.length) * 100)}% clean`
      : "No records";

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
    customerRows: filteredCustomers.slice(0, 20).map((customer) => {
      const open = exposureByCustomerId.get(customer.id);

      return {
        code: customer.code ?? "No code",
        contact: customer.email ?? customer.phone ?? "No contact",
        currency: `${customer.countryCode} - ${customer.currencyCode}`,
        id: customer.id,
        name: customer.name,
        open: open?.amount ?? formatMoney(0, customer.currencyCode),
        raw: customer,
        state: customer.isActive ? "Active" : "Inactive",
        terms:
          customer.paymentTermsDays > 0
            ? `${customer.paymentTermsDays} days`
            : "Due now",
      };
    }),
    customerTotal: customers.length,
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
        value: String(
          data?.usage.masterData.activeCustomers ?? customers.length,
        ),
      },
      {
        Icon: CircleDollarSign,
        danger: (data?.aging.totalOutstandingMinor ?? 0) > 0,
        label: "Open balance",
        note: `${data?.aging.invoices.length ?? 0} open invoices`,
        value: formatCompactMoney(
          data?.aging.totalOutstandingMinor ?? 0,
          currency,
        ),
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
        label: "Due immediately",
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
        state:
          cleanCount === customers.length && customers.length > 0
            ? "Clear"
            : "Review",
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
        state:
          activeCustomers.length === customers.length && customers.length > 0
            ? "Clear"
            : "Open",
      },
    ],
    qualityScore,
    totalReceivable: formatCompactMoney(
      data?.aging.totalOutstandingMinor ?? 0,
      currency,
    ),
  };
}

async function loadCustomersData(accessToken: string): Promise<CustomersData> {
  const [customers, aging, orders, invoices, payments, usage] =
    await Promise.all([
      ordraApi.masterDataCustomers(accessToken),
      ordraApi.salesReceivablesAging(accessToken),
      ordraApi.salesOrders(accessToken),
      ordraApi.salesInvoices(accessToken),
      ordraApi.salesPayments(accessToken),
      ordraApi.usageSummary(accessToken),
    ]);

  return { aging, customers, invoices, orders, payments, usage };
}

function filterCustomers(
  customers: MasterDataCustomer[],
  query: string,
  filter: CustomerFilter,
  exposureByCustomerId: Map<
    string,
    { count: number; customerId: string; oldestDays: number; total: number }
  >,
) {
  const needle = query.trim().toLowerCase();

  return customers.filter((customer) => {
    const exposure = exposureByCustomerId.get(customer.id);
    const hasSearchMatch =
      needle.length === 0 ||
      [
        customer.name,
        customer.code,
        customer.email,
        customer.phone,
        customer.countryCode,
        customer.currencyCode,
        exposure?.total ? "open balance" : undefined,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));

    if (!hasSearchMatch) {
      return false;
    }

    if (filter === "open-balance") {
      return (exposure?.total ?? 0) > 0;
    }

    if (filter === "missing-contact") {
      return !customer.email && !customer.phone;
    }

    if (filter === "no-terms") {
      return customer.paymentTermsDays <= 0;
    }

    if (filter === "inactive") {
      return !customer.isActive;
    }

    return true;
  });
}

function FormField({
  label,
  onChange,
  type = "text",
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  type?: "number" | "text";
  value: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      <input
        className="min-h-10 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)] outline-none transition focus:border-[rgb(0_123_95_/_42%)]"
        min={type === "number" ? 0 : undefined}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        value={value}
      />
    </label>
  );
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

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    return error.message;
  }

  return fallback;
}

function Notice({ message }: { message: string }) {
  return <AppNotice message={message} />;
}

function EmptyState({ message }: { message: string }) {
  return <AppEmptyState message={message} />;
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
