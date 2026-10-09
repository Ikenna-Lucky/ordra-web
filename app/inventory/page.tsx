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
import { Panel } from "@/components/app/panel";
import { SparkBars } from "@/components/app/spark-bars";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

const inventoryMetrics = [
  ["Stock value", "$482,900", "Across 3 locations", false],
  ["Reserved units", "318", "42 orders waiting", false],
  ["Low-stock SKUs", "18", "Needs purchasing review", true],
  ["Transfers open", "7", "2 due today", false],
];

const stockRows = [
  ["Premium Rice 50kg", "RICE-50KG", "Main Warehouse", "428", "118", "Healthy"],
  ["Vegetable Oil 25L", "OIL-25L", "Dock 4", "96", "44", "Watch"],
  ["Laundry Soap Carton", "SOAP-CTN", "North Hub", "38", "22", "Low"],
  ["Printer Paper Box", "PAPER-A4", "Main Warehouse", "210", "12", "Healthy"],
  ["Packaging Tape Roll", "TAPE-48", "Returns Bay", "24", "6", "Low"],
];

const movements = [
  ["Reservation created", "SO-1048", "118 units", "Ada"],
  ["Transfer requested", "North Hub to Dock 4", "42 units", "Mika"],
  ["Count variance", "Returns Bay", "-6 units", "Finance review"],
  ["Dispatch released", "Route A7", "28 units", "Warehouse lead"],
];

export default function InventoryPage() {
  return (
    <AppShell active="inventory">
      <section className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-6 shadow-[0_12px_35px_rgb(37_32_20_/_5%)] max-[760px]:grid-cols-1">
        <div>
          <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
            Inventory control
          </p>
          <h1
            className={`${displayFont} mt-3 mb-0 text-[3rem] font-[390] leading-[1.05] tracking-0 max-[760px]:text-[2.25rem]`}
          >
            Stock, reservations, and warehouse pressure in one lane.
          </h1>
          <p className="mt-3 mb-0 max-w-[760px] text-[1.02rem] leading-[1.65] text-[var(--muted)]">
            See what is available, what is committed, where stock is moving, and
            which products need an owner before sales promises become problems.
          </p>
        </div>
        <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white shadow-[0_14px_35px_rgb(0_87_67_/_16%)]">
          <Plus size={16} aria-hidden="true" />
          New count
        </button>
      </section>

      <section className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[680px]:grid-cols-1">
        {inventoryMetrics.map(([label, value, note, danger]) => (
          <div
            className={`rounded-[14px] border p-5 shadow-[0_12px_32px_rgb(37_32_20_/_5%)] ${
              label === "Low-stock SKUs"
                ? "border-[rgb(185_108_0_/_16%)] bg-[#f4ead8] text-[var(--ink)]"
                : "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] text-[var(--ink)]"
            }`}
            key={label as string}
          >
            <p className="m-0 text-sm font-semibold text-[var(--muted)]">
              {label as string}
            </p>
            <div className="mt-2 flex items-end justify-between gap-4">
              <strong className="text-[2rem] leading-none">
                {value as string}
              </strong>
              <SparkBars muted={Boolean(danger)} />
            </div>
            <p
              className={`mt-3 mb-0 text-sm font-semibold ${
                danger ? "text-[var(--amber)]" : "text-[#15934a]"
              }`}
            >
              {note as string}
            </p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-[minmax(0,1fr)_minmax(330px,0.44fr)] gap-4 max-[1180px]:grid-cols-1">
        <Panel title="Stock position" meta="Live by location">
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

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-[rgb(16_20_15_/_10%)] text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
                  <th className="py-3 pr-4">Product</th>
                  <th className="py-3 pr-4">Location</th>
                  <th className="py-3 pr-4">On hand</th>
                  <th className="py-3 pr-4">Reserved</th>
                  <th className="py-3 pr-4">State</th>
                </tr>
              </thead>
              <tbody>
                {stockRows.map(
                  ([name, sku, location, onHand, reserved, state]) => (
                    <tr
                      className="border-b border-[rgb(16_20_15_/_8%)]"
                      key={sku}
                    >
                      <td className="py-4 pr-4">
                        <strong className="block text-[var(--ink)]">
                          {name}
                        </strong>
                        <span className="text-[var(--muted)]">{sku}</span>
                      </td>
                      <td className="py-4 pr-4 text-[var(--muted)]">
                        {location}
                      </td>
                      <td className="py-4 pr-4 font-bold">{onHand}</td>
                      <td className="py-4 pr-4 font-bold">{reserved}</td>
                      <td className="py-4 pr-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-black ${
                            state === "Low"
                              ? "bg-[rgb(185_108_0_/_12%)] text-[var(--amber)]"
                              : state === "Watch"
                                ? "bg-[rgb(216_255_82_/_26%)] text-[var(--green-dark)]"
                                : "bg-[rgb(0_123_95_/_9%)] text-[var(--green)]"
                          }`}
                        >
                          {state}
                        </span>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="grid gap-4">
          <Panel title="Inventory attention" meta="Needs owner">
            <div className="grid gap-3">
              {[
                [ShieldAlert, "Low stock", "18 SKUs below reorder level"],
                [
                  ClipboardList,
                  "Count variance",
                  "3 counts need finance review",
                ],
                [Truck, "Dispatch risk", "2 orders reserved but not picked"],
              ].map(([Icon, title, detail]) => (
                <div
                  className="grid grid-cols-[42px_1fr_auto] items-center gap-3"
                  key={title as string}
                >
                  <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-[rgb(185_108_0_/_10%)] text-[var(--amber)]">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <div>
                    <strong className="block text-sm">{title as string}</strong>
                    <span className="text-sm text-[var(--muted)]">
                      {detail as string}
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

          <Panel title="Recent movements" meta="Audit trail" tone="warm">
            <div className="grid gap-4">
              {movements.map(([title, detail, qty, owner]) => (
                <div
                  className="grid grid-cols-[12px_1fr] gap-3"
                  key={`${title}-${detail}`}
                >
                  <span className="mt-2 size-2.5 rounded-full bg-[var(--green)]" />
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <strong className="text-sm">{title}</strong>
                      <span className="text-xs font-black text-[var(--green)]">
                        {qty}
                      </span>
                    </div>
                    <p className="mt-1 mb-0 text-sm leading-[1.45] text-[var(--muted)]">
                      {detail} - {owner}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-4 pb-4 max-[980px]:grid-cols-1">
        {[
          [Boxes, "Warehouse map", "Main Warehouse, Dock 4, North Hub"],
          [PackageCheck, "Reservation policy", "Commit only approved stock"],
          [Warehouse, "Transfer lane", "7 open moves across locations"],
        ].map(([Icon, title, detail]) => (
          <div
            className={`grid grid-cols-[48px_1fr] gap-4 rounded-[14px] border p-5 shadow-[0_12px_32px_rgb(37_32_20_/_5%)] ${
              title === "Reservation policy"
                ? "border-[rgb(0_123_95_/_14%)] bg-[rgb(0_123_95_/_7%)] text-[var(--ink)]"
                : "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] text-[var(--ink)]"
            }`}
            key={title as string}
          >
            <span
              className={`inline-flex size-12 items-center justify-center rounded-2xl ${
                title === "Reservation policy"
                  ? "bg-[rgb(0_123_95_/_10%)] text-[var(--green)]"
                  : "bg-[rgb(0_123_95_/_8%)] text-[var(--green)]"
              }`}
            >
              <Icon size={22} aria-hidden="true" />
            </span>
            <div>
              <h2 className="m-0 text-base font-semibold">{title as string}</h2>
              <p className="mt-1 mb-0 text-sm leading-[1.55] text-[var(--muted)]">
                {detail as string}
              </p>
            </div>
          </div>
        ))}
      </section>
    </AppShell>
  );
}
