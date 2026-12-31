"use client";

import { useCallback, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";

type Refresh = () => Promise<unknown>;

/** Keeps a confirmed write separate from the read needed to update the screen. */
export function useWorkflowRefresh() {
  const busyRef = useRef(false);
  const retryRef = useRef<Refresh | null>(null);
  const retryingRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);

  const begin = useCallback(() => {
    if (busyRef.current || retryRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    return true;
  }, []);

  const finish = useCallback(() => {
    busyRef.current = false;
    setBusy(false);
  }, []);

  const refresh = useCallback(async (read: Refresh) => {
    try {
      // Detail loaders return false when their read fails.
      if ((await read()) === false) throw new Error("Refresh failed");
      retryRef.current = null;
      setStale(false);
      setRetryFailed(false);
      return true;
    } catch {
      // Never let a read failure enter the caller's mutation error handler.
      retryRef.current = read;
      setStale(true);
      return false;
    }
  }, []);

  const retry = useCallback(async () => {
    const read = retryRef.current;
    if (!read || busyRef.current || retryingRef.current) return;
    retryingRef.current = true;
    setRetrying(true);
    setRetryFailed(false);
    try {
      setRetryFailed(!(await refresh(read)));
    } finally {
      retryingRef.current = false;
      setRetrying(false);
    }
  }, [refresh]);

  return {
    begin,
    finish,
    refresh,
    blocked: busy || stale,
    notice: stale ? (
      <section
        role="status"
        aria-live="polite"
        className="grid grid-cols-[24px_minmax(0,1fr)] items-start gap-3 rounded-[12px] border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_9%)] px-4 py-3 text-sm text-[var(--ink)]"
      >
        <AlertTriangle
          size={20}
          aria-hidden="true"
          className="mt-0.5 text-[var(--amber-text)]"
        />
        <div className="min-w-0">
          <strong className="block">
            Action saved; displayed data needs refreshing
          </strong>
          <p className="mt-1 mb-3 leading-[1.5] text-[var(--muted)]">
            {retryFailed
              ? "The refresh still could not finish. "
              : "The latest data could not be loaded. "}
            Your action succeeded. Further actions are paused until this screen
            is up to date. Retry refresh only reloads data; it does not repeat
            the action.
          </p>
          <button
            type="button"
            disabled={retrying || busy}
            onClick={() => void retry()}
            className="min-h-11 rounded-md border border-[var(--line)] bg-[#fffdf7] px-4 py-2 font-bold text-[var(--green-dark)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--green-dark)] disabled:cursor-wait disabled:opacity-60"
          >
            {retrying ? "Refreshing data…" : "Retry refresh"}
          </button>
        </div>
      </section>
    ) : null,
  };
}
