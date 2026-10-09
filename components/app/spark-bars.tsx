export function SparkBars({ muted = false }: { muted?: boolean }) {
  const heights = [18, 28, 36, 30, 42, 34, 48];

  return (
    <div className="flex h-12 items-end gap-1" aria-hidden="true">
      {heights.map((height, index) => (
        <span
          className={
            muted
              ? "w-2.5 rounded-t bg-[#d8cdbb]"
              : "w-2.5 rounded-t bg-[rgb(0_123_95_/_58%)]"
          }
          key={`${height}-${index}`}
          style={{ height }}
        />
      ))}
    </div>
  );
}
