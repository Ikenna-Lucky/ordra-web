import type { LucideIcon } from "lucide-react";

export function MetricSymbol({
  danger = false,
  Icon,
}: {
  danger?: boolean;
  Icon: LucideIcon;
}) {
  return (
    <span
      className={`inline-flex size-14 shrink-0 items-center justify-center rounded-[16px] border ${
        danger
          ? "border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]"
          : "border-[rgb(0_123_95_/_12%)] bg-[rgb(0_123_95_/_8%)] text-[var(--green)]"
      }`}
    >
      <Icon size={25} strokeWidth={1.9} aria-hidden="true" />
    </span>
  );
}
