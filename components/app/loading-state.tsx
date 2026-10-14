"use client";

import { OrdraLogo } from "@/components/brand/ordra-logo";

type OrdraLoaderProps = {
  label?: string;
  tone?: "primary" | "ivory";
};

type SkeletonBlockProps = {
  className?: string;
};

type WorkspaceLoadingStateProps = {
  label?: string;
};

export function OrdraLoader({
  label = "Loading workspace",
  tone = "primary",
}: OrdraLoaderProps) {
  return (
    <div
      aria-live="polite"
      className="inline-grid justify-items-center gap-3 text-center"
      role="status"
    >
      <span className="relative grid size-16 place-items-center rounded-[18px] bg-[#fffdf7] shadow-[0_14px_40px_rgb(37_32_20_/_8%)]">
        <span className="absolute inset-0 rounded-[18px] border border-[rgb(0_123_95_/_14%)]" />
        <span className="animate-pulse">
          <OrdraLogo
            markOnly
            tone={tone}
            className="size-10 object-contain"
            priority
          />
        </span>
      </span>
      <span className="text-sm font-semibold text-[var(--muted)]">{label}</span>
    </div>
  );
}

export function SkeletonBlock({ className = "" }: SkeletonBlockProps) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded-[10px] bg-[linear-gradient(90deg,rgb(16_20_15_/_5%),rgb(0_123_95_/_8%),rgb(16_20_15_/_5%))] bg-[length:220%_100%] ${className}`}
    />
  );
}

export function WorkspaceLoadingState({
  label = "Loading live workspace data",
}: WorkspaceLoadingStateProps) {
  return (
    <section className="grid gap-4">
      <div className="grid min-h-[220px] place-items-center rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-6 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <OrdraLoader label={label} />
      </div>

      <div className="grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[720px]:grid-cols-1">
        {[0, 1, 2, 3].map((item) => (
          <div
            className="grid gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4"
            key={item}
          >
            <SkeletonBlock className="h-4 w-3/5" />
            <SkeletonBlock className="h-9 w-2/5" />
            <SkeletonBlock className="h-4 w-4/5" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,0.58fr)_minmax(0,0.42fr)] gap-4 max-[980px]:grid-cols-1">
        <div className="grid gap-3 rounded-[14px] border border-[rgb(16_20_15_/_8%)] bg-[#fffaf1] p-5">
          <SkeletonBlock className="h-5 w-44" />
          {[0, 1, 2, 3].map((item) => (
            <SkeletonBlock className="h-14 w-full" key={item} />
          ))}
        </div>
        <div className="grid gap-3 rounded-[14px] border border-[rgb(16_20_15_/_8%)] bg-[#fffaf1] p-5">
          <SkeletonBlock className="h-5 w-36" />
          <SkeletonBlock className="h-32 w-full" />
          <SkeletonBlock className="h-14 w-full" />
        </div>
      </div>
    </section>
  );
}
