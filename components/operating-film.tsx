import {
  Banknote,
  Boxes,
  CheckCircle2,
  FileCheck2,
  ShoppingCart,
  Truck,
} from "lucide-react";

const stations = [
  { label: "Order", detail: "SO-2281", icon: ShoppingCart },
  { label: "Stock", detail: "2 SKUs short", icon: Boxes },
  { label: "Approval", detail: "Bill cleared", icon: FileCheck2 },
  { label: "Cash", detail: "Payment matched", icon: Banknote },
  { label: "Dispatch", detail: "Route released", icon: Truck },
];

const eventLog = [
  "Sales order received",
  "Stock risk detected",
  "Purchase bill approved",
  "Cash impact updated",
  "Dispatch released",
];

export function OperatingFilm() {
  return (
    <section
      className="operating-film"
      aria-label="Animated Ordra operating film"
    >
      <div className="film-topline">
        <span>Ordra operating film</span>
        <span>8s loop</span>
      </div>

      <div className="film-stage">
        <div className="film-city" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>

        <div className="film-map" aria-hidden="true">
          <span className="route-line route-one" />
          <span className="route-line route-two" />
          <span className="route-line route-three" />
        </div>

        <div className="film-command">
          <div>
            <p>Control desk</p>
            <h2>Next action changes as work moves.</h2>
          </div>
          <strong>Live</strong>
        </div>

        <div className="film-rail">
          {stations.map((station, index) => (
            <div className="film-station" key={station.label}>
              <station.icon className="h-5 w-5" aria-hidden="true" />
              <span>{station.label}</span>
              <strong>{station.detail}</strong>
              <i style={{ animationDelay: `${index * 1.55}s` }} />
            </div>
          ))}
        </div>

        <div className="order-token token-one">
          <span>SO-2281</span>
          <strong>₦845k</strong>
        </div>
        <div className="order-token token-two">
          <span>PO-1048</span>
          <strong>Approve</strong>
        </div>

        <div className="stock-alert">
          <span>Stock hold</span>
          <strong>Generator belt x 12</strong>
        </div>

        <div className="approval-stamp">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          Approved
        </div>

        <div className="cash-panel">
          <span>Cash movement</span>
          <strong>+₦620k</strong>
          <div>
            <i />
            <i />
            <i />
          </div>
        </div>

        <div className="dispatch-card">
          <Truck className="h-5 w-5" aria-hidden="true" />
          <span>Lekki route released</span>
        </div>

        <div className="film-caption">
          <p className="caption caption-one">Order enters from sales.</p>
          <p className="caption caption-two">
            Ordra flags stock pressure before checkout.
          </p>
          <p className="caption caption-three">
            Approval clears the bottleneck.
          </p>
          <p className="caption caption-four">
            Cash and dispatch update together.
          </p>
        </div>
      </div>

      <div className="film-footer">
        {eventLog.map((event, index) => (
          <div className="film-event" key={event}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <p>{event}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
