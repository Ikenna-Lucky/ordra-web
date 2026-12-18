"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  CircleDollarSign,
  Clock3,
  Edit3,
  FileSpreadsheet,
  MailWarning,
  ReceiptText,
  Save,
  Search,
  Truck,
  UserCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useWorkflowRefresh } from "@/components/app/workflow-refresh";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  ApiError,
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

type SupplierForm = {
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

type SupplierFilter =
  | "all"
  | "open-payable"
  | "procurement-work"
  | "missing-contact"
  | "inactive";

const supplierFilters: Array<{ label: string; value: SupplierFilter }> = [
  { label: "All", value: "all" },
  { label: "Unpaid supplier bills", value: "open-payable" },
  { label: "Pending purchases", value: "procurement-work" },
  { label: "Missing contact", value: "missing-contact" },
  { label: "Inactive", value: "inactive" },
];

export default function SuppliersPage() {
  const workflow = useWorkflowRefresh();
  const [data, setData] = useState<SuppliersData | null>(null);
  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(
    null,
  );
  const [formState, setFormState] = useState<
    "deactivating-supplier" | "idle" | "saving-supplier"
  >("idle");
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const [supplierForm, setSupplierForm] = useState<SupplierForm>({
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
  const [supplierFilter, setSupplierFilter] = useState<SupplierFilter>("all");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "warning">(
    "warning",
  );
  const [supplierQuery, setSupplierQuery] = useState("");

  function applySuppliersData(loadedData: SuppliersData) {
    setData(loadedData);
    setSupplierForm((current) => ({
      ...current,
      countryCode:
        current.countryCode || loadedData.suppliers[0]?.countryCode || "",
      currencyCode:
        current.currencyCode || loadedData.suppliers[0]?.currencyCode || "",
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

    loadSuppliersData(session.accessToken)
      .then((loadedData) => {
        if (!isMounted) {
          return;
        }

        applySuppliersData(loadedData);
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
    () => buildSuppliersView(data, supplierQuery, supplierFilter),
    [data, supplierFilter, supplierQuery],
  );

  if (loadState === "loading") {
    return (
      <AppShell active="suppliers">
        <WorkspaceLoadingState label="Loading your suppliers" />
      </AppShell>
    );
  }

  async function refreshSuppliers(accessToken: string) {
    const loadedData = await loadSuppliersData(accessToken);
    applySuppliersData(loadedData);
    setLoadState("ready");
  }

  function startEditSupplier(supplier: MasterDataSupplier) {
    setEditingSupplierId(supplier.id);
    setSupplierForm({
      addressLine1: supplier.addressLine1 ?? "",
      city: supplier.city ?? "",
      code: supplier.code ?? "",
      countryCode: supplier.countryCode,
      currencyCode: supplier.currencyCode,
      email: supplier.email ?? "",
      name: supplier.name,
      paymentTermsDays: String(supplier.paymentTermsDays ?? 0),
      phone: supplier.phone ?? "",
      state: supplier.state ?? "",
      taxIdentifier: supplier.taxIdentifier ?? "",
    });
    setMessage("");
    setMessageTone("warning");
  }

  function cancelEditSupplier() {
    setEditingSupplierId(null);
    setSupplierForm((current) => ({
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

  async function saveSupplier() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("saving-supplier");
    setMessage("");
    setMessageTone("warning");

    try {
      const body = {
        addressLine1: supplierForm.addressLine1.trim() || undefined,
        city: supplierForm.city.trim() || undefined,
        code: supplierForm.code.trim().toUpperCase() || undefined,
        countryCode: supplierForm.countryCode.trim().toUpperCase() || undefined,
        currencyCode:
          supplierForm.currencyCode.trim().toUpperCase() || undefined,
        email: supplierForm.email.trim().toLowerCase() || undefined,
        name: supplierForm.name.trim(),
        paymentTermsDays: Number(supplierForm.paymentTermsDays || 0),
        phone: supplierForm.phone.trim() || undefined,
        state: supplierForm.state.trim() || undefined,
        taxIdentifier: supplierForm.taxIdentifier.trim() || undefined,
      };

      if (editingSupplierId) {
        await ordraApi.updateMasterDataSupplier(
          session.accessToken,
          editingSupplierId,
          body,
        );
      } else {
        await ordraApi.createMasterDataSupplier(session.accessToken, body);
      }

      await workflow.refresh(() => refreshSuppliers(session.accessToken));
      setEditingSupplierId(null);
      setSupplierForm((current) => ({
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
      setMessage(editingSupplierId ? "Supplier updated." : "Supplier created.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(
        errorMessage(
          error,
          "We couldn’t save this supplier. Check the details and try again.",
        ),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function deactivateSupplier(supplierId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("deactivating-supplier");
    setMessage("");
    setMessageTone("warning");

    try {
      await ordraApi.deactivateMasterDataSupplier(
        session.accessToken,
        supplierId,
      );
      await workflow.refresh(() => refreshSuppliers(session.accessToken));
      if (editingSupplierId === supplierId) {
        cancelEditSupplier();
      }
      setMessage("Supplier deactivated.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(
        errorMessage(
          error,
          "We couldn’t deactivate this supplier. Please try again.",
        ),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  return (
    <AppShell active="suppliers">
      {loadState === "error" ? (
        <Notice message="We couldn’t load your suppliers. Please refresh to try again." />
      ) : null}

      {message ? <AppNotice message={message} tone={messageTone} /> : null}
      {workflow.notice}

      <section className="grid grid-cols-[minmax(0,0.62fr)_minmax(320px,0.38fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-5 max-[860px]:grid-cols-1">
            <div>
              <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
                Purchasing
              </p>
              <h1
                className={`${displayFont} mt-3 mb-0 max-w-[870px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
              >
                Suppliers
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

        <WorkPanel
          empty="No supplier work needs attention yet."
          rows={view.procurementWork}
          title="Purchases needing attention"
        />
      </section>

      <section className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
          <div>
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              {editingSupplierId ? "Edit supplier" : "Create supplier"}
            </h2>
            <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
              Keep supplier details ready for orders, bills and payments.
            </p>
          </div>
          <div className="flex flex-wrap justify-end gap-2 max-[760px]:justify-start">
            {editingSupplierId ? (
              <button
                className="min-h-10 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-4 text-sm font-semibold text-[var(--muted)]"
                onClick={cancelEditSupplier}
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
                !supplierForm.name.trim()
              }
              onClick={saveSupplier}
              type="button"
            >
              <Save size={16} aria-hidden="true" />
              {formState === "saving-supplier"
                ? "Saving"
                : editingSupplierId
                  ? "Save changes"
                  : "Create supplier"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3 max-[1040px]:grid-cols-2 max-[620px]:grid-cols-1">
          <FormField
            label="Name"
            onChange={(value) =>
              setSupplierForm((current) => ({ ...current, name: value }))
            }
            value={supplierForm.name}
          />
          <FormField
            label="Supplier code"
            onChange={(value) =>
              setSupplierForm((current) => ({ ...current, code: value }))
            }
            value={supplierForm.code}
          />
          <FormField
            label="Email"
            onChange={(value) =>
              setSupplierForm((current) => ({ ...current, email: value }))
            }
            value={supplierForm.email}
          />
          <FormField
            label="Phone"
            onChange={(value) =>
              setSupplierForm((current) => ({ ...current, phone: value }))
            }
            value={supplierForm.phone}
          />
          <FormField
            label="Country"
            onChange={(value) =>
              setSupplierForm((current) => ({ ...current, countryCode: value }))
            }
            value={supplierForm.countryCode}
          />
          <FormField
            label="Currency"
            onChange={(value) =>
              setSupplierForm((current) => ({
                ...current,
                currencyCode: value,
              }))
            }
            value={supplierForm.currencyCode}
          />
          <FormField
            label="Payment due in (days)"
            onChange={(value) =>
              setSupplierForm((current) => ({
                ...current,
                paymentTermsDays: value,
              }))
            }
            type="number"
            value={supplierForm.paymentTermsDays}
          />
          <FormField
            label="Tax identification number"
            onChange={(value) =>
              setSupplierForm((current) => ({
                ...current,
                taxIdentifier: value,
              }))
            }
            value={supplierForm.taxIdentifier}
          />
          <div className="col-span-2 max-[620px]:col-auto">
            <FormField
              label="Address"
              onChange={(value) =>
                setSupplierForm((current) => ({
                  ...current,
                  addressLine1: value,
                }))
              }
              value={supplierForm.addressLine1}
            />
          </div>
          <FormField
            label="City"
            onChange={(value) =>
              setSupplierForm((current) => ({ ...current, city: value }))
            }
            value={supplierForm.city}
          />
          <FormField
            label="State"
            onChange={(value) =>
              setSupplierForm((current) => ({ ...current, state: value }))
            }
            value={supplierForm.state}
          />
        </div>
      </section>

      <section className="grid grid-cols-[minmax(0,0.66fr)_minmax(320px,0.34fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Supplier list
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Supplier details, payment terms, currency and unpaid bills.
              </p>
            </div>
            <span className="rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 py-2 text-sm font-bold text-[var(--muted)]">
              {view.supplierRows.length} of {view.supplierTotal} visible
            </span>
          </div>

          <div className="mb-4 grid gap-3">
            <label className="grid grid-cols-[18px_minmax(0,1fr)] items-center gap-2 rounded-[12px] border border-[rgb(16_20_15_/_9%)] bg-[#fffdf7] px-3 py-2 text-sm text-[var(--muted)]">
              <Search size={16} aria-hidden="true" />
              <input
                className="min-w-0 bg-transparent text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
                onChange={(event) => setSupplierQuery(event.target.value)}
                placeholder="Search supplier, code, contact, country, or currency"
                type="search"
                value={supplierQuery}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {supplierFilters.map((filter) => (
                <button
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    supplierFilter === filter.value
                      ? "border-[var(--green)] bg-[rgb(0_123_95_/_10%)] text-[var(--green-dark)]"
                      : "border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] text-[var(--muted)] hover:border-[rgb(0_123_95_/_30%)] hover:text-[var(--green-dark)]"
                  }`}
                  key={filter.value}
                  onClick={() => setSupplierFilter(filter.value)}
                  type="button"
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {view.supplierRows.length > 0 ? (
            <div className="grid gap-2">
              {view.supplierRows.map((supplier) => (
                <div
                  className="grid grid-cols-[minmax(170px,0.9fr)_minmax(0,1fr)_100px_110px_auto_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[1120px]:grid-cols-2 max-[560px]:grid-cols-1"
                  key={supplier.id}
                >
                  <div>
                    <strong className="block">{supplier.name}</strong>
                    <span className="text-[var(--muted)]">{supplier.code}</span>
                  </div>
                  <div>
                    <strong className="block font-semibold">
                      {supplier.contact}
                    </strong>
                    <span className="text-[var(--muted)]">
                      {supplier.currency}
                    </span>
                  </div>
                  <span className="font-semibold">{supplier.terms}</span>
                  <span className="font-semibold">{supplier.open}</span>
                  <StatusPill state={supplier.state} />
                  <div className="flex justify-end gap-2 max-[1120px]:justify-start">
                    <button
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-xs font-bold text-[var(--green-dark)]"
                      onClick={() => startEditSupplier(supplier.raw)}
                      type="button"
                    >
                      <Edit3 size={14} aria-hidden="true" />
                      Edit
                    </button>
                    {supplier.raw.isActive ? (
                      <button
                        className="min-h-9 cursor-pointer rounded-md border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_8%)] px-3 text-xs font-bold text-[var(--amber)] disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={workflow.blocked || formState !== "idle"}
                        onClick={() => deactivateSupplier(supplier.id)}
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
                  ? "No suppliers yet. Add your first supplier to start creating purchase orders."
                  : "Your records will appear here when your workspace is connected."
              }
            />
          )}
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Supplier details check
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

      <section className="grid grid-cols-[minmax(0,0.48fr)_minmax(0,0.52fr)] gap-4 max-[1120px]:grid-cols-1">
        <PayableAgePanel bars={view.agingBars} total={view.totalPayable} />
        <WorkPanel
          empty="Supplier payments will appear after bills are paid."
          rows={view.paymentRows}
          title="Recent supplier payments"
        />
      </section>
    </AppShell>
  );
}

function buildSuppliersView(
  data: SuppliersData | null,
  supplierQuery: string,
  supplierFilter: SupplierFilter,
) {
  const suppliers = data?.suppliers ?? [];
  const activeSuppliers = suppliers.filter((supplier) => supplier.isActive);
  const missingContact = suppliers.filter(
    (supplier) => !supplier.email && !supplier.phone,
  );
  const noTerms = suppliers.filter(
    (supplier) => supplier.paymentTermsDays <= 0,
  );
  const currency = resolveCurrency(data);
  const exposure = supplierExposure(data?.aging.bills ?? [], currency);
  const exposureBySupplierId = new Map(
    exposure.map((item) => [item.supplierId, item]),
  );
  const procurementWorkSupplierNames = new Set([
    ...(data?.exceptions.approvalQueue ?? []).map((item) => item.supplierName),
    ...(data?.exceptions.receivingQueue ?? []).map((item) => item.supplierName),
    ...(data?.exceptions.receivedNotBilled ?? []).map(
      (item) => item.supplierName,
    ),
    ...(data?.exceptions.overduePayables ?? []).map(
      (item) => item.supplierName,
    ),
  ]);
  const filteredSuppliers = filterSuppliers(
    suppliers,
    supplierQuery,
    supplierFilter,
    exposureBySupplierId,
    procurementWorkSupplierNames,
  );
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
    suppliers.length > 0
      ? `${Math.round((cleanCount / suppliers.length) * 100)}% clean`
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
    metrics: [
      {
        Icon: Truck,
        danger: suppliers.length === 0,
        label: "Suppliers",
        note: `${activeSuppliers.length} active`,
        value: String(
          data?.usage.masterData.activeSuppliers ?? suppliers.length,
        ),
      },
      {
        Icon: CircleDollarSign,
        danger: (data?.aging.totalOutstandingMinor ?? 0) > 0,
        label: "Unpaid supplier bills",
        note: `${data?.aging.bills.length ?? 0} open bills`,
        value: formatCompactMoney(
          data?.aging.totalOutstandingMinor ?? 0,
          currency,
        ),
      },
      {
        Icon: MailWarning,
        danger: missingContact.length > 0,
        label: "Missing contact details",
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
        detail: `${cleanCount} of ${suppliers.length} suppliers have the required details`,
        label: "Complete supplier details",
        state:
          cleanCount === suppliers.length && suppliers.length > 0
            ? "Clear"
            : "Review",
      },
      {
        Icon: MailWarning,
        detail: `${missingContact.length} suppliers have no email or phone`,
        label: "Contact details",
        state: missingContact.length === 0 ? "Clear" : "Open",
      },
      {
        Icon: Clock3,
        detail: `${noTerms.length} suppliers require payment immediately`,
        label: "Payment terms",
        state: noTerms.length === 0 ? "Clear" : "Review",
      },
      {
        Icon: UserCheck,
        detail: `${activeSuppliers.length} active supplier accounts`,
        label: "Account status",
        state:
          activeSuppliers.length === suppliers.length && suppliers.length > 0
            ? "Clear"
            : "Open",
      },
    ],
    qualityScore,
    supplierRows: filteredSuppliers.slice(0, 20).map((supplier) => {
      const open = exposureBySupplierId.get(supplier.id);

      return {
        code: supplier.code ?? "No code",
        contact: supplier.email ?? supplier.phone ?? "Missing contact details",
        currency: `${supplier.countryCode} - ${supplier.currencyCode}`,
        id: supplier.id,
        name: supplier.name,
        open: open?.amount ?? formatMoney(0, supplier.currencyCode),
        raw: supplier,
        state: supplier.isActive ? "Active" : "Inactive",
        terms:
          supplier.paymentTermsDays > 0
            ? `${supplier.paymentTermsDays} days`
            : "Due now",
      };
    }),
    supplierTotal: suppliers.length,
    totalPayable: formatCompactMoney(
      data?.aging.totalOutstandingMinor ?? 0,
      currency,
    ),
  };
}

function filterSuppliers(
  suppliers: MasterDataSupplier[],
  query: string,
  filter: SupplierFilter,
  exposureBySupplierId: Map<
    string,
    { count: number; oldestDays: number; supplierId: string; total: number }
  >,
  procurementWorkSupplierNames: Set<string>,
) {
  const needle = query.trim().toLowerCase();

  return suppliers.filter((supplier) => {
    const exposure = exposureBySupplierId.get(supplier.id);
    const hasProcurementWork = procurementWorkSupplierNames.has(supplier.name);
    const hasSearchMatch =
      needle.length === 0 ||
      [
        supplier.name,
        supplier.code,
        supplier.email,
        supplier.phone,
        supplier.countryCode,
        supplier.currencyCode,
        exposure?.total ? "open payable" : undefined,
        hasProcurementWork ? "procurement work" : undefined,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));

    if (!hasSearchMatch) {
      return false;
    }

    if (filter === "open-payable") {
      return (exposure?.total ?? 0) > 0;
    }

    if (filter === "procurement-work") {
      return hasProcurementWork;
    }

    if (filter === "missing-contact") {
      return !supplier.email && !supplier.phone;
    }

    if (filter === "inactive") {
      return !supplier.isActive;
    }

    return true;
  });
}

async function loadSuppliersData(accessToken: string): Promise<SuppliersData> {
  const [suppliers, aging, orders, bills, payments, exceptions, usage] =
    await Promise.all([
      ordraApi.masterDataSuppliers(accessToken),
      ordraApi.payablesAging(accessToken),
      ordraApi.purchaseOrders(accessToken),
      ordraApi.supplierBills(accessToken),
      ordraApi.supplierPayments(accessToken),
      ordraApi.purchasingExceptions(accessToken),
      ordraApi.usageSummary(accessToken),
    ]);

  return { aging, bills, exceptions, orders, payments, suppliers, usage };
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

function PayableAgePanel({
  bars,
  total,
}: {
  bars: Array<{ label: string; value: string; weight: number }>;
  total: string;
}) {
  return (
    <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[var(--green-dark)] p-5 text-white shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className={`${displayFont} m-0 text-[1.18rem] font-[520]`}>
            Supplier balances by age
          </h2>
          <p className="mt-1 mb-0 text-sm text-[rgb(255_246_223_/_70%)]">
            See amounts not yet due and supplier bills overdue by 30, 60 or 90
            days.
          </p>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">
          {total}
        </span>
      </div>
      <div className="grid gap-4">
        {bars.map((bar) => (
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

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    return error.message;
  }

  return fallback;
}
