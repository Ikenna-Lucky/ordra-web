"use client";

import { useState } from "react";
import type { MonthlySales } from "@/lib/api";
import { axisTop } from "@/lib/chart-scale";

// The dots differ too, so the lines can be told apart without colour.
const lines = [
  {
    key: "invoicedMinor",
    label: "Invoiced",
    color: "#4a6fc0",
    dot: "bg-[#4a6fc0]",
  },
  {
    key: "collectedMinor",
    label: "Collected",
    color: "var(--green)",
    dot: "bg-[#fffaf1]",
  },
] as const;

export function SalesTrend({
  currency,
  months,
}: {
  currency: string;
  months: MonthlySales["months"];
}) {
  const [active, setActive] = useState<number | null>(null);
  const top = axisTop(
    Math.max(...months.flatMap((m) => [m.invoicedMinor, m.collectedMinor]), 0),
  );

  if (top === 0) {
    return (
      <p className="mt-8 text-sm text-[var(--muted)]">
        No posted invoices or payments in the last 6 months yet.
      </p>
    );
  }

  // Positions are percentages, so the graph fits any width.
  const x = (index: number) => ((index + 0.5) / months.length) * 100;
  const y = (amount: number) => 100 - (amount / top) * 100;
  const shown = active === null ? null : months[active];

  return (
    <div className="mt-5">
      <ul className="m-0 flex list-none gap-5 p-0 text-sm">
        {lines.map((line) => (
          <li className="flex items-center gap-2" key={line.key}>
            <span
              aria-hidden="true"
              className={`size-2.5 rounded-full border-2 ${line.dot}`}
              style={{ borderColor: line.color }}
            />
            {line.label}
          </li>
        ))}
      </ul>

      <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 text-xs text-[var(--muted)] tabular-nums">
        <div className="relative h-44" aria-hidden="true">
          {/* keeps the column as wide as its longest label */}
          <span className="invisible">{money(top, currency, true)}</span>
          {[top, top / 2, 0].map((amount) => (
            <span
              className="absolute right-0 -translate-y-1/2"
              key={amount}
              style={{ top: `${y(amount)}%` }}
            >
              {money(amount, currency, true)}
            </span>
          ))}
        </div>

        <div className="relative h-44" onPointerLeave={() => setActive(null)}>
          {[0, 50, 100].map((line) => (
            <span
              className="absolute inset-x-0 h-px bg-[rgb(16_20_15_/_10%)]"
              key={line}
              style={{ top: `${line}%` }}
            />
          ))}
          {active !== null && (
            <span
              className="absolute inset-y-0 w-px bg-[var(--field-border)]"
              style={{ left: `${x(active)}%` }}
            />
          )}
          <svg
            aria-hidden="true"
            className="absolute inset-0 size-full overflow-visible"
            preserveAspectRatio="none"
            viewBox="0 0 100 100"
          >
            {lines.map((line) => (
              <polyline
                fill="none"
                key={line.key}
                points={months
                  .map((month, index) => `${x(index)},${y(month[line.key])}`)
                  .join(" ")}
                stroke={line.color}
                strokeLinejoin="round"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {lines.map((line) =>
            months.map((month, index) => (
              <span
                aria-hidden="true"
                className={`absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${line.dot}`}
                key={line.key + month.month}
                style={{
                  borderColor: line.color,
                  left: `${x(index)}%`,
                  top: `${y(month[line.key])}%`,
                }}
              />
            )),
          )}

          {/* one hover and keyboard area for each month */}
          <div className="absolute inset-0 flex">
            {months.map((month, index) => (
              <span
                aria-label={`${monthName(month.month, "long")}: ${lines
                  .map(
                    (line) =>
                      `${line.label} ${money(month[line.key], currency)}`,
                  )
                  .join(", ")}`}
                className="flex-1 rounded-md focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                key={month.month}
                onBlur={() => setActive(null)}
                onFocus={() => setActive(index)}
                onPointerEnter={() => setActive(index)}
                role="img"
                tabIndex={0}
              />
            ))}
          </div>

          {/* 13rem is the width of this box, so it stays inside the graph */}
          {shown && active !== null && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-2 z-10 grid w-52 gap-1 rounded-[10px] border border-[var(--line)] bg-[#fffdf7] px-3 py-2 shadow-[0_8px_24px_rgb(37_32_20_/_12%)]"
              style={
                active < months.length / 2
                  ? { left: `min(${x(active)}% + 12px, 100% - 13rem)` }
                  : { right: `min(${100 - x(active)}% + 12px, 100% - 13rem)` }
              }
            >
              <span>{monthName(shown.month, "long")}</span>
              {lines.map((line) => (
                <span className="flex items-center gap-2" key={line.key}>
                  <span
                    className="h-0.5 w-3"
                    style={{ background: line.color }}
                  />
                  <strong className="text-sm text-[var(--ink)]">
                    {money(shown[line.key], currency)}
                  </strong>
                  {line.label}
                </span>
              ))}
            </div>
          )}
        </div>

        <span />
        <div className="mt-3 flex text-center" aria-hidden="true">
          {months.map((month) => (
            <span className="flex-1" key={month.month}>
              {monthName(month.month, "short")}
            </span>
          ))}
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="w-fit cursor-pointer font-semibold text-[var(--green-dark)]">
          Show as a table
        </summary>
        <table className="mt-3 w-full tabular-nums">
          <thead className="text-xs text-[var(--muted)]">
            <tr>
              <th className="py-1 text-left">Month</th>
              {lines.map((line) => (
                <th className="py-1 text-right" key={line.key}>
                  {line.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {months.map((month) => (
              <tr
                className="border-t border-[rgb(16_20_15_/_8%)]"
                key={month.month}
              >
                <td className="py-1.5">{monthName(month.month, "long")}</td>
                {lines.map((line) => (
                  <td className="py-1.5 text-right" key={line.key}>
                    {money(month[line.key], currency)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

// "2026-12" becomes "Dec" or "December 2026".
function monthName(month: string, length: "short" | "long") {
  return new Intl.DateTimeFormat("en", {
    month: length,
    timeZone: "UTC",
    year: length === "long" ? "numeric" : undefined,
  }).format(new Date(`${month}-01T00:00:00Z`));
}

function money(amountMinor: number, currency: string, compact = false) {
  return new Intl.NumberFormat("en", {
    currency,
    maximumFractionDigits: compact ? 1 : 2,
    minimumFractionDigits: compact ? 0 : 2,
    notation: compact ? "compact" : "standard",
    style: "currency",
  }).format(amountMinor / 100);
}
