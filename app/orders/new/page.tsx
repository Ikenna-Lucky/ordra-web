"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  Package,
  Plus,
  ReceiptText,
  Trash2,
  UserRound,
  Warehouse,
} from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import {
  MasterDataCustomer,
  MasterDataProduct,
  MasterDataTaxCode,
  TenantStructure,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";
import { taxCodesFor, taxMinor, taxOptionLabel } from "@/lib/tax";
import {
  failureFeedback,
  successFeedback,
  warningFeedback,
  type Feedback,
} from "@/lib/feedback";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type OrderLineDraft = {
  discountMinor: number;
  productId: string;
  quantity: number;
  taxCodeId: string;
  unitPriceMinor: number;
};

type FormState = {
  branchId: string;
  currencyCode: string;
  customerId: string;
  dueDate: string;
  orderDate: string;
  reference: string;
  warehouseId: string;
};

type FormData = {
  customers: MasterDataCustomer[];
  products: MasterDataProduct[];
  structure: TenantStructure;
  taxCodes: MasterDataTaxCode[];
};

const today = new Date().toISOString().slice(0, 10);

export default function NewOrderPage() {
  const [data, setData] = useState<FormData | null>(null);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({
    branchId: "",
    currencyCode: "",
    customerId: "",
    dueDate: "",
    orderDate: today,
    reference: "",
    warehouseId: "",
  });
  const [lines, setLines] = useState<OrderLineDraft[]>([
    {
      discountMinor: 0,
      productId: "",
      quantity: 1,
      taxCodeId: "",
      unitPriceMinor: 0,
    },
  ]);
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const [submitState, setSubmitState] = useState<
    "idle" | "submitting" | "created" | "error"
  >("idle");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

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

    const orderIdToEdit = new URLSearchParams(window.location.search).get(
      "edit",
    );

    Promise.all([
      ordraApi.masterDataCustomers(session.accessToken),
      ordraApi.masterDataProducts(session.accessToken),
      ordraApi.masterDataTaxCodes(session.accessToken),
      ordraApi.tenantStructure(session.accessToken),
      ordraApi.me(session.accessToken),
      orderIdToEdit
        ? ordraApi.salesOrder(session.accessToken, orderIdToEdit)
        : Promise.resolve(null),
    ])
      .then(([customers, products, taxCodes, structure, me, orderToEdit]) => {
        if (!isMounted) {
          return;
        }

        const firstBranch = structure.branches.find(
          (branch) => branch.isActive,
        );
        const firstWarehouse = structure.warehouses.find(
          (warehouse) => warehouse.isActive,
        );
        const activeCustomer = customers.find((customer) => customer.isActive);
        const activeProduct = products.find((product) => product.isActive);

        setEditingOrderId(orderIdToEdit);
        setData({ customers, products, structure, taxCodes });
        setForm((current) => ({
          ...current,
          branchId: orderToEdit?.branchId ?? firstBranch?.id ?? "",
          currencyCode: orderToEdit?.currencyCode ?? me.tenant.baseCurrency,
          customerId: orderToEdit?.customerId ?? activeCustomer?.id ?? "",
          dueDate: dateInputValue(orderToEdit?.dueDate),
          orderDate:
            dateInputValue(orderToEdit?.orderDate) || current.orderDate,
          reference: orderToEdit?.reference ?? current.reference,
          warehouseId: orderToEdit?.warehouseId ?? firstWarehouse?.id ?? "",
        }));
        if (orderToEdit) {
          setLines(
            orderToEdit.lines.map((line) => ({
              discountMinor: line.discountMinor,
              productId: line.productId,
              quantity: Number(line.orderedQty),
              taxCodeId: line.taxCodeId ?? "",
              unitPriceMinor: line.unitPriceMinor,
            })),
          );
          if (orderToEdit.status !== "DRAFT") {
            setSubmitState("error");
            setFeedback(
              warningFeedback("Only draft sales orders can be edited."),
            );
          }
        } else {
          setLines((current) =>
            current.map((line, index) =>
              index === 0 && activeProduct
                ? {
                    ...line,
                    productId: activeProduct.id,
                    unitPriceMinor: activeProduct.sellingPriceMinor ?? 0,
                  }
                : line,
            ),
          );
        }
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
    () => buildOrderFormView(data, form, lines),
    [data, form, lines],
  );

  if (loadState === "loading") {
    return (
      <AppShell active="orders">
        <WorkspaceLoadingState label="Loading sales order setup" />
      </AppShell>
    );
  }

  async function submitOrder() {
    const session = readSession();

    if (!session) {
      setSubmitState("error");
      setFeedback(warningFeedback("Sign in before creating an order."));
      return;
    }

    if (!form.customerId || !form.branchId || !form.warehouseId) {
      setSubmitState("error");
      setFeedback(
        warningFeedback("Choose a customer, branch, and warehouse first."),
      );
      return;
    }

    const validLines = lines.filter(
      (line) => line.productId && line.quantity > 0,
    );

    if (validLines.length === 0) {
      setSubmitState("error");
      setFeedback(warningFeedback("Add at least one product line."));
      return;
    }

    setSubmitState("submitting");
    setFeedback(null);

    try {
      const body = {
        branchId: form.branchId,
        currencyCode: form.currencyCode || undefined,
        customerId: form.customerId,
        dueDate: form.dueDate || undefined,
        lines: validLines.map((line) => ({
          discountMinor: line.discountMinor || undefined,
          productId: line.productId,
          taxCodeId: line.taxCodeId || undefined,
          orderedQty: line.quantity,
          unitPriceMinor: line.unitPriceMinor,
        })),
        orderDate: form.orderDate || undefined,
        warehouseId: form.warehouseId,
      };
      const order = editingOrderId
        ? await ordraApi.updateSalesOrder(
            session.accessToken,
            editingOrderId,
            body,
          )
        : await ordraApi.createSalesOrder(session.accessToken, body);

      setSubmitState("created");
      setFeedback(
        successFeedback(
          editingOrderId
            ? `${order.reference} was updated.`
            : `${order.reference} was created as a draft order.`,
        ),
      );
    } catch (error) {
      setSubmitState("error");
      setFeedback(
        failureFeedback(
          error,
          editingOrderId
            ? "The order could not be updated."
            : "The order could not be created.",
        ),
      );
    }
  }

  return (
    <AppShell active="orders">
      {loadState === "error" ? (
        <AppNotice
          message="Order setup data could not be loaded from the backend."
          tone="error"
        />
      ) : null}

      {loadState === "signed-out" ? (
        <AppNotice message="Sign in to create a sales order." />
      ) : null}

      <section className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-6 shadow-[0_12px_35px_rgb(37_32_20_/_5%)] max-[760px]:grid-cols-1">
        <div>
          <Link
            className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)] no-underline"
            href="/orders"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Orders
          </Link>
          <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
            {editingOrderId ? "Edit sales order" : "New sales order"}
          </p>
          <h1
            className={`${displayFont} mt-3 mb-0 max-w-[820px] text-[2.85rem] font-[390] leading-[1.05] tracking-0 max-[760px]:text-[2.2rem]`}
          >
            {editingOrderId
              ? "Adjust the draft before approval, stock, and finance take over."
              : "Build the promise before stock, approval, and finance take over."}
          </h1>
        </div>
        <button
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white shadow-[0_14px_35px_rgb(0_87_67_/_16%)] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={submitState === "submitting" || loadState !== "ready"}
          onClick={submitOrder}
        >
          {submitState === "submitting"
            ? editingOrderId
              ? "Updating..."
              : "Creating..."
            : editingOrderId
              ? "Update draft"
              : "Create draft"}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>

      {feedback ? <AppNotice {...feedback} /> : null}

      <section className="grid grid-cols-[minmax(0,1fr)_minmax(320px,0.36fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Order details
            </h2>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              Draft
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 max-[760px]:grid-cols-1">
            <Field label="Reference" icon={ReceiptText}>
              <input
                className={inputClasses}
                readOnly
                value={
                  editingOrderId ? form.reference : "Assigned when created"
                }
              />
            </Field>
            <Field label="Customer" icon={UserRound}>
              <select
                className={inputClasses}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    customerId: event.target.value,
                  }))
                }
                value={form.customerId}
              >
                <option value="">Choose customer</option>
                {view.customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Branch" icon={Building2}>
              <select
                className={inputClasses}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    branchId: event.target.value,
                    warehouseId:
                      view.warehouses.find(
                        (warehouse) =>
                          warehouse.branchId === event.target.value,
                      )?.id ?? "",
                  }))
                }
                value={form.branchId}
              >
                <option value="">Choose branch</option>
                {view.branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Warehouse" icon={Warehouse}>
              <select
                className={inputClasses}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    warehouseId: event.target.value,
                  }))
                }
                value={form.warehouseId}
              >
                <option value="">Choose warehouse</option>
                {view.warehouses
                  .filter(
                    (warehouse) =>
                      !form.branchId || warehouse.branchId === form.branchId,
                  )
                  .map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Order date" icon={CalendarDays}>
              <input
                className={inputClasses}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    orderDate: event.target.value,
                  }))
                }
                type="date"
                value={form.orderDate}
              />
            </Field>
            <Field label="Due date" icon={CalendarDays}>
              <input
                className={inputClasses}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    dueDate: event.target.value,
                  }))
                }
                type="date"
                value={form.dueDate}
              />
            </Field>
          </div>
        </article>

        <aside className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
            Order total
          </h2>
          <div className="mt-5 grid gap-3">
            <SummaryRow label="Lines" value={String(view.lineCount)} />
            <SummaryRow
              label="Subtotal"
              value={formatMoney(view.subtotalMinor, view.currency)}
            />
            <SummaryRow
              label="Discount"
              value={formatMoney(view.discountMinor, view.currency)}
            />
            <SummaryRow
              label="Tax"
              value={formatMoney(view.taxMinor, view.currency)}
            />
            <div className="border-t border-[rgb(16_20_15_/_10%)] pt-3">
              <SummaryRow
                label="Draft total"
                strong
                value={formatMoney(view.grandTotalMinor, view.currency)}
              />
            </div>
          </div>
          <p className="mt-5 mb-0 text-sm leading-[1.55] text-[var(--muted)]">
            Tax is added to each line after its discount.
          </p>
        </aside>
      </section>

      <section className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
            Order lines
          </h2>
          <button
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-4 text-sm font-bold text-[var(--ink)]"
            onClick={() =>
              setLines((current) => [
                ...current,
                {
                  discountMinor: 0,
                  productId: view.products[0]?.id ?? "",
                  quantity: 1,
                  taxCodeId: current.at(-1)?.taxCodeId ?? "",
                  unitPriceMinor: view.products[0]?.sellingPriceMinor ?? 0,
                },
              ])
            }
          >
            <Plus size={16} aria-hidden="true" />
            Add line
          </button>
        </div>

        {view.products.length === 0 ? (
          <EmptyState message="Create at least one active product before raising orders." />
        ) : (
          <div className="grid gap-3">
            {lines.map((line, index) => (
              <div
                className="grid grid-cols-[minmax(200px,1.3fr)_100px_120px_120px_190px_42px] items-end gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-3 max-[1080px]:grid-cols-2 max-[620px]:grid-cols-1"
                key={`${index}-${line.productId}`}
              >
                <Field label="Product" icon={Package}>
                  <select
                    className={inputClasses}
                    onChange={(event) => {
                      const product = view.products.find(
                        (item) => item.id === event.target.value,
                      );
                      setLines((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? {
                                ...item,
                                productId: event.target.value,
                                unitPriceMinor: product?.sellingPriceMinor ?? 0,
                              }
                            : item,
                        ),
                      );
                    }}
                    value={line.productId}
                  >
                    <option value="">Choose product</option>
                    {view.products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.sku} - {product.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <MiniField label="Qty">
                  <input
                    className={inputClasses}
                    min="0.000001"
                    onChange={(event) =>
                      updateLine(index, "quantity", Number(event.target.value))
                    }
                    step="0.01"
                    type="number"
                    value={line.quantity}
                  />
                </MiniField>
                <MiniField label="Unit price">
                  <input
                    className={inputClasses}
                    min="0"
                    onChange={(event) =>
                      updateLine(
                        index,
                        "unitPriceMinor",
                        Math.round(Number(event.target.value) * 100),
                      )
                    }
                    step="0.01"
                    type="number"
                    value={minorToMajor(line.unitPriceMinor)}
                  />
                </MiniField>
                <MiniField label="Discount">
                  <input
                    className={inputClasses}
                    min="0"
                    onChange={(event) =>
                      updateLine(
                        index,
                        "discountMinor",
                        Math.round(Number(event.target.value) * 100),
                      )
                    }
                    step="0.01"
                    type="number"
                    value={minorToMajor(line.discountMinor)}
                  />
                </MiniField>
                <MiniField label="Tax">
                  <select
                    className={inputClasses}
                    onChange={(event) =>
                      updateLine(index, "taxCodeId", event.target.value)
                    }
                    value={line.taxCodeId}
                  >
                    <option value="">None</option>
                    {view.taxCodes.map((taxCode) => (
                      <option key={taxCode.id} value={taxCode.id}>
                        {taxOptionLabel(taxCode)}
                      </option>
                    ))}
                  </select>
                </MiniField>
                <button
                  aria-label="Remove line"
                  className="inline-flex size-10 items-center justify-center rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffaf1] text-[var(--muted)] disabled:opacity-40"
                  disabled={lines.length === 1}
                  onClick={() =>
                    setLines((current) =>
                      current.filter((_, itemIndex) => itemIndex !== index),
                    )
                  }
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );

  function updateLine<Key extends keyof OrderLineDraft>(
    index: number,
    key: Key,
    value: OrderLineDraft[Key],
  ) {
    setLines((current) =>
      current.map((line, itemIndex) =>
        itemIndex === index ? { ...line, [key]: value } : line,
      ),
    );
  }
}

function dateInputValue(value?: string | null) {
  return value ? value.slice(0, 10) : "";
}

const inputClasses =
  "min-h-11 w-full rounded-md border border-[var(--field-border)] bg-[#fffdf7] px-3 text-sm font-semibold text-[var(--ink)]";

function Field({
  children,
  icon: Icon,
  label,
}: {
  children: React.ReactNode;
  icon: typeof UserRound;
  label: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.08em] text-[var(--muted)]">
        <Icon size={14} aria-hidden="true" />
        {label}
      </span>
      {children}
    </label>
  );
}

function MiniField({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-xs font-black uppercase tracking-[0.08em] text-[var(--muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}

function EmptyState({ message }: { message: string }) {
  return <AppEmptyState message={message} />;
}

function SummaryRow({
  label,
  strong = false,
  value,
}: {
  label: string;
  strong?: boolean;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-semibold text-[var(--muted)]">{label}</span>
      <span
        className={
          strong
            ? "text-lg font-black text-[var(--ink)]"
            : "text-sm font-bold text-[var(--ink)]"
        }
      >
        {value}
      </span>
    </div>
  );
}

function buildOrderFormView(
  data: FormData | null,
  form: FormState,
  lines: OrderLineDraft[],
) {
  const products = data?.products.filter((product) => product.isActive) ?? [];
  const lineTotal = (line: OrderLineDraft) =>
    Math.round(line.quantity * line.unitPriceMinor) - line.discountMinor;
  const subtotalMinor = lines.reduce(
    (total, line) => total + lineTotal(line),
    0,
  );
  const taxTotalMinor = lines.reduce(
    (total, line) =>
      total +
      taxMinor(
        lineTotal(line),
        data?.taxCodes.find(({ id }) => id === line.taxCodeId)?.ratePercent ??
          0,
      ),
    0,
  );
  const discountMinor = lines.reduce(
    (total, line) => total + line.discountMinor,
    0,
  );

  return {
    branches:
      data?.structure.branches.filter((branch) => branch.isActive) ?? [],
    currency: form.currencyCode || "USD",
    customers: data?.customers.filter((customer) => customer.isActive) ?? [],
    discountMinor,
    grandTotalMinor: Math.max(0, subtotalMinor) + taxTotalMinor,
    lineCount: lines.filter((line) => line.productId && line.quantity > 0)
      .length,
    products,
    subtotalMinor: Math.max(0, subtotalMinor + discountMinor),
    taxCodes: taxCodesFor(
      data?.taxCodes ?? [],
      form.orderDate,
      lines.map((line) => line.taxCodeId),
    ),
    taxMinor: taxTotalMinor,
    warehouses:
      data?.structure.warehouses.filter((warehouse) => warehouse.isActive) ??
      [],
  };
}

function minorToMajor(value: number) {
  return Number((value / 100).toFixed(2));
}

function formatMoney(valueMinor: number, currencyCode: string) {
  return new Intl.NumberFormat("en", {
    currency: currencyCode,
    trailingZeroDisplay: "stripIfInteger",
    style: "currency",
  }).format(valueMinor / 100);
}
