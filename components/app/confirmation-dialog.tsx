"use client";

import { useCallback, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

type ConfirmationOptions = {
  confirmLabel?: string;
  description: string;
  title: string;
  tone?: "default" | "danger";
};

type PendingConfirmation = ConfirmationOptions & {
  resolve: (confirmed: boolean) => void;
};

export function useConfirmationDialog() {
  const [pending, setPending] = useState<PendingConfirmation | null>(null);

  const confirm = useCallback((options: ConfirmationOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending({ ...options, resolve });
    });
  }, []);

  const close = useCallback(
    (confirmed: boolean) => {
      pending?.resolve(confirmed);
      setPending(null);
    },
    [pending],
  );

  function ConfirmationDialog() {
    if (!pending) {
      return null;
    }

    const isDanger = pending.tone === "danger";
    const Icon = isDanger ? AlertTriangle : CheckCircle2;

    return (
      <div
        aria-labelledby="ordra-confirm-title"
        aria-modal="true"
        className="fixed inset-0 z-[90] grid place-items-center bg-[rgb(7_23_18_/_42%)] px-4 py-6 backdrop-blur-sm"
        role="dialog"
      >
        <div className="w-full max-w-[430px] rounded-[14px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf1] p-5 shadow-[0_28px_70px_rgb(7_23_18_/_24%)]">
          <div className="grid grid-cols-[42px_minmax(0,1fr)] gap-3">
            <span
              className={`grid size-10 place-items-center rounded-[10px] ${
                isDanger
                  ? "bg-[rgb(185_108_0_/_12%)] text-[var(--amber)]"
                  : "bg-[rgb(0_123_95_/_9%)] text-[var(--green-dark)]"
              }`}
            >
              <Icon size={20} aria-hidden="true" />
            </span>
            <div>
              <h2
                className="m-0 text-[1.08rem] font-semibold text-[var(--ink)]"
                id="ordra-confirm-title"
              >
                {pending.title}
              </h2>
              <p className="mt-2 mb-0 text-sm leading-[1.5] text-[var(--muted)]">
                {pending.description}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              className="min-h-10 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-4 text-sm font-bold text-[var(--muted)]"
              onClick={() => close(false)}
              type="button"
            >
              Cancel
            </button>
            <button
              className={`min-h-10 cursor-pointer rounded-md px-4 text-sm font-bold text-white ${
                isDanger ? "bg-[var(--amber)]" : "bg-[var(--green-dark)]"
              }`}
              onClick={() => close(true)}
              type="button"
            >
              {pending.confirmLabel ?? "Confirm"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return { confirm, ConfirmationDialog };
}
