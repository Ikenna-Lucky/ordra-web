import { SalesTrend } from "@/components/app/sales-trend";
import type { MonthlySales } from "@/lib/api";

type Row = { label: string; raw: number; value: string };
const colors = ["#14745b", "#b87832", "#657cad"];
export function ReportVisuals({
  currency,
  monthlySales,
  issues,
  available,
}: {
  currency: string;
  monthlySales?: MonthlySales;
  issues: Row[];
  available: boolean;
}) {
  const total = issues.reduce((sum, row) => sum + row.raw, 0);
  return (
    <section
      className="grid min-w-0 grid-cols-2 gap-4 max-[900px]:grid-cols-1"
      aria-label="Report charts"
    >
      <article className="min-w-0 rounded-[14px] border border-black/10 bg-[#fffaf1] p-5">
        <h2 className="text-lg font-semibold">
          Invoiced and collected by month
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Posted invoices and payments received in the last 6 months.
        </p>
        {monthlySales ? (
          <SalesTrend currency={currency} months={monthlySales.months} />
        ) : (
          <p className="mt-8 text-sm text-[var(--muted)]">
            Your sales graph will appear when report data is available.
          </p>
        )}
      </article>
      <article className="min-w-0 rounded-[14px] border border-black/10 bg-[#fffaf1] p-5">
        <h2 className="text-lg font-semibold">Where work needs attention</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Share of recorded alerts by area. One order may produce more than one
          alert.
        </p>
        {available && total > 0 ? (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6">
            <div className="relative h-44 w-44 shrink-0">
              <svg
                viewBox="0 0 120 120"
                className="h-full w-full -rotate-90"
                role="img"
                aria-label={issues
                  .map((row) => `${row.label}: ${row.raw} alerts`)
                  .join("; ")}
              >
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="#e8e9df"
                  strokeWidth="14"
                />
                {issues.map((row, index) => {
                  const share = (row.raw / total) * 100;
                  const start =
                    (issues
                      .slice(0, index)
                      .reduce((sum, item) => sum + item.raw, 0) /
                      total) *
                    100;
                  return (
                    <circle
                      key={row.label}
                      cx="60"
                      cy="60"
                      r="46"
                      pathLength="100"
                      fill="none"
                      stroke={colors[index]}
                      strokeWidth="14"
                      strokeDasharray={`${share} ${100 - share}`}
                      strokeDashoffset={-start}
                    >
                      <title>
                        {row.label}: {row.raw} alerts ({Math.round(share)}%)
                      </title>
                    </circle>
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <strong className="text-2xl tabular-nums">{total}</strong>
                <span className="text-xs text-[var(--muted)]">alerts</span>
              </div>
            </div>
            <ul className="grid gap-4 text-sm">
              {issues.map((row, index) => (
                <li key={row.label} className="flex items-center gap-3">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: colors[index] }}
                  />
                  <span>{row.label}</span>
                  <strong>{row.raw}</strong>
                  <span className="text-[var(--muted)]">
                    {Math.round((row.raw / total) * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-8 text-sm text-[var(--muted)]">
            {available
              ? "No alerts to show. There is no breakdown to display yet."
              : "Your alert breakdown will appear when report data is available."}
          </p>
        )}
      </article>
    </section>
  );
}
