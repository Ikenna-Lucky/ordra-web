"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BadgeDollarSign,
  Boxes,
  CheckCircle2,
  Edit3,
  Layers3,
  PackageSearch,
  Ruler,
  Save,
  Search,
  Tags,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useWorkflowRefresh } from "@/components/app/workflow-refresh";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  InventoryAvailabilityRow,
  MasterDataProduct,
  MasterDataProductCategory,
  MasterDataPriceList,
  MasterDataTaxCode,
  MasterDataUnit,
  UsageSummary,
  ApiError,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type ProductsData = {
  availability: InventoryAvailabilityRow[];
  categories: MasterDataProductCategory[];
  priceLists: MasterDataPriceList[];
  products: MasterDataProduct[];
  taxCodes: MasterDataTaxCode[];
  units: MasterDataUnit[];
  usage: UsageSummary;
};

type ProductForm = {
  baseUnitId: string;
  categoryId: string;
  currencyCode: string;
  name: string;
  productType: "NON_STOCK" | "SERVICE" | "STOCKED";
  reorderLevel: string;
  sellingPrice: string;
  sku: string;
};

type UnitForm = {
  baseDimension: string;
  code: string;
  name: string;
};

type CategoryForm = {
  code: string;
  name: string;
};

type PriceListForm = {
  code: string;
  currencyCode: string;
  isDefault: boolean;
  name: string;
};

type PriceListItemForm = {
  effectiveFrom: string;
  effectiveTo: string;
  priceListId: string;
  productId: string;
  unitPrice: string;
};

type ProductFilter =
  | "all"
  | "stocked"
  | "service"
  | "missing-price"
  | "inactive";

const productFilters: Array<{ label: string; value: ProductFilter }> = [
  { label: "All", value: "all" },
  { label: "Stock-tracked", value: "stocked" },
  { label: "Service", value: "service" },
  { label: "Missing price", value: "missing-price" },
  { label: "Inactive", value: "inactive" },
];

const productTypeOptions = [
  { label: "Stock-tracked", value: "STOCKED" },
  { label: "Service", value: "SERVICE" },
  { label: "Not stock-tracked", value: "NON_STOCK" },
];

export default function ProductsPage() {
  const workflow = useWorkflowRefresh();
  const [data, setData] = useState<ProductsData | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [formState, setFormState] = useState<
    | "creating-category"
    | "creating-price-list"
    | "creating-price-list-item"
    | "creating-unit"
    | "deactivating-product"
    | "idle"
    | "saving-product"
  >("idle");
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "warning">(
    "warning",
  );
  const [categoryForm, setCategoryForm] = useState<CategoryForm>({
    code: "",
    name: "",
  });
  const [priceListForm, setPriceListForm] = useState<PriceListForm>({
    code: "",
    currencyCode: "",
    isDefault: false,
    name: "",
  });
  const [priceListItemForm, setPriceListItemForm] = useState<PriceListItemForm>(
    {
      effectiveFrom: new Date().toISOString().slice(0, 10),
      effectiveTo: "",
      priceListId: "",
      productId: "",
      unitPrice: "",
    },
  );
  const [productForm, setProductForm] = useState<ProductForm>({
    baseUnitId: "",
    categoryId: "",
    currencyCode: "",
    name: "",
    productType: "STOCKED",
    reorderLevel: "0",
    sellingPrice: "",
    sku: "",
  });
  const [productFilter, setProductFilter] = useState<ProductFilter>("all");
  const [productQuery, setProductQuery] = useState("");
  const [unitForm, setUnitForm] = useState<UnitForm>({
    baseDimension: "quantity",
    code: "",
    name: "",
  });

  function applyProductsData(loadedData: ProductsData) {
    setData(loadedData);
    setProductForm((current) => ({
      ...current,
      baseUnitId: current.baseUnitId || loadedData.units[0]?.id || "",
      categoryId: current.categoryId || loadedData.categories[0]?.id || "",
      currencyCode:
        current.currencyCode || loadedData.products[0]?.currencyCode || "",
    }));
    setPriceListForm((current) => ({
      ...current,
      currencyCode:
        current.currencyCode ||
        loadedData.priceLists[0]?.currencyCode ||
        loadedData.products[0]?.currencyCode ||
        "",
    }));
    setPriceListItemForm((current) => ({
      ...current,
      priceListId: current.priceListId || loadedData.priceLists[0]?.id || "",
      productId: current.productId || loadedData.products[0]?.id || "",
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

    loadProductsData(session.accessToken)
      .then((loadedData) => {
        if (!isMounted) {
          return;
        }

        applyProductsData(loadedData);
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
    () => buildProductsView(data, productQuery, productFilter),
    [data, productFilter, productQuery],
  );

  if (loadState === "loading") {
    return (
      <AppShell active="products">
        <WorkspaceLoadingState label="Loading your products" />
      </AppShell>
    );
  }

  async function refreshProducts(accessToken: string) {
    const loadedData = await loadProductsData(accessToken);
    applyProductsData(loadedData);
    setLoadState("ready");
  }

  function startEditProduct(product: MasterDataProduct) {
    setEditingProductId(product.id);
    setProductForm({
      baseUnitId: product.baseUnitId,
      categoryId: product.category?.id ?? "",
      currencyCode: product.currencyCode,
      name: product.name,
      productType: product.productType as ProductForm["productType"],
      reorderLevel: String(product.reorderLevel ?? 0),
      sellingPrice:
        product.sellingPriceMinor === null ||
        product.sellingPriceMinor === undefined
          ? ""
          : String(product.sellingPriceMinor / 100),
      sku: product.sku,
    });
    setMessage("");
    setMessageTone("warning");
  }

  function cancelEditProduct() {
    setEditingProductId(null);
    setProductForm((current) => ({
      ...current,
      name: "",
      reorderLevel: "0",
      sellingPrice: "",
      sku: "",
    }));
  }

  async function saveProduct() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("saving-product");
    setMessage("");
    setMessageTone("warning");

    try {
      const body = {
        baseUnitId: productForm.baseUnitId,
        categoryId: productForm.categoryId || undefined,
        currencyCode:
          productForm.currencyCode.trim().toUpperCase() || undefined,
        name: productForm.name.trim(),
        productType: productForm.productType,
        reorderLevel: Number(productForm.reorderLevel || 0),
        sellingPriceMinor: productForm.sellingPrice
          ? Math.round(Number(productForm.sellingPrice) * 100)
          : undefined,
        sku: productForm.sku.trim().toUpperCase(),
      };

      if (editingProductId) {
        await ordraApi.updateMasterDataProduct(
          session.accessToken,
          editingProductId,
          body,
        );
      } else {
        await ordraApi.createMasterDataProduct(session.accessToken, body);
      }

      await workflow.refresh(() => refreshProducts(session.accessToken));
      setEditingProductId(null);
      setProductForm((current) => ({
        ...current,
        name: "",
        reorderLevel: "0",
        sellingPrice: "",
        sku: "",
      }));
      setMessage(editingProductId ? "Product updated." : "Product created.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(
        errorMessage(
          error,
          "We couldn’t save this product. Check the details and try again.",
        ),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function deactivateProduct(productId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("deactivating-product");
    setMessage("");
    setMessageTone("warning");

    try {
      await ordraApi.deactivateMasterDataProduct(
        session.accessToken,
        productId,
      );
      await workflow.refresh(() => refreshProducts(session.accessToken));
      if (editingProductId === productId) {
        cancelEditProduct();
      }
      setMessage("Product deactivated.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(
        errorMessage(
          error,
          "We couldn’t deactivate this product. Please try again.",
        ),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createUnit() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-unit");
    setMessage("");
    setMessageTone("warning");

    try {
      await ordraApi.createMasterDataUnit(session.accessToken, {
        baseDimension: unitForm.baseDimension.trim() || undefined,
        code: unitForm.code.trim().toUpperCase(),
        name: unitForm.name.trim(),
      });
      await workflow.refresh(() => refreshProducts(session.accessToken));
      setUnitForm({ baseDimension: "quantity", code: "", name: "" });
      setMessage("Unit of measure added.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(
        errorMessage(
          error,
          "We couldn’t add this unit of measure. Please check the details and try again.",
        ),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createCategory() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-category");
    setMessage("");
    setMessageTone("warning");

    try {
      await ordraApi.createMasterDataProductCategory(session.accessToken, {
        code: categoryForm.code.trim().toUpperCase() || undefined,
        name: categoryForm.name.trim(),
      });
      await workflow.refresh(() => refreshProducts(session.accessToken));
      setCategoryForm({ code: "", name: "" });
      setMessage("Product category created.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(
        errorMessage(
          error,
          "We couldn’t add this category. Check its name and code, then try again.",
        ),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createPriceList() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-price-list");
    setMessage("");
    setMessageTone("warning");

    try {
      const priceList = await ordraApi.createMasterDataPriceList(
        session.accessToken,
        {
          code: priceListForm.code.trim().toUpperCase(),
          currencyCode:
            priceListForm.currencyCode.trim().toUpperCase() || undefined,
          isDefault: priceListForm.isDefault,
          name: priceListForm.name.trim(),
        },
      );
      await workflow.refresh(() => refreshProducts(session.accessToken));
      setPriceListForm((current) => ({
        ...current,
        code: "",
        isDefault: false,
        name: "",
      }));
      setPriceListItemForm((current) => ({
        ...current,
        priceListId: priceList.id,
      }));
      setMessage("Price list created.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(
        errorMessage(
          error,
          "We couldn’t create this price list. Check the details and try again.",
        ),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createPriceListItem() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-price-list-item");
    setMessage("");
    setMessageTone("warning");

    try {
      await ordraApi.createMasterDataPriceListItem(
        session.accessToken,
        priceListItemForm.priceListId,
        {
          effectiveFrom: priceListItemForm.effectiveFrom || undefined,
          effectiveTo: priceListItemForm.effectiveTo || undefined,
          productId: priceListItemForm.productId,
          unitPriceMinor: Math.round(Number(priceListItemForm.unitPrice) * 100),
        },
      );
      await workflow.refresh(() => refreshProducts(session.accessToken));
      setPriceListItemForm((current) => ({
        ...current,
        effectiveTo: "",
        unitPrice: "",
      }));
      setMessage("Product price added to the price list.");
      setMessageTone("success");
    } catch (error) {
      setMessageTone("warning");
      setMessage(
        errorMessage(
          error,
          "We couldn’t add this product price. Please check the details and try again.",
        ),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  return (
    <AppShell active="products">
      {loadState === "error" ? (
        <Notice message="We couldn’t load your products. Please refresh the page to try again." />
      ) : null}

      {message ? <AppNotice message={message} tone={messageTone} /> : null}
      {workflow.notice}

      <section className="grid grid-cols-[minmax(320px,0.38fr)_minmax(0,0.62fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Product setup checks
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Check for missing details before using products in orders.
              </p>
            </div>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.readyPercent}
            </span>
          </div>

          <div className="grid gap-3">
            {view.readiness.map((item) => (
              <div
                className="grid grid-cols-[34px_minmax(0,1fr)_auto] items-start gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-3"
                key={item.label}
              >
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]">
                  <item.Icon size={16} aria-hidden="true" />
                </span>
                <div>
                  <strong className="block text-sm">{item.label}</strong>
                  <span className="text-sm text-[var(--muted)]">
                    {item.detail}
                  </span>
                </div>
                <StatusPill state={item.state} />
              </div>
            ))}
          </div>
        </article>

        <article className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Products
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[850px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
            >
              Products
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
              Manage your product list, selling prices and stock settings.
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
                    danger ? "text-[var(--amber)]" : "text-[#15934a]"
                  }`}
                >
                  {data ? note : "Available when your products are loaded"}
                </p>
              </article>
            ))}
          </div>
        </article>
      </section>

      <section className="grid grid-cols-[minmax(300px,0.34fr)_minmax(0,0.66fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Products by category
            </h2>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.categoryRows.length} groups
            </span>
          </div>

          {view.categoryRows.length > 0 ? (
            <div className="grid gap-3">
              {view.categoryRows.map((category) => (
                <div
                  className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4"
                  key={category.name}
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <strong className="block text-sm">{category.name}</strong>
                      <span className="text-sm text-[var(--muted)]">
                        {category.active} active / {category.total} total
                      </span>
                    </div>
                    <strong className="text-sm">
                      {category.stocked} stocked
                    </strong>
                  </div>
                  <span className="block h-2 rounded-full bg-[rgb(16_20_15_/_7%)]">
                    <span
                      className="block h-2 rounded-full bg-[var(--green)]"
                      style={{ width: `${category.weight}%` }}
                    />
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <AppEmptyState
              title={data ? "No records yet" : "Not available yet"}
              message={
                data
                  ? "Product categories will appear once products are created."
                  : "Your products will appear here when your workspace is connected."
              }
            />
          )}
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                {editingProductId ? "Edit product" : "Create product"}
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Add the product details your sales, purchasing and warehouse
                teams use.
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2 max-[760px]:justify-start">
              {editingProductId ? (
                <button
                  className="min-h-10 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-4 text-sm font-semibold text-[var(--muted)]"
                  onClick={cancelEditProduct}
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
                  !productForm.sku.trim() ||
                  !productForm.name.trim() ||
                  !productForm.baseUnitId
                }
                onClick={saveProduct}
                type="button"
              >
                <Save size={16} aria-hidden="true" />
                {formState === "saving-product"
                  ? "Saving"
                  : editingProductId
                    ? "Save changes"
                    : "Create product"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 max-[980px]:grid-cols-2 max-[620px]:grid-cols-1">
            <FormField
              label="Product code (SKU)"
              onChange={(value) =>
                setProductForm((current) => ({ ...current, sku: value }))
              }
              value={productForm.sku}
            />
            <FormField
              label="Product name"
              onChange={(value) =>
                setProductForm((current) => ({ ...current, name: value }))
              }
              value={productForm.name}
            />
            <FormSelect
              label="Type"
              onChange={(value) =>
                setProductForm((current) => ({
                  ...current,
                  productType: value as ProductForm["productType"],
                }))
              }
              options={productTypeOptions}
              value={productForm.productType}
            />
            <FormSelect
              label="Stock unit"
              onChange={(value) =>
                setProductForm((current) => ({ ...current, baseUnitId: value }))
              }
              options={view.unitOptions}
              value={productForm.baseUnitId}
            />
            <FormSelect
              label="Category"
              onChange={(value) =>
                setProductForm((current) => ({ ...current, categoryId: value }))
              }
              options={view.categoryOptions}
              value={productForm.categoryId}
            />
            <FormField
              label="Selling price"
              onChange={(value) =>
                setProductForm((current) => ({
                  ...current,
                  sellingPrice: value,
                }))
              }
              type="number"
              value={productForm.sellingPrice}
            />
            <FormField
              label="Currency"
              onChange={(value) =>
                setProductForm((current) => ({
                  ...current,
                  currencyCode: value,
                }))
              }
              value={productForm.currencyCode}
            />
            <FormField
              label="Reorder level"
              onChange={(value) =>
                setProductForm((current) => ({
                  ...current,
                  reorderLevel: value,
                }))
              }
              type="number"
              value={productForm.reorderLevel}
            />
          </div>

          {view.unitOptions.length === 0 ? (
            <p className="mt-3 mb-0 text-sm font-semibold text-[var(--amber)]">
              Add a unit of measure before creating products.
            </p>
          ) : null}
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Product list
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Find products by code, category, price and availability.
              </p>
            </div>
            <span className="rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 py-2 text-sm font-bold text-[var(--muted)]">
              {view.productRows.length} of {view.productTotal} visible
            </span>
          </div>

          <div className="mb-4 grid gap-3">
            <label className="grid grid-cols-[18px_minmax(0,1fr)] items-center gap-2 rounded-[12px] border border-[rgb(16_20_15_/_9%)] bg-[#fffdf7] px-3 py-2 text-sm text-[var(--muted)]">
              <Search size={16} aria-hidden="true" />
              <input
                className="min-w-0 bg-transparent text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
                onChange={(event) => setProductQuery(event.target.value)}
                placeholder="Search product code, name, category or unit"
                type="search"
                value={productQuery}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {productFilters.map((filter) => (
                <button
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    productFilter === filter.value
                      ? "border-[var(--green)] bg-[rgb(0_123_95_/_10%)] text-[var(--green-dark)]"
                      : "border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] text-[var(--muted)] hover:border-[rgb(0_123_95_/_30%)] hover:text-[var(--green-dark)]"
                  }`}
                  key={filter.value}
                  onClick={() => setProductFilter(filter.value)}
                  type="button"
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {view.productRows.length > 0 ? (
            <div className="grid gap-2">
              {view.productRows.map((product) => (
                <div
                  className="grid grid-cols-[minmax(160px,0.8fr)_minmax(0,1fr)_110px_100px_auto_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[1120px]:grid-cols-2 max-[560px]:grid-cols-1"
                  key={product.id}
                >
                  <div>
                    <strong className="block">{product.sku}</strong>
                    <span className="text-[var(--muted)]">{product.type}</span>
                  </div>
                  <div>
                    <strong className="block font-semibold">
                      {product.name}
                    </strong>
                    <span className="text-[var(--muted)]">
                      {product.category}
                    </span>
                  </div>
                  <span className="font-semibold">{product.unit}</span>
                  <span className="font-semibold">{product.price}</span>
                  <StatusPill state={product.state} />
                  <div className="flex justify-end gap-2 max-[1120px]:justify-start">
                    <button
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-xs font-bold text-[var(--green-dark)]"
                      onClick={() => startEditProduct(product.raw)}
                      type="button"
                    >
                      <Edit3 size={14} aria-hidden="true" />
                      Edit
                    </button>
                    {product.raw.isActive ? (
                      <button
                        className="min-h-9 cursor-pointer rounded-md border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_8%)] px-3 text-xs font-bold text-[var(--amber)] disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={workflow.blocked || formState !== "idle"}
                        onClick={() => deactivateProduct(product.id)}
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
                  ? "No products yet. Add your first product to start managing stock and sales."
                  : "Your products will appear here when your workspace is connected."
              }
            />
          )}
        </article>
      </section>

      <section className="grid gap-4">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Product settings
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Manage units of measure, product categories and price lists.
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2 max-[760px]:justify-start">
              <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
                {view.priceListMeta}
              </span>
              <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
                {view.activeTaxCodes} active taxes
              </span>
            </div>
          </div>

          <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1.15fr)] gap-4 max-[1180px]:grid-cols-1">
            <div className="grid min-w-0 content-start gap-4 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
              <div>
                <strong className="block">Units and categories</strong>
                <span className="text-sm text-[var(--muted)]">
                  Units and categories used by product records.
                </span>
              </div>

              <div className="grid gap-3">
                <div className="grid gap-2">
                  <FormField
                    label="Unit code"
                    onChange={(value) =>
                      setUnitForm((current) => ({ ...current, code: value }))
                    }
                    value={unitForm.code}
                  />
                  <FormField
                    label="Unit name"
                    onChange={(value) =>
                      setUnitForm((current) => ({ ...current, name: value }))
                    }
                    value={unitForm.name}
                  />
                  <FormField
                    label="Measurement type (optional)"
                    onChange={(value) =>
                      setUnitForm((current) => ({
                        ...current,
                        baseDimension: value,
                      }))
                    }
                    value={unitForm.baseDimension}
                  />
                  <button
                    className="min-h-10 cursor-pointer rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={
                      workflow.blocked ||
                      formState !== "idle" ||
                      !unitForm.code.trim() ||
                      !unitForm.name.trim()
                    }
                    onClick={createUnit}
                    type="button"
                  >
                    {formState === "creating-unit" ? "Adding" : "Add unit"}
                  </button>
                </div>

                <div className="grid gap-2 border-t border-[rgb(16_20_15_/_8%)] pt-3">
                  <FormField
                    label="Category code"
                    onChange={(value) =>
                      setCategoryForm((current) => ({
                        ...current,
                        code: value,
                      }))
                    }
                    value={categoryForm.code}
                  />
                  <FormField
                    label="Category name"
                    onChange={(value) =>
                      setCategoryForm((current) => ({
                        ...current,
                        name: value,
                      }))
                    }
                    value={categoryForm.name}
                  />
                  <button
                    className="min-h-10 cursor-pointer rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={
                      workflow.blocked ||
                      formState !== "idle" ||
                      !categoryForm.name.trim()
                    }
                    onClick={createCategory}
                    type="button"
                  >
                    {formState === "creating-category"
                      ? "Adding"
                      : "Add category"}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid min-w-0 content-start gap-4 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
              <div>
                <strong className="block">Price list</strong>
                <span className="text-sm text-[var(--muted)]">
                  Create a named price list for the prices your team uses when
                  selling.
                </span>
              </div>

              <div className="grid gap-3">
                <div className="grid grid-cols-1 gap-2 max-[620px]:grid-cols-1">
                  <FormField
                    label="List code"
                    onChange={(value) =>
                      setPriceListForm((current) => ({
                        ...current,
                        code: value,
                      }))
                    }
                    value={priceListForm.code}
                  />
                  <FormField
                    label="List name"
                    onChange={(value) =>
                      setPriceListForm((current) => ({
                        ...current,
                        name: value,
                      }))
                    }
                    value={priceListForm.name}
                  />
                </div>
                <div className="grid grid-cols-1 items-end gap-3 max-[620px]:grid-cols-1">
                  <FormField
                    label="Currency"
                    onChange={(value) =>
                      setPriceListForm((current) => ({
                        ...current,
                        currencyCode: value,
                      }))
                    }
                    value={priceListForm.currencyCode}
                  />
                  <label className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)]">
                    <input
                      checked={priceListForm.isDefault}
                      className="size-4 accent-[var(--green-dark)]"
                      onChange={(event) =>
                        setPriceListForm((current) => ({
                          ...current,
                          isDefault: event.target.checked,
                        }))
                      }
                      type="checkbox"
                    />
                    Use as the default price list
                  </label>
                </div>
                <button
                  className="min-h-10 cursor-pointer rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={
                    workflow.blocked ||
                    formState !== "idle" ||
                    !priceListForm.code.trim() ||
                    !priceListForm.name.trim()
                  }
                  onClick={createPriceList}
                  type="button"
                >
                  {formState === "creating-price-list"
                    ? "Creating"
                    : "Create price list"}
                </button>
              </div>
            </div>

            <div className="grid min-w-0 content-start gap-4 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
              <div>
                <strong className="block">Add a product price</strong>
                <span className="text-sm text-[var(--muted)]">
                  Choose a product and price list, then set its price and the
                  dates it applies.
                </span>
              </div>

              <div className="grid gap-3">
                <div className="grid grid-cols-1 gap-2 max-[620px]:grid-cols-1">
                  <FormSelect
                    label="Price list"
                    onChange={(value) =>
                      setPriceListItemForm((current) => ({
                        ...current,
                        priceListId: value,
                      }))
                    }
                    options={view.priceListOptions}
                    value={priceListItemForm.priceListId}
                  />
                  <FormSelect
                    label="Product"
                    onChange={(value) =>
                      setPriceListItemForm((current) => ({
                        ...current,
                        productId: value,
                      }))
                    }
                    options={view.productOptions}
                    value={priceListItemForm.productId}
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 max-[760px]:grid-cols-1">
                  <FormField
                    label="Unit price"
                    onChange={(value) =>
                      setPriceListItemForm((current) => ({
                        ...current,
                        unitPrice: value,
                      }))
                    }
                    type="number"
                    value={priceListItemForm.unitPrice}
                  />
                  <FormField
                    label="Start date"
                    onChange={(value) =>
                      setPriceListItemForm((current) => ({
                        ...current,
                        effectiveFrom: value,
                      }))
                    }
                    type="date"
                    value={priceListItemForm.effectiveFrom}
                  />
                  <FormField
                    label="End date (optional)"
                    onChange={(value) =>
                      setPriceListItemForm((current) => ({
                        ...current,
                        effectiveTo: value,
                      }))
                    }
                    type="date"
                    value={priceListItemForm.effectiveTo}
                  />
                </div>
                <button
                  className="min-h-10 cursor-pointer rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={
                    workflow.blocked ||
                    formState !== "idle" ||
                    !priceListItemForm.priceListId ||
                    !priceListItemForm.productId ||
                    Number(priceListItemForm.unitPrice) < 0 ||
                    priceListItemForm.unitPrice.trim() === ""
                  }
                  onClick={createPriceListItem}
                  type="button"
                >
                  {formState === "creating-price-list-item"
                    ? "Adding"
                    : "Add price"}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-3 max-[1080px]:grid-cols-2 max-[620px]:grid-cols-1">
            {view.unitRows.map((row) => (
              <div
                className="grid min-h-[92px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4 text-sm"
                key={row.label}
              >
                <div>
                  <strong className="block">{row.label}</strong>
                  <span className="text-[var(--muted)]">{row.detail}</span>
                </div>
                <strong>{row.value}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Products running low
            </h2>
            <span className="rounded-full bg-[rgb(185_108_0_/_10%)] px-3 py-1 text-xs font-bold text-[var(--amber)]">
              {data
                ? `${view.lowStockRows.length} low-stock alerts`
                : "Not available yet"}
            </span>
          </div>

          {view.lowStockRows.length > 0 ? (
            <div className="grid gap-2">
              {view.lowStockRows.map((row) => (
                <div
                  className="grid grid-cols-[minmax(140px,0.8fr)_minmax(0,1fr)_repeat(3,92px)] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[860px]:grid-cols-2 max-[560px]:grid-cols-1"
                  key={`${row.productId}-${row.warehouse}`}
                >
                  <div>
                    <strong className="block">{row.sku}</strong>
                    <span className="text-[var(--muted)]">{row.name}</span>
                  </div>
                  <span className="text-[var(--muted)]">{row.warehouse}</span>
                  <MiniStat label="Available" value={row.available} />
                  <MiniStat label="Set aside for orders" value={row.reserved} />
                  <MiniStat label="Reorder level" value={row.reorder} />
                </div>
              ))}
            </div>
          ) : (
            <AppEmptyState
              title={data ? "No records yet" : "Not available yet"}
              message={
                data
                  ? "Products appear here when available stock falls below the reorder level you set."
                  : "Your products will appear here when your workspace is connected."
              }
            />
          )}
        </article>
      </section>
    </AppShell>
  );
}

function buildProductsView(
  data: ProductsData | null,
  productQuery: string,
  productFilter: ProductFilter,
) {
  const products = data?.products ?? [];
  const availability = data?.availability ?? [];
  const activeProducts = products.filter((product) => product.isActive);
  const stockedProducts = products.filter(
    (product) => product.productType === "STOCKED",
  );
  const productsWithoutPrice = products.filter(
    (product) => (product.sellingPriceMinor ?? 0) <= 0,
  );
  const productsWithoutCategory = products.filter(
    (product) => !product.category,
  );
  const productsWithUnit = products.filter((product) => product.baseUnit);
  const currency = products[0]?.currencyCode ?? "USD";
  const readyCount = products.filter(
    (product) =>
      product.isActive &&
      product.baseUnit &&
      (product.productType !== "STOCKED" ||
        Number(product.reorderLevel) >= 0) &&
      (product.sellingPriceMinor ?? 0) > 0,
  ).length;
  const readyPercent =
    products.length > 0
      ? `${Math.round((readyCount / products.length) * 100)}% ready`
      : "No products";
  const stockStateByProduct = stockStates(availability);
  const filteredProducts = filterProducts(
    products,
    productQuery,
    productFilter,
    stockStateByProduct,
  );

  return {
    activeTaxCodes: String(
      (data?.taxCodes ?? []).filter((tax) => tax.isActive).length,
    ),
    categoryOptions: [
      { label: "No category", value: "" },
      ...(data?.categories ?? [])
        .filter((category) => category.isActive)
        .map((category) => ({
          label: category.code
            ? `${category.code} - ${category.name}`
            : category.name,
          value: category.id,
        })),
    ],
    categoryRows: categoryRows(products),
    lowStockRows: lowStockRows(availability),
    metrics: [
      {
        Icon: Tags,
        danger: products.length === 0,
        label: "Products",
        note: `${activeProducts.length} active`,
        value: String(products.length),
      },
      {
        Icon: Boxes,
        danger: false,
        label: "Stock-tracked products",
        note: `${data?.usage.masterData.serviceProducts ?? 0} services`,
        value: String(
          data?.usage.masterData.stockedProducts ?? stockedProducts.length,
        ),
      },
      {
        Icon: BadgeDollarSign,
        danger: productsWithoutPrice.length > 0,
        label: "Missing price",
        note: "Selling price required for sales",
        value: String(productsWithoutPrice.length),
      },
      {
        Icon: Layers3,
        danger: productsWithoutCategory.length > 0,
        label: "Uncategorized",
        note: "Add a category to group products in reports",
        value: String(productsWithoutCategory.length),
      },
    ] satisfies Array<{
      danger: boolean;
      Icon: LucideIcon;
      label: string;
      note: string;
      value: string;
    }>,
    productRows: filteredProducts.slice(0, 20).map((product) => ({
      category: product.category?.name ?? "No category",
      id: product.id,
      name: product.name,
      price:
        product.sellingPriceMinor === null ||
        product.sellingPriceMinor === undefined
          ? "-"
          : formatMoney(product.sellingPriceMinor, product.currencyCode),
      raw: product,
      sku: product.sku,
      state: productState(product, stockStateByProduct),
      type: humanize(product.productType),
      unit: product.baseUnit?.code ?? "-",
    })),
    priceListMeta: `${data?.priceLists.length ?? 0} lists`,
    priceListOptions: [
      { label: "Choose price list", value: "" },
      ...(data?.priceLists ?? [])
        .filter((list) => list.isActive)
        .map((list) => ({
          label: `${list.code} - ${list.name}`,
          value: list.id,
        })),
    ],
    productOptions: [
      { label: "Choose product", value: "" },
      ...activeProducts.map((product) => ({
        label: `${product.sku} - ${product.name}`,
        value: product.id,
      })),
    ],
    productTotal: products.length,
    readiness: [
      {
        Icon: CheckCircle2,
        detail: `${readyCount} of ${products.length} products have the required details`,
        label: "Complete product details",
        state:
          readyCount === products.length && products.length > 0
            ? "Clear"
            : "Review",
      },
      {
        Icon: BadgeDollarSign,
        detail: `${productsWithoutPrice.length} products have no selling price`,
        label: "Sales pricing",
        state: productsWithoutPrice.length === 0 ? "Clear" : "Open",
      },
      {
        Icon: Ruler,
        detail: `${productsWithUnit.length} products have a stock unit`,
        label: "Units of measure",
        state:
          productsWithUnit.length === products.length && products.length > 0
            ? "Clear"
            : "Review",
      },
      {
        Icon: PackageSearch,
        detail: `${availability.length} stock records across warehouses`,
        label: "Stock availability",
        state: availability.length > 0 ? "Live" : "Waiting",
      },
    ],
    readyPercent,
    unitOptions: (data?.units ?? [])
      .filter((unit) => unit.isActive)
      .map((unit) => ({
        label: `${unit.code} - ${unit.name}`,
        value: unit.id,
      })),
    unitRows: unitRows(products, currency, data?.taxCodes ?? []),
  };
}

async function loadProductsData(accessToken: string): Promise<ProductsData> {
  const [
    products,
    availability,
    taxCodes,
    usage,
    units,
    categories,
    priceLists,
  ] = await Promise.all([
    ordraApi.masterDataProducts(accessToken),
    ordraApi.inventoryAvailability(accessToken),
    ordraApi.masterDataTaxCodes(accessToken),
    ordraApi.usageSummary(accessToken),
    ordraApi.masterDataUnits(accessToken),
    ordraApi.masterDataProductCategories(accessToken),
    ordraApi.masterDataPriceLists(accessToken),
  ]);

  return {
    availability,
    categories,
    priceLists,
    products,
    taxCodes,
    units,
    usage,
  };
}

function filterProducts(
  products: MasterDataProduct[],
  query: string,
  filter: ProductFilter,
  stockStateByProduct: Map<string, string>,
) {
  const needle = query.trim().toLowerCase();

  return products.filter((product) => {
    const hasSearchMatch =
      needle.length === 0 ||
      [
        product.sku,
        product.name,
        product.productType,
        product.baseUnit?.code,
        product.category?.name,
        stockStateByProduct.get(product.id),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));

    if (!hasSearchMatch) {
      return false;
    }

    if (filter === "stocked") {
      return product.productType === "STOCKED";
    }

    if (filter === "service") {
      return product.productType === "SERVICE";
    }

    if (filter === "missing-price") {
      return (product.sellingPriceMinor ?? 0) <= 0;
    }

    if (filter === "inactive") {
      return !product.isActive;
    }

    return true;
  });
}

function stockStates(availability: InventoryAvailabilityRow[]) {
  const states = new Map<string, string>();

  availability.forEach((row) => {
    const available = Number(row.availableQty);
    const reorder = Number(row.product.reorderLevel ?? 0);
    const current = states.get(row.productId);

    if (reorder > 0 && available <= reorder) {
      states.set(row.productId, "Low stock");
      return;
    }

    if (!current) {
      states.set(row.productId, "Stock live");
    }
  });

  return states;
}

function productState(
  product: MasterDataProduct,
  stockStateByProduct: Map<string, string>,
) {
  if (!product.isActive) {
    return "Inactive";
  }

  if (product.productType === "SERVICE") {
    return "Service";
  }

  return stockStateByProduct.get(product.id) ?? "No stock recorded";
}

function categoryRows(products: MasterDataProduct[]) {
  const groups = new Map<
    string,
    { active: number; stocked: number; total: number }
  >();

  products.forEach((product) => {
    const name = product.category?.name ?? "No category";
    const group = groups.get(name) ?? { active: 0, stocked: 0, total: 0 };
    groups.set(name, {
      active: group.active + (product.isActive ? 1 : 0),
      stocked: group.stocked + (product.productType === "STOCKED" ? 1 : 0),
      total: group.total + 1,
    });
  });

  const rows = Array.from(groups.entries())
    .map(([name, value]) => ({ name, ...value }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);
  const max = Math.max(...rows.map((row) => row.total), 1);

  return rows.map((row) => ({
    ...row,
    weight: Math.max(6, Math.round((row.total / max) * 100)),
  }));
}

function lowStockRows(availability: InventoryAvailabilityRow[]) {
  return availability
    .filter((row) => {
      const reorder = Number(row.product.reorderLevel ?? 0);
      return reorder > 0 && Number(row.availableQty) <= reorder;
    })
    .slice(0, 6)
    .map((row) => ({
      available: formatQty(row.availableQty),
      name: row.product.name,
      productId: row.productId,
      reorder: formatQty(row.product.reorderLevel ?? 0),
      reserved: formatQty(row.reservedQty),
      sku: row.product.sku,
      warehouse: row.warehouse.name,
    }));
}

function unitRows(
  products: MasterDataProduct[],
  currency: string,
  taxCodes: MasterDataTaxCode[],
) {
  const unitCounts = new Map<string, number>();
  products.forEach((product) => {
    const unit = product.baseUnit?.code ?? "No unit";
    unitCounts.set(unit, (unitCounts.get(unit) ?? 0) + 1);
  });

  const topUnit = Array.from(unitCounts.entries()).sort(
    (a, b) => b[1] - a[1],
  )[0];
  const averagePrice =
    products.length > 0
      ? products.reduce(
          (total, product) => total + (product.sellingPriceMinor ?? 0),
          0,
        ) / products.length
      : 0;

  return [
    {
      detail: "Most-used stock unit",
      label: topUnit?.[0] ?? "No unit",
      value: topUnit ? String(topUnit[1]) : "0",
    },
    {
      detail: "Average selling price across products",
      label: "Average selling price",
      value: formatMoney(averagePrice, currency),
    },
    {
      detail: "Products marked inactive stay out of workflows",
      label: "Inactive products",
      value: String(products.filter((product) => !product.isActive).length),
    },
    {
      detail: "Active tax codes for sales and accounting",
      label: "Tax codes",
      value: String(taxCodes.filter((tax) => tax.isActive).length),
    },
  ];
}

const fieldHelp: Record<string, string> = {
  "Product code (SKU)":
    "A unique code your team uses to identify this product.",
  "Stock unit":
    "The unit used to record stock, such as pieces, cartons or kilograms.",
  "Reorder level":
    "Show a low-stock alert when available stock reaches or falls below this quantity.",
  "Measurement type (optional)": "For example, count, weight or length.",
  "Unit code": "A short identifier, such as PCS or KG.",
  "Unit name": "The full name, such as Pieces or Kilograms.",
  "Selling price": "The price for one product unit in the selected currency.",
  "Start date": "The date this product price starts to apply.",
  "End date (optional)":
    "The last date this price applies. Leave blank if there is no end date.",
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
    <label className="grid min-w-0 gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      {fieldHelp[label] && (
        <span className="text-xs leading-relaxed text-[var(--muted)]">
          {fieldHelp[label]}
        </span>
      )}
      <input
        className="min-h-10 w-full min-w-0 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)] outline-none transition focus:border-[rgb(0_123_95_/_42%)]"
        min={type === "number" ? 0 : undefined}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        value={value}
      />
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
    <label className="grid min-w-0 gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      {fieldHelp[label] && (
        <span className="text-xs leading-relaxed text-[var(--muted)]">
          {fieldHelp[label]}
        </span>
      )}
      <select
        className="min-h-10 w-full min-w-0 truncate rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)] outline-none transition focus:border-[rgb(0_123_95_/_42%)]"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option.value || option.label} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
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

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    return error.message;
  }

  return fallback;
}

function Notice({ message }: { message: string }) {
  return <AppNotice message={message} />;
}

function StatusPill({ state }: { state: string }) {
  const normalized = state.toLowerCase();
  const calm =
    ["active", "clear", "service"].includes(normalized) ||
    normalized.includes("live");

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

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en", {
    currency,
    maximumFractionDigits: 0,
    style: "currency",
  }).format(amountMinor / 100);
}

function formatQty(value: string | number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function humanize(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
