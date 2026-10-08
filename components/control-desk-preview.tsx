import { ArrowRight, Banknote, Boxes, CheckCircle2, Clock3, Truck } from "lucide-react";

const handoffs = [
  {
    label: "Sales order",
    owner: "Tola",
    state: "Waiting stock",
    risk: "2 SKUs short",
    tone: "amber"
  },
  {
    label: "Purchase bill",
    owner: "Musa",
    state: "Ready to approve",
    risk: "Vendor due today",
    tone: "green"
  },
  {
    label: "Dispatch",
    owner: "Amaka",
    state: "Route assigned",
    risk: "Lekki before 4 PM",
    tone: "blue"
  }
];

const metrics = [
  { icon: Boxes, label: "Stock exposure", value: "₦4.8m" },
  { icon: Banknote, label: "Cash pending", value: "₦1.2m" },
  { icon: Truck, label: "Open dispatch", value: "18" }
];

export function ControlDeskPreview() {
  return (
    <section
      aria-label="Control desk preview"
      className="relative min-h-[620px] overflow-hidden bg-[#10130f] p-4 text-[#fff8e7] shadow-2xl shadow-black/30 ring-1 ring-black/10 sm:p-6 lg:min-h-[680px]"
    >
      <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(202,255,84,0.16),transparent_38%),radial-gradient(circle_at_78%_14%,rgba(0,183,143,0.25),transparent_28%)]" />
      <div className="absolute -right-16 top-14 h-72 w-72 border border-[#d5ff67]/25" />
      <div className="absolute bottom-10 left-8 h-48 w-48 border border-white/10" />

      <div className="relative grid gap-4">
        <div className="flex items-start justify-between border border-white/10 bg-white/[0.06] p-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-[#b9ff5a]">Today</p>
            <h2 className="mt-2 max-w-[13ch] text-4xl font-semibold leading-[0.95] text-white sm:text-5xl">
              Control desk
            </h2>
          </div>
          <div className="grid h-16 w-16 place-items-center bg-[#d8ff52] text-[#10130f]">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {metrics.map((metric) => (
            <div key={metric.label} className="border border-white/10 bg-[#f8f1de] p-3 text-[#10130f]">
              <metric.icon className="h-4 w-4" aria-hidden="true" />
              <p className="mt-5 text-xl font-semibold">{metric.value}</p>
              <p className="mt-1 text-[11px] leading-tight text-[#4c5147]">{metric.label}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-3 pt-2">
          {handoffs.map((item, index) => (
            <article
              key={item.label}
              className="handoff-row grid gap-3 border border-white/10 bg-white/[0.08] p-4"
              style={{ animationDelay: `${index * 140}ms` }}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-white">{item.label}</p>
                  <p className="text-xs text-[#b9bba9]">Owner: {item.owner}</p>
                </div>
                <span className={`status-dot status-${item.tone}`} />
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-xs">
                <span className="border border-white/10 bg-black/20 p-2 text-[#e9ecd7]">{item.state}</span>
                <ArrowRight className="h-4 w-4 text-[#d8ff52]" aria-hidden="true" />
                <span className="border border-[#d8ff52]/30 bg-[#d8ff52]/10 p-2 text-[#f8ffd8]">
                  {item.risk}
                </span>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-[auto_1fr] gap-3 border border-[#d8ff52]/30 bg-[#d8ff52] p-4 text-[#10130f]">
          <Clock3 className="mt-1 h-5 w-5" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">Next action: approve 3 purchase bills</p>
            <p className="mt-1 text-xs text-[#3c412f]">Keeps tomorrow&apos;s production and customer promises aligned.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
