"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Boxes,
  ClipboardList,
  Filter,
  PackageCheck,
  Search,
  ShieldAlert,
  Truck,
  Warehouse,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  InventoryAvailabilityRow,
  InventoryReservation,
  InventoryStockCount,
  InventoryTransfer,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type InventoryData = {
  availability: InventoryAvailabilityRow[];
  counts: InventoryStockCount[];
  reservations: InventoryReservation[];
  transfers: InventoryTransfer[];
};

type StockFilter = "all" | "low" | "reserved";

export default function InventoryPage() {
  const [data, setData] = useState<InventoryData | null>(null);
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [stockSearch, setStockSearch] = useState("");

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
      ordraApi.inventoryAvailability(session.accessToken),
      ordraApi.inventoryReservations(session.accessToken),
      ordraApi.inventoryTransfers(session.accessToken),
      ordraApi.inventoryCounts(session.accessToken),
    ])
      .then(([availability, reservations, transfers, counts]) => {
        if (!isMounted) {
          return;
        }

        setData({ availability, counts, reservations, transfers });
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
    () => buildInventoryView(data, stockSearch, stockFilter),
    [data, stockFilter, stockSearch],
  );

  return (
    <AppShell active="inventory">
      {loadState === "error" ? (
        <Notice message="Inventory data could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to load warehouse availability and stock controls." />
      ) : null}

      <section className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-5 max-[860px]:grid-cols-1">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Warehouse desk
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[920px] text-[2.75rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.15rem]`}
            >
              Know what is free, promised, counted, and moving across every
              location.
            </h1>
          </div>
          <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[rgb(16_20_15_/_9%)] bg-[#fffdf7] px-4 text-sm font-semibold text-[var(--muted)]">
            Live warehouse data
          </span>
        </div>

        <div className="grid grid-cols-4 gap-3 max-[1080px]:grid-cols-2 max-[620px]:grid-cols-1">
          {view.metrics.map(({ danger, Icon, label, note, value }) => (
            <article
              className={`min-h-[118px] rounded-[12px] border p-4 ${
                danger
                  ? "border-[rgb(185_108_0_/_16%)] bg-[#f4ead8]"
                  : "border-[rgb(16_20_15_/_8%)] bg-[#fffdf7]"
              }`}
              key={label}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="m-0 text-sm font-semibold text-[var(--muted)]">
                    {label}
                  </p>
                  <strong className="mt-2 block text-[1.85rem] leading-none">
                    {value}
                  </strong>
                </div>
                <MetricSymbol danger={danger} Icon={Icon} />
              </div>
              <p
                className={`mt-3 mb-0 text-sm font-semibold ${
                  danger ? "text-[var(--amber)]" : "text-[#15934a]"
                }`}
              >
                {note}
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

      <section className="grid grid-cols-[minmax(330px,0.38fr)_minmax(0,0.62fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Warehouse signal
            </h2>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.warehouseMeta}
            </span>
          </div>

          {view.warehouses.length > 0 ? (
            <div className="grid gap-3">
              {view.warehouses.map((warehouse) => (
                <div
                  className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4"
                  key={warehouse.id}
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <strong className="block text-sm">
                        {warehouse.name}
                      </strong>
                      <span className="text-sm text-[var(--muted)]">
                        {warehouse.code}
                      </span>
                    </div>
                    <StatusPill state={warehouse.state} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <MiniStat label="On hand" value={warehouse.onHand} />
                    <MiniStat label="Reserved" value={warehouse.reserved} />
                    <MiniStat label="Low rows" value={warehouse.lowRows} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="Warehouse balances will appear after stock is posted." />
          )}
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Stock ledger
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                {view.stockMeta}
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2 max-[760px]:justify-start">
              <label className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 text-sm font-bold text-[var(--muted)]">
                <Search size={16} aria-hidden="true" />
                <input
                  className="w-[150px] border-0 bg-transparent p-0 text-sm font-bold text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
                  onChange={(event) => setStockSearch(event.target.value)}
                  placeholder="Search SKU"
                  value={stockSearch}
                />
              </label>
              <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-sm font-bold text-[var(--muted)]">
                <Filter size={16} aria-hidden="true" />
                {(["all", "low", "reserved"] as const).map((filter) => (
                  <button
                    className={`rounded-full px-3 py-1 text-xs font-black capitalize ${
                      stockFilter === filter
                        ? "bg-[rgb(0_123_95_/_10%)] text-[var(--green-dark)]"
                        : "text-[var(--muted)]"
                    }`}
                    key={filter}
                    onClick={() => setStockFilter(filter)}
                    type="button"
                  >
                    {filter}
                  </button>
                ))}
              </span>
            </div>
          </div>

          {view.stockRows.length > 0 ? (
            <div className="grid gap-2">
              {view.stockRows.map((row) => (
                <div
                  className="grid grid-cols-[minmax(180px,1.2fr)_0.85fr_repeat(3,minmax(76px,0.35fr))_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[980px]:grid-cols-2 max-[560px]:grid-cols-1"
                  key={row.id}
                >
                  <div>
                    <strong className="block text-[var(--ink)]">
                      {row.name}
                    </strong>
                    <span className="text-[var(--muted)]">{row.sku}</span>
                  </div>
                  <span className="text-[var(--muted)]">{row.location}</span>
                  <MiniStat label="On hand" value={row.onHand} />
                  <MiniStat label="Reserved" value={row.reserved} />
                  <MiniStat label="Available" value={row.available} />
                  <StatusPill state={row.state} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="No stock balances have been posted yet." />
          )}
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.58fr)_minmax(320px,0.42fr)] gap-4 pb-4 max-[1080px]:grid-cols-1">
        <MovementPanel
          empty="Reservations, transfers, and stock counts will appear here."
          items={view.movements}
          meta="Backend lists"
          title="Movement records"
        />
        <MovementPanel
          empty="Open counts will appear when warehouse teams start counting."
          items={view.countItems}
          meta={view.countMeta}
          title="Count control"
          warm
        />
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
    <article className="grid min-h-[320px] grid-rows-[auto_1fr] rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <header className="flex items-center justify-between gap-3 border-b border-[rgb(16_20_15_/_8%)] px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 items-center justify-center rounded-[12px] bg-[rgb(0_123_95_/_8%)] text-[var(--green)]">
            <Icon size={19} aria-hidden="true" />
          </span>
          <h2 className="m-0 text-sm font-black uppercase tracking-[0.08em]">
            {lane.title}
          </h2>
        </div>
        <span className="rounded-full bg-[#fffdf7] px-3 py-1 text-xs font-black text-[var(--green-dark)]">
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
                <StatusPill state={item.tone} text={item.meta} />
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

function MovementPanel({
  empty,
  items,
  meta,
  title,
  warm = false,
}: {
  empty: string;
  items: Array<{ detail: string; id: string; meta: string; title: string }>;
  meta: string;
  title: string;
  warm?: boolean;
}) {
  return (
    <article
      className={`rounded-[14px] border p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)] ${
        warm
          ? "border-[rgb(81_61_30_/_12%)] bg-[#f4ead8]"
          : "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1]"
      }`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
          {title}
        </h2>
        <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
          {meta}
        </span>
      </div>

      {items.length > 0 ? (
        <div className="grid gap-4">
          {items.map(({ detail, id, meta: itemMeta, title: itemTitle }) => (
            <div className="grid grid-cols-[12px_1fr] gap-3" key={id}>
              <span className="mt-2 size-2.5 rounded-full bg-[var(--green)]" />
              <div>
                <div className="flex items-start justify-between gap-3">
                  <strong className="text-sm">{itemTitle}</strong>
                  <span className="text-xs font-black text-[var(--green)]">
                    {itemMeta}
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
        <EmptyState message={empty} />
      )}
    </article>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <span className="block text-[0.68rem] font-black uppercase tracking-[0.08em] text-[var(--muted)]">
        {label}
      </span>
      <strong className="mt-1 block text-sm">{value}</strong>
    </span>
  );
}

function Notice({ message }: { message: string }) {
  return (
    <section className="rounded-[14px] border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_8%)] p-4 text-sm font-semibold text-[var(--amber)]">
      {message}
    </section>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="grid min-h-[190px] place-items-center rounded-[12px] border border-dashed border-[rgb(16_20_15_/_16%)] bg-[#fffdf7] p-5 text-center text-sm text-[var(--muted)]">
      {message}
    </div>
  );
}

function StatusPill({
  state,
  text,
}: {
  state: "good" | "neutral" | "warning";
  text?: string;
}) {
  const classes = {
    good: "bg-[rgb(0_123_95_/_9%)] text-[var(--green)]",
    neutral: "bg-[rgb(216_255_82_/_26%)] text-[var(--green-dark)]",
    warning: "bg-[rgb(185_108_0_/_12%)] text-[var(--amber)]",
  }[state];

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-black ${classes}`}>
      {text ?? labelForState(state)}
    </span>
  );
}

function buildInventoryView(
  data: InventoryData | null,
  searchQuery: string,
  filter: StockFilter,
) {
  const availability = data?.availability ?? [];
  const reservations = data?.reservations ?? [];
  const transfers = data?.transfers ?? [];
  const counts = data?.counts ?? [];
  const activeReservations = reservations.filter((reservation) =>
    ["ACTIVE", "PARTIALLY_RELEASED"].includes(reservation.status),
  );
  const openTransfers = transfers.filter((transfer) =>
    ["REQUESTED", "DISPATCHED", "PARTIALLY_RECEIVED"].includes(
      transfer.status,
    ),
  );
  const activeCounts = counts.filter((count) =>
    ["DRAFT", "COUNTING", "SUBMITTED"].includes(count.status),
  );
  const reservedUnits = activeReservations.reduce(
    (total, reservation) => total + remainingReservationQty(reservation),
    0,
  );
  const lowRows = availability.filter((row) => stockState(row) === "warning");
  const watchRows = availability.filter((row) => stockState(row) === "neutral");
  const visibleStockRows = filterStockRows(availability, searchQuery, filter);
  const stockProductCount = new Set(
    availability.map((row) => row.productId),
  ).size;

  return {
    countItems: activeCounts.slice(0, 5).map((count) => ({
      detail: `${count.warehouse.code} - ${count.lines.length} lines`,
      id: `count-${count.id}`,
      meta: count.reference,
      title: `Count ${humanize(count.status)}`,
    })),
    countMeta:
      activeCounts.length > 0 ? `${activeCounts.length} open` : "Clear",
    lanes: [
      {
        count: formatCount(lowRows.length),
        empty: "No products are below reorder level.",
        Icon: ShieldAlert,
        items: lowRows.slice(0, 4).map((row) => ({
          detail: `${row.warehouse.name} - available ${formatQuantity(row.availableQty)}`,
          id: `low-${row.id}`,
          meta: "Low",
          title: row.product.sku,
          tone: "warning" as const,
        })),
        title: "Low stock",
      },
      {
        count: formatCount(activeReservations.length),
        empty: "No active reservations are holding stock.",
        Icon: PackageCheck,
        items: activeReservations.slice(0, 4).map((reservation) => ({
          detail: `${reservation.product.sku} at ${reservation.warehouse.code}`,
          id: `reservation-${reservation.id}`,
          meta: formatQuantity(remainingReservationQty(reservation)),
          title: humanize(reservation.status),
          tone: "neutral" as const,
        })),
        title: "Reserved",
      },
      {
        count: formatCount(openTransfers.length),
        empty: "No transfers are currently moving.",
        Icon: Truck,
        items: openTransfers.slice(0, 4).map((transfer) => ({
          detail: `${transfer.sourceWarehouse.code} to ${transfer.destinationWarehouse.code}`,
          id: `transfer-${transfer.id}`,
          meta: transfer.reference,
          title: humanize(transfer.status),
          tone: "neutral" as const,
        })),
        title: "Transfers",
      },
      {
        count: formatCount(activeCounts.length),
        empty: "No counts are waiting for completion.",
        Icon: ClipboardList,
        items: activeCounts.slice(0, 4).map((count) => ({
          detail: `${count.warehouse.code} - ${count.lines.length} counted lines`,
          id: `count-lane-${count.id}`,
          meta: count.reference,
          title: humanize(count.status),
          tone: "warning" as const,
        })),
        title: "Counts",
      },
    ] satisfies LaneView[],
    metrics: [
      {
        danger: false,
        Icon: Boxes,
        label: "Balance rows",
        note: `${stockProductCount} stocked products`,
        value: formatCount(availability.length),
      },
      {
        danger: false,
        Icon: Warehouse,
        label: "Warehouse locations",
        note: "With posted stock balances",
        value: formatCount(warehouseCount(availability)),
      },
      {
        danger: lowRows.length > 0,
        Icon: ShieldAlert,
        label: "Low-stock rows",
        note:
          lowRows.length > 0
            ? "Needs replenishment review"
            : "Above reorder levels",
        value: formatCount(lowRows.length),
      },
      {
        danger: false,
        Icon: PackageCheck,
        label: "Reserved units",
        note: `${activeReservations.length} active reservations`,
        value: formatCount(reservedUnits),
      },
    ],
    movements: buildMovements(activeReservations, openTransfers, activeCounts),
    stockMeta:
      data === null
        ? "Waiting for data"
        : `${visibleStockRows.length} of ${availability.length} balances`,
    stockRows: visibleStockRows.slice(0, 9).map((row) => ({
      available: formatQuantity(row.availableQty),
      id: row.id,
      location: `${row.warehouse.name} (${row.warehouse.code})`,
      name: row.product.name,
      onHand: formatQuantity(row.onHandQty),
      reserved: formatQuantity(row.reservedQty),
      sku: row.product.sku,
      state: stockState(row),
    })),
    warehouseMeta:
      availability.length > 0
        ? `${warehouseCount(availability)} locations`
        : "No balances",
    warehouses: buildWarehouseCards(availability, lowRows, watchRows),
  };
}

function filterStockRows(
  rows: InventoryAvailabilityRow[],
  searchQuery: string,
  filter: StockFilter,
) {
  const query = searchQuery.trim().toLowerCase();

  return rows.filter((row) => {
    const matchesQuery =
      query.length === 0 ||
      row.product.sku.toLowerCase().includes(query) ||
      row.product.name.toLowerCase().includes(query) ||
      row.warehouse.name.toLowerCase().includes(query) ||
      row.warehouse.code.toLowerCase().includes(query);
    const matchesFilter =
      filter === "all" ||
      (filter === "low" && stockState(row) === "warning") ||
      (filter === "reserved" && toNumber(row.reservedQty) > 0);

    return matchesQuery && matchesFilter;
  });
}

function buildWarehouseCards(
  availability: InventoryAvailabilityRow[],
  lowRows: InventoryAvailabilityRow[],
  watchRows: InventoryAvailabilityRow[],
) {
  const grouped = new Map<
    string,
    {
      code: string;
      id: string;
      lowRows: number;
      name: string;
      onHand: number;
      reserved: number;
      watchRows: number;
    }
  >();

  availability.forEach((row) => {
    const existing = grouped.get(row.warehouseId) ?? {
      code: row.warehouse.code,
      id: row.warehouseId,
      lowRows: 0,
      name: row.warehouse.name,
      onHand: 0,
      reserved: 0,
      watchRows: 0,
    };

    existing.onHand += toNumber(row.onHandQty);
    existing.reserved += toNumber(row.reservedQty);
    existing.lowRows += lowRows.some((lowRow) => lowRow.id === row.id) ? 1 : 0;
    existing.watchRows += watchRows.some((watchRow) => watchRow.id === row.id)
      ? 1
      : 0;
    grouped.set(row.warehouseId, existing);
  });

  return Array.from(grouped.values())
    .slice(0, 5)
    .map((warehouse) => ({
      ...warehouse,
      lowRows: formatCount(warehouse.lowRows),
      onHand: formatCount(warehouse.onHand),
      reserved: formatCount(warehouse.reserved),
      state:
        warehouse.lowRows > 0
          ? ("warning" as const)
          : warehouse.watchRows > 0
            ? ("neutral" as const)
            : ("good" as const),
    }));
}

function buildMovements(
  reservations: InventoryReservation[],
  transfers: InventoryTransfer[],
  counts: InventoryStockCount[],
) {
  const reservationItems = reservations.slice(0, 2).map((reservation) => ({
    detail: `${reservation.product.sku} at ${reservation.warehouse.code}`,
    id: `reservation-${reservation.id}`,
    meta: formatQuantity(remainingReservationQty(reservation)),
    title: `Reservation ${humanize(reservation.status)}`,
  }));
  const transferItems = transfers.slice(0, 3).map((transfer) => ({
    detail: `${transfer.sourceWarehouse.code} to ${transfer.destinationWarehouse.code}`,
    id: `transfer-${transfer.id}`,
    meta: transfer.reference,
    title: `Transfer ${humanize(transfer.status)}`,
  }));
  const countItems = counts.slice(0, 2).map((count) => ({
    detail: `${count.warehouse.code} - ${count.lines.length} lines`,
    id: `count-${count.id}`,
    meta: count.reference,
    title: `Count ${humanize(count.status)}`,
  }));

  return [...reservationItems, ...transferItems, ...countItems].slice(0, 6);
}

function stockState(
  row: InventoryAvailabilityRow,
): "good" | "neutral" | "warning" {
  const available = toNumber(row.availableQty);
  const reorderLevel = toNumber(row.product.reorderLevel);
  const reserved = toNumber(row.reservedQty);

  if (reorderLevel > 0 && available <= reorderLevel) {
    return "warning";
  }

  if (reserved > 0 || toNumber(row.quarantinedQty) > 0) {
    return "neutral";
  }

  return "good";
}

function remainingReservationQty(reservation: InventoryReservation) {
  return Math.max(
    0,
    toNumber(reservation.quantity) -
      toNumber(reservation.releasedQty) -
      toNumber(reservation.consumedQty),
  );
}

function warehouseCount(rows: InventoryAvailabilityRow[]) {
  return new Set(rows.map((row) => row.warehouseId)).size;
}

function labelForState(state: "good" | "neutral" | "warning") {
  return {
    good: "Healthy",
    neutral: "Watch",
    warning: "Low",
  }[state];
}

function humanize(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function toNumber(value: number | string | null | undefined) {
  return Number(value ?? 0);
}

function formatQuantity(value: number | string | null | undefined) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  }).format(toNumber(value));
}

function formatCount(value: number | undefined) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}
