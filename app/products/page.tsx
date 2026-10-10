"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeDollarSign,
  Boxes,
  CheckCircle2,
  Layers3,
  PackageSearch,
  Ruler,
  Search,
  Tags,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  InventoryAvailabilityRow,
  MasterDataProduct,
  MasterDataTaxCode,
  UsageSummary,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type ProductsData = {
  availability: InventoryAvailabilityRow[];
  products: MasterDataProduct[];
  taxCodes: MasterDataTaxCode[];
  usage: UsageSummary;
};

type ProductFilter = "all" | "stocked" | "service" | "missing-price" | "inactive";

const productFilters: Array<{ label: string; value: ProductFilter }> = [
  { label: "All", value: "all" },
  { label: "Stocked", value: "stocked" },
  { label: "Service", value: "service" },
  { label: "Missing price", value: "missing-price" },
  { label: "Inactive", value: "inactive" },
];

export default function ProductsPage() {
  const [data, setData] = useState<ProductsData | null>(null);
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const [productFilter, setProductFilter] = useState<ProductFilter>("all");
  const [productQuery, setProductQuery] = useState("");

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
      ordraApi.masterDataProducts(session.accessToken),
      ordraApi.inventoryAvailability(session.accessToken),
      ordraApi.masterDataTaxCodes(session.accessToken),
      ordraApi.usageSummary(session.accessToken),
    ])
      .then(([products, availability, taxCodes, usage]) => {
        if (!isMounted) {
          return;
        }

        setData({ availability, products, taxCodes, usage });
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

  return (
    <AppShell active="products">
      {loadState === "error" ? (
        <Notice message="Product master data could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to load products, stock availability, tax codes, and product readiness." />
      ) : null}

      <section className="grid grid-cols-[minmax(0,0.6fr)_minmax(320px,0.4fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Product master
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[850px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
            >
              Keep every SKU ready for stock, pricing, tax, and fulfilment.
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

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Readiness register
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                What needs cleanup before products are trusted in operations.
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
      </section>

      <section className="grid grid-cols-[minmax(300px,0.34fr)_minmax(0,0.66fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Category spread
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
                    <strong className="text-sm">{category.stocked} stocked</strong>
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
            <EmptyState message="Product categories will appear once products are created." />
          )}
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Product register
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                SKU, unit, category, price, and operating status from the backend.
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
                placeholder="Search SKU, product, category, or unit"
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
                  className="grid grid-cols-[minmax(160px,0.8fr)_minmax(0,1fr)_110px_100px_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[980px]:grid-cols-2 max-[560px]:grid-cols-1"
                  key={product.id}
                >
                  <div>
                    <strong className="block">{product.sku}</strong>
                    <span className="text-[var(--muted)]">{product.type}</span>
                  </div>
                  <div>
                    <strong className="block font-semibold">{product.name}</strong>
                    <span className="text-[var(--muted)]">{product.category}</span>
                  </div>
                  <span className="font-semibold">{product.unit}</span>
                  <span className="font-semibold">{product.price}</span>
                  <StatusPill state={product.state} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="Products will appear after the product master is configured." />
          )}
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.58fr)_minmax(320px,0.42fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Stock-sensitive SKUs
            </h2>
            <span className="rounded-full bg-[rgb(185_108_0_/_10%)] px-3 py-1 text-xs font-bold text-[var(--amber)]">
              {view.lowStockRows.length} watch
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
                  <MiniStat label="Reserved" value={row.reserved} />
                  <MiniStat label="Reorder" value={row.reorder} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="Low stock signals will appear when availability falls below reorder level." />
          )}
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Product controls
            </h2>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.activeTaxCodes} active taxes
            </span>
          </div>
          <div className="grid gap-3">
            {view.unitRows.map((row) => (
              <div
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4 text-sm"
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
  const stockedProducts = products.filter((product) => product.productType === "STOCKED");
  const productsWithoutPrice = products.filter(
    (product) => (product.sellingPriceMinor ?? 0) <= 0,
  );
  const productsWithoutCategory = products.filter((product) => !product.category);
  const productsWithUnit = products.filter((product) => product.baseUnit);
  const currency = products[0]?.currencyCode ?? "USD";
  const readyCount = products.filter(
    (product) =>
      product.isActive &&
      product.baseUnit &&
      (product.productType !== "STOCKED" || Number(product.reorderLevel) >= 0) &&
      (product.sellingPriceMinor ?? 0) > 0,
  ).length;
  const readyPercent =
    products.length > 0 ? `${Math.round((readyCount / products.length) * 100)}% ready` : "No SKUs";
  const stockStateByProduct = stockStates(availability);
  const filteredProducts = filterProducts(
    products,
    productQuery,
    productFilter,
    stockStateByProduct,
  );

  return {
    activeTaxCodes: String((data?.taxCodes ?? []).filter((tax) => tax.isActive).length),
    categoryRows: categoryRows(products),
    lowStockRows: lowStockRows(availability),
    metrics: [
      {
        Icon: Tags,
        danger: products.length === 0,
        label: "Product master",
        note: `${activeProducts.length} active`,
        value: String(products.length),
      },
      {
        Icon: Boxes,
        danger: false,
        label: "Stocked SKUs",
        note: `${data?.usage.masterData.serviceProducts ?? 0} services`,
        value: String(data?.usage.masterData.stockedProducts ?? stockedProducts.length),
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
        note: "Weak reporting signal",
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
        product.sellingPriceMinor === null || product.sellingPriceMinor === undefined
          ? "-"
          : formatMoney(product.sellingPriceMinor, product.currencyCode),
      sku: product.sku,
      state: productState(product, stockStateByProduct),
      type: humanize(product.productType),
      unit: product.baseUnit?.code ?? "-",
    })),
    productTotal: products.length,
    readiness: [
      {
        Icon: CheckCircle2,
        detail: `${readyCount} of ${products.length} products pass base checks`,
        label: "Ready for operations",
        state: readyCount === products.length && products.length > 0 ? "Clear" : "Review",
      },
      {
        Icon: BadgeDollarSign,
        detail: `${productsWithoutPrice.length} products have no selling price`,
        label: "Sales pricing",
        state: productsWithoutPrice.length === 0 ? "Clear" : "Open",
      },
      {
        Icon: Ruler,
        detail: `${productsWithUnit.length} products have a base unit`,
        label: "Unit control",
        state: productsWithUnit.length === products.length && products.length > 0 ? "Clear" : "Review",
      },
      {
        Icon: PackageSearch,
        detail: `${availability.length} warehouse balance rows available`,
        label: "Inventory signal",
        state: availability.length > 0 ? "Live" : "Waiting",
      },
    ],
    readyPercent,
    unitRows: unitRows(products, currency, data?.taxCodes ?? []),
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

  return stockStateByProduct.get(product.id) ?? "No balance";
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

  const topUnit = Array.from(unitCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  const averagePrice =
    products.length > 0
      ? products.reduce((total, product) => total + (product.sellingPriceMinor ?? 0), 0) /
        products.length
      : 0;

  return [
    {
      detail: "Most common base unit",
      label: topUnit?.[0] ?? "No unit",
      value: topUnit ? String(topUnit[1]) : "0",
    },
    {
      detail: "Average selling price across products",
      label: "Price baseline",
      value: formatMoney(averagePrice, currency),
    },
    {
      detail: "Products marked inactive stay out of workflows",
      label: "Inactive SKUs",
      value: String(products.filter((product) => !product.isActive).length),
    },
    {
      detail: "Active tenant tax codes available for sales and finance",
      label: "Tax codes",
      value: String(taxCodes.filter((tax) => tax.isActive).length),
    },
  ];
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[10px] bg-[rgb(16_20_15_/_4%)] p-3">
      <span className="block text-xs font-bold text-[var(--muted)]">{label}</span>
      <strong className="mt-1 block">{value}</strong>
    </div>
  );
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
