const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

export function Panel({
  title,
  meta,
  children,
  id,
}: {
  title: string;
  meta?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <article
      className="rounded-[24px] border border-[rgb(16_20_15_/_10%)] bg-white p-5 shadow-[0_16px_45px_rgb(37_32_20_/_6%)]"
      id={id}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
          {title}
        </h2>
        {meta ? (
          <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
            {meta}
          </span>
        ) : null}
      </div>
      {children}
    </article>
  );
}
