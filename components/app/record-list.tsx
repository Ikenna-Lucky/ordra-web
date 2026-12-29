import type { ReactNode } from "react";

// Rows share the list's columns, so every row lines up with the headings.
// In a narrow space each row becomes a small two-column card.
export const recordRow =
  "col-span-full grid grid-cols-2 items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm [overflow-wrap:anywhere] @min-[660px]:grid-cols-subgrid @min-[660px]:gap-x-5";

export const recordActions =
  "flex gap-2 @max-[660px]:col-span-full @min-[660px]:justify-end";

export function RecordList({
  children,
  headings,
}: {
  children: ReactNode;
  headings: [string, string, string, string, string];
}) {
  return (
    <div className="@container">
      <div className="grid gap-2 @min-[660px]:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto_auto_auto_auto] @min-[660px]:gap-x-5">
        <div className="col-span-full hidden border-x border-transparent px-4 text-xs font-bold text-[var(--muted)] @min-[660px]:grid @min-[660px]:grid-cols-subgrid">
          {headings.map((heading, index) => (
            <span className={index === 3 ? "text-right" : ""} key={heading}>
              {heading}
            </span>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}
