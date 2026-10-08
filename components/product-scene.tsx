import { ArrowRight, Banknote, Boxes, CheckCircle2, Clock3, PackageCheck, Truck } from "lucide-react";

const rails = [
  ["Sales", "Tola", "Waiting stock", "2 SKUs short"],
  ["Purchase", "Musa", "Approve bill", "Vendor due today"],
  ["Dispatch", "Amaka", "Route assigned", "Lekki before 4 PM"],
  ["Finance", "Ife", "Match payment", "Bank feed ready"]
];

const pulses = [
  { label: "Stock exposure", value: "NGN 4.8m", icon: Boxes },
  { label: "Cash pending", value: "NGN 1.2m", icon: Banknote },
  { label: "Open dispatch", value: "18", icon: Truck }
];

export function ProductScene() {
  return (
    <div className="product-scene" aria-label="Animated Ordra product preview">
      <div className="scene-grid" />
      <div className="scene-ticket scene-ticket-one">
        <span>PO-1048</span>
        <strong>Approved</strong>
      </div>
      <div className="scene-ticket scene-ticket-two">
        <span>SO-2281</span>
        <strong>Hold stock</strong>
      </div>

      <div className="browser-slab">
        <div className="slab-topbar">
          <div className="traffic">
            <span />
            <span />
            <span />
          </div>
          <p>ordra.local/control-desk</p>
        </div>

        <div className="slab-body">
          <aside className="mini-sidebar">
            <span className="mini-logo">O</span>
            {["Desk", "Stock", "Sales", "Bills"].map((item) => (
              <span key={item}>{item}</span>
            ))}
          </aside>

          <section className="mini-workspace">
            <div className="mini-heading">
              <div>
                <p>Today</p>
                <h2>Control desk</h2>
              </div>
              <span className="ready-pill">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Live
              </span>
            </div>

            <div className="pulse-grid">
              {pulses.map((pulse) => (
                <div key={pulse.label} className="pulse-card">
                  <pulse.icon className="h-4 w-4" aria-hidden="true" />
                  <strong>{pulse.value}</strong>
                  <span>{pulse.label}</span>
                </div>
              ))}
            </div>

            <div className="rail-stack">
              {rails.map(([module, owner, status, risk], index) => (
                <div className="handoff-rail" key={module} style={{ animationDelay: `${index * 180}ms` }}>
                  <span>{module}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{owner}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <strong>{status}</strong>
                  <em>{risk}</em>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <div className="phone-slab">
        <div className="phone-speaker" />
        <p className="phone-label">Next action</p>
        <h3>Approve 3 purchase bills</h3>
        <div className="phone-meter">
          <span />
        </div>
        <div className="phone-row">
          <Clock3 className="h-4 w-4" aria-hidden="true" />
          <span>Before 2:00 PM</span>
        </div>
        <div className="phone-row">
          <PackageCheck className="h-4 w-4" aria-hidden="true" />
          <span>Protect tomorrow stock</span>
        </div>
      </div>
    </div>
  );
}
