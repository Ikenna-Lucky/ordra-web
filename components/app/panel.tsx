const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

export function Panel({
  title,
  meta,
  children,
  id,
  tone = "light",
}: {
  title: string;
  meta?: string;
  children: React.ReactNode;
  id?: string;
  tone?: "light" | "warm";
}) {
  const toneClasses = {
    light:
      "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] text-[var(--ink)] shadow-[0_12px_35px_rgb(37_32_20_/_5%)]",
    warm:
      "border-[rgb(81_61_30_/_12%)] bg-[#f4ead8] text-[var(--ink)] shadow-[0_14px_38px_rgb(37_32_20_/_5%)]",
  }[tone];

  const metaClasses = "bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]";

  return (
    <article
      className={`rounded-[14px] border p-5 ${toneClasses}`}
      id={id}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
          {title}
        </h2>
        {meta ? (
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${metaClasses}`}>
            {meta}
          </span>
        ) : null}
      </div>
      {children}
    </article>
  );
}
