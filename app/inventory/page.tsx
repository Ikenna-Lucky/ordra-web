"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Boxes,
  ClipboardList,
  Filter,
  PackageCheck,
  Plus,
  Search,
  ShieldAlert,
  Truck,
  Warehouse,
} from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { MetricSymbol } from "@/components/app/metric-symbol";
import { Panel } from "@/components/app/panel";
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

export default function InventoryPage() {
  const [data, setData] = useState<InventoryData | null>(null);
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

  const view = useMemo(() => buildInventoryView(data), [data]);

  return (
    <AppShell active="inventory">
      {loadState === "error" ? (
        <Notice message="Inventory data could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to load warehouse availability and stock controls." />
      ) : null}

      <section className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-6 shadow-[0_12px_35px_rgb(37_32_20_/_5%)] max-[760px]:grid-cols-1">
        <div>
          <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
            Inventory control
          </p>
          <h1
            className={`${displayFont} mt-3 mb-0 max-w-[900px] text-[3rem] font-[390] leading-[1.05] tracking-0 max-[760px]:text-[2.25rem]`}
          >
            Stock, reservations, and warehouse pressure in one lane.
          </h1>
          <p className="mt-3 mb-0 max-w-[760px] text-[1.02rem] leading-[1.55] text-[var(--muted)]">
            Live availability from every warehouse, with reserved stock,
            quarantined stock, transfers, and counts kept in the same operating
            view.
          </p>
        </div>
        <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white shadow-[0_14px_35px_rgb(0_87_67_/_16%)]">
          <Plus size={16} aria-hidden="true" />
          New count
        </button>
      </section>

      <section className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[680px]:grid-cols-1">
        {view.metrics.map(({ danger, Icon, label, note, value }) => (
          <div
            className={`rounded-[14px] border p-5 shadow-[0_12px_32px_rgb(37_32_20_/_5%)] ${
              danger
                ? "border-[rgb(185_108_0_/_16%)] bg-[#f4ead8] text-[var(--ink)]"
                : "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] text-[var(--ink)]"
            }`}
            key={label}
          >
            <p className="m-0 text-sm font-semibold text-[var(--muted)]">
              {label}
            </p>
            <div className="mt-2 flex items-end justify-between gap-4">
              <strong className="text-[2rem] leading-none">{value}</strong>
              <MetricSymbol danger={danger} Icon={Icon} />
            </div>
            <p
              className={`mt-3 mb-0 text-sm font-semibold ${
                danger ? "text-[var(--amber)]" : "text-[#15934a]"
              }`}
            >
              {note}
            </p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-[minmax(0,1fr)_minmax(330px,0.44fr)] gap-4 max-[1180px]:grid-cols-1">
        <Panel title="Stock position" meta={view.stockMeta}>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <button className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 text-sm font-bold text-[var(--muted)]">
              <Search size={16} aria-hidden="true" />
              Search SKU
            </button>
            <button className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 text-sm font-bold text-[var(--muted)]">
              <Filter size={16} aria-hidden="true" />
              Filter location
            </button>
          </div>

          {view.stockRows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-y border-[rgb(16_20_15_/_10%)] text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
                    <th className="py-3 pr-4">Product</th>
                    <th className="py-3 pr-4">Location</th>
                    <th className="py-3 pr-4">On hand</th>
                    <th className="py-3 pr-4">Reserved</th>
                    <th className="py-3 pr-4">Available</th>
                    <th className="py-3 pr-4">State</th>
                  </tr>
                </thead>
                <tbody>
                  {view.stockRows.map((row) => (
                    <tr
                      className="border-b border-[rgb(16_20_15_/_8%)]"
                      key={row.id}
                    >
                      <td className="py-4 pr-4">
                        <strong className="block text-[var(--ink)]">
                          {row.name}
                        </strong>
                        <span className="text-[var(--muted)]">{row.sku}</span>
                      </td>
                      <td className="py-4 pr-4 text-[var(--muted)]">
                        {row.location}
                      </td>
                      <td className="py-4 pr-4 font-bold">{row.onHand}</td>
                      <td className="py-4 pr-4 font-bold">{row.reserved}</td>
                      <td className="py-4 pr-4 font-bold">{row.available}</td>
                      <td className="py-4 pr-4">
                        <StatusPill state={row.state} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState message="No stock balances have been posted yet." />
          )}
        </Panel>

        <div className="grid gap-4">
          <Panel title="Inventory attention" meta={view.attentionMeta}>
            <div className="grid gap-3">
              {view.attention.map(({ detail, Icon, tone, title }) => (
                <div
                  className="grid grid-cols-[42px_1fr_auto] items-center gap-3"
                  key={title}
                >
                  <span
                    className={`inline-flex size-10 items-center justify-center rounded-2xl ${
                      tone === "warning"
                        ? "bg-[rgb(185_108_0_/_10%)] text-[var(--amber)]"
                        : "bg-[rgb(0_123_95_/_8%)] text-[var(--green)]"
                    }`}
                  >
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <div>
                    <strong className="block text-sm">{title}</strong>
                    <span className="text-sm text-[var(--muted)]">
                      {detail}
                    </span>
                  </div>
                  <ArrowRight
                    size={15}
                    className="text-[var(--muted)]"
                    aria-hidden="true"
                  />
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Recent movements" meta="Backend lists" tone="warm">
            {view.movements.length > 0 ? (
              <div className="grid gap-4">
                {view.movements.map(({ detail, id, meta, title }) => (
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
              <EmptyState message="Reservations, transfers, and counts will appear here." />
            )}
          </Panel>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-4 pb-4 max-[980px]:grid-cols-1">
        {view.operatingLanes.map(({ detail, Icon, highlighted, title }) => (
          <div
            className={`grid grid-cols-[48px_1fr] gap-4 rounded-[14px] border p-5 shadow-[0_12px_32px_rgb(37_32_20_/_5%)] ${
              highlighted
                ? "border-[rgb(0_123_95_/_14%)] bg-[rgb(0_123_95_/_7%)]"
                : "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1]"
            } text-[var(--ink)]`}
            key={title}
          >
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-[rgb(0_123_95_/_8%)] text-[var(--green)]">
              <Icon size={22} aria-hidden="true" />
            </span>
            <div>
              <h2 className="m-0 text-base font-semibold">{title}</h2>
              <p className="mt-1 mb-0 text-sm leading-[1.55] text-[var(--muted)]">
                {detail}
              </p>
            </div>
          </div>
        ))}
      </section>
    </AppShell>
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

function StatusPill({ state }: { state: "Healthy" | "Low" | "Watch" }) {
  const classes = {
    Healthy: "bg-[rgb(0_123_95_/_9%)] text-[var(--green)]",
    Low: "bg-[rgb(185_108_0_/_12%)] text-[var(--amber)]",
    Watch: "bg-[rgb(216_255_82_/_26%)] text-[var(--green-dark)]",
  }[state];

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-black ${classes}`}>
      {state}
    </span>
  );
}

function buildInventoryView(data: InventoryData | null) {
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
  const lowRows = availability.filter((row) => stockState(row) === "Low");
  const stockProductCount = new Set(
    availability.map((row) => row.productId),
  ).size;

  return {
    attention: [
      {
        detail:
          lowRows.length > 0
            ? `${lowRows.length} balance rows below reorder level`
            : "No reorder exceptions from current balances",
        Icon: ShieldAlert,
        title: "Low stock",
        tone: lowRows.length > 0 ? "warning" : "normal",
      },
      {
        detail:
          activeCounts.length > 0
            ? `${activeCounts.length} counts awaiting completion or posting`
            : "No open counts",
        Icon: ClipboardList,
        title: "Count variance",
        tone: activeCounts.length > 0 ? "warning" : "normal",
      },
      {
        detail:
          openTransfers.length > 0
            ? `${openTransfers.length} transfers still moving`
            : "No open transfers",
        Icon: Truck,
        title: "Transfer risk",
        tone: openTransfers.length > 0 ? "warning" : "normal",
      },
    ],
    attentionMeta:
      lowRows.length + activeCounts.length + openTransfers.length > 0
        ? "Needs owner"
        : "Clear",
    metrics: [
      {
        danger: false,
        Icon: Boxes,
        label: "Stock balance rows",
        note: `${stockProductCount} stocked products`,
        value: formatCount(availability.length),
      },
      {
        danger: false,
        Icon: PackageCheck,
        label: "Reserved units",
        note: `${activeReservations.length} active reservations`,
        value: formatCount(reservedUnits),
      },
      {
        danger: lowRows.length > 0,
        Icon: ShieldAlert,
        label: "Low-stock rows",
        note:
          lowRows.length > 0
            ? "Needs purchasing review"
            : "Above reorder levels",
        value: formatCount(lowRows.length),
      },
      {
        danger: false,
        Icon: Truck,
        label: "Transfers open",
        note: `${openTransfers.length} moving across warehouses`,
        value: formatCount(openTransfers.length),
      },
    ],
    movements: buildMovements(activeReservations, openTransfers, activeCounts),
    operatingLanes: [
      {
        detail: `${warehouseCount(availability)} warehouse locations with stock balances`,
        Icon: Boxes,
        title: "Warehouse map",
      },
      {
        detail: `${formatCount(reservedUnits)} units protected for active reservations`,
        highlighted: true,
        Icon: PackageCheck,
        title: "Reservation policy",
      },
      {
        detail: `${openTransfers.length} open moves across locations`,
        Icon: Warehouse,
        title: "Transfer lane",
      },
    ],
    stockMeta:
      data === null ? "Waiting for data" : `${availability.length} balances`,
    stockRows: availability.slice(0, 8).map((row) => ({
      available: formatQuantity(row.availableQty),
      id: row.id,
      location: `${row.warehouse.name} (${row.warehouse.code})`,
      name: row.product.name,
      onHand: formatQuantity(row.onHandQty),
      reserved: formatQuantity(row.reservedQty),
      sku: row.product.sku,
      state: stockState(row),
    })),
  };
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
    title: `Reservation ${reservation.status.toLowerCase()}`,
  }));
  const transferItems = transfers.slice(0, 2).map((transfer) => ({
    detail: `${transfer.sourceWarehouse.code} to ${transfer.destinationWarehouse.code}`,
    id: `transfer-${transfer.id}`,
    meta: transfer.reference,
    title: `Transfer ${transfer.status.toLowerCase()}`,
  }));
  const countItems = counts.slice(0, 2).map((count) => ({
    detail: `${count.warehouse.code} - ${count.lines.length} lines`,
    id: `count-${count.id}`,
    meta: count.reference,
    title: `Count ${count.status.toLowerCase()}`,
  }));

  return [...reservationItems, ...transferItems, ...countItems].slice(0, 4);
}

function stockState(row: InventoryAvailabilityRow): "Healthy" | "Low" | "Watch" {
  const available = toNumber(row.availableQty);
  const reorderLevel = toNumber(row.product.reorderLevel);
  const reserved = toNumber(row.reservedQty);

  if (reorderLevel > 0 && available <= reorderLevel) {
    return "Low";
  }

  if (reserved > 0 || toNumber(row.quarantinedQty) > 0) {
    return "Watch";
  }

  return "Healthy";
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

function toNumber(value: number | string | null | undefined) {
  return Number(value ?? 0);
}

function formatQuantity(value: number | string | null | undefined) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  }).format(toNumber(value));
}

function formatCount(value: number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 0,
  }).format(value);
}
