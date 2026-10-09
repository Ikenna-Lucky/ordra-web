export function SparkBars({ muted = false }: { muted?: boolean }) {
  return (
    <span
      className={`inline-flex h-12 w-28 items-end justify-end gap-1.5 ${
        muted ? "opacity-55" : ""
      }`}
      aria-hidden="true"
    >
      {[0.32, 0.48, 0.68, 0.55, 0.82, 1].map((height, index) => (
        <span
          className={`w-2.5 rounded-t-sm ${
            muted ? "bg-[rgb(16_20_15_/_14%)]" : "bg-[rgb(0_123_95_/_42%)]"
          }`}
          key={index}
          style={{ height: `${height * 42}px` }}
        />
      ))}
    </span>
  );
}
