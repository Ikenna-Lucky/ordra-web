"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { AppEmptyState } from "@/components/app/app-state";
import { changeAddress, readAddress, type ListAddress } from "@/lib/list-page";
import { readSession } from "@/lib/session";

const smallButton =
  "min-h-9 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 text-sm font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55";

// The search, filter and page live in the address, so going back keeps your place.
export function useListAddress<F extends string>(filters: readonly F[]) {
  return readAddress(useSearchParams(), filters);
}

export function updateList(changes: Parameters<typeof changeAddress>[1]) {
  const { pathname, search } = window.location;
  window.history.replaceState(
    null,
    "",
    pathname + changeAddress(search, changes),
  );
}

// For lists that the backend searches. Older answers are ignored.
export function useSearchResults<
  T extends { totalPages: number },
  F extends string,
>(
  { filter, page, search }: ListAddress<F>,
  load: (accessToken: string, address: ListAddress<F>) => Promise<T>,
) {
  const key = `${filter}|${page}|${search}`;
  const [loaded, setLoaded] = useState<{
    failed: boolean;
    key: string;
    result: T | null;
  }>({ failed: false, key: "", result: null });

  useEffect(() => {
    const session = readSession();
    if (!session) return;
    let isCurrent = true;

    load(session.accessToken, { filter, page, search })
      .then((result) => {
        if (!isCurrent) return;
        if (result.totalPages > 0 && page > result.totalPages)
          updateList({ page: String(result.totalPages) });
        else setLoaded({ failed: false, key, result });
      })
      .catch(() => {
        if (isCurrent) setLoaded({ failed: true, key, result: null });
      });

    return () => {
      isCurrent = false;
    };
  }, [filter, key, load, page, search]);

  return {
    failed: loaded.failed,
    loading: loaded.key !== key,
    result: loaded.result,
  };
}

export function ListSearch({ label, value }: { label: string; value: string }) {
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Follow the address when something else changed it, but never while typing.
  useEffect(() => {
    if (!input.current || timer.current) return;
    if (input.current.value.trim() !== value) input.current.value = value;
  }, [value]);

  return (
    <label className="grid grid-cols-[18px_minmax(0,1fr)] items-center gap-2 rounded-[12px] border border-[var(--field-border)] bg-[#fffdf7] px-3 py-2 text-sm text-[var(--muted)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-[var(--focus-ring)]">
      <Search size={16} aria-hidden="true" />
      <input
        aria-label={label}
        className="min-w-0 bg-transparent text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
        defaultValue={value}
        maxLength={120}
        onChange={(event) => {
          const search = event.target.value.trim();
          window.clearTimeout(timer.current);
          // Wait for a short pause in the typing.
          timer.current = window.setTimeout(() => {
            timer.current = undefined;
            updateList({ search });
          }, 300);
        }}
        placeholder={label}
        ref={input}
        type="search"
      />
    </label>
  );
}

export function ListFilters<F extends string>({
  filters,
  value,
}: {
  filters: ReadonlyArray<{ label: string; value: F }>;
  value: F;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => (
        <button
          aria-pressed={value === filter.value}
          className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-bold transition ${
            value === filter.value
              ? "border-[var(--green)] bg-[rgb(0_123_95_/_10%)] text-[var(--green-dark)]"
              : "border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] text-[var(--muted)] hover:border-[rgb(0_123_95_/_30%)] hover:text-[var(--green-dark)]"
          }`}
          key={filter.value}
          onClick={() =>
            updateList({
              filter: filter === filters[0] ? "" : filter.value,
            })
          }
          type="button"
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}

export function ListPager({
  page,
  pageSize,
  total,
  totalPages,
}: {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const format = (value: number) => new Intl.NumberFormat("en").format(value);
  const goTo = (nextPage: number, button: HTMLButtonElement) => {
    updateList({ page: String(nextPage) });
    button.closest("article")?.scrollIntoView();
  };

  return (
    <nav
      aria-label="Pages"
      className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[rgb(16_20_15_/_8%)] pt-4 text-sm"
    >
      <span
        aria-live="polite"
        className="font-semibold tabular-nums text-[var(--muted)]"
      >
        {format((page - 1) * pageSize + 1)} to{" "}
        {format(Math.min(page * pageSize, total))} of {format(total)}
      </span>
      <span className="flex gap-2">
        <button
          className={smallButton}
          disabled={page <= 1}
          onClick={(event) => goTo(page - 1, event.currentTarget)}
          type="button"
        >
          Back
        </button>
        <button
          className={smallButton}
          disabled={page >= totalPages}
          onClick={(event) => goTo(page + 1, event.currentTarget)}
          type="button"
        >
          Next
        </button>
      </span>
    </nav>
  );
}

export function NothingFound({ search }: { search: string }) {
  return (
    <AppEmptyState
      action={
        <button
          className={smallButton}
          onClick={() => updateList({ filter: "", search: "" })}
          type="button"
        >
          Show all
        </button>
      }
      message={
        search
          ? "Try another word, or show the full list."
          : "Choose another filter, or show the full list."
      }
      title={
        search ? "Nothing matches your search" : "Nothing matches this filter"
      }
    />
  );
}
