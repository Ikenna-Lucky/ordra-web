"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { AlertDialog } from "radix-ui";

type ConfirmationOptions = {
  confirmLabel?: string;
  dismissLabel?: string;
  description: string;
  details?: string[];
  title: string;
  tone?: "default" | "danger";
  decisionNote?: {
    initialValue: string;
    onChange: (value: string) => void;
    label?: string;
    hint?: string;
    required?: boolean;
  };
};

type PendingConfirmation = ConfirmationOptions & {
  opener: HTMLElement | null;
  resolve: (confirmed: boolean) => void;
};

export function useConfirmationDialog() {
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const pendingRef = useRef<PendingConfirmation | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const current = pendingRef.current;
      pendingRef.current = null;
      current?.resolve(false);
    };
  }, []);

  const confirm = useCallback((options: ConfirmationOptions) => {
    // A second request must not replace the action the operator is reviewing.
    if (!mountedRef.current || pendingRef.current) {
      return Promise.resolve(false);
    }
    return new Promise<boolean>((resolve) => {
      const next = {
        ...options,
        opener:
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null,
        resolve,
      };
      pendingRef.current = next;
      setPending(next);
    });
  }, []);

  const close = useCallback((confirmed: boolean) => {
    const current = pendingRef.current;
    if (!current) return;
    pendingRef.current = null;
    setPending(null);
    current.resolve(confirmed);
  }, []);

  return {
    confirm,
    confirmationDialog: pending ? (
      <ConfirmationDialog pending={pending} onClose={close} />
    ) : null,
  };
}

// Keep the component type stable when the owning page rerenders.
function ConfirmationDialog({
  pending,
  onClose,
}: {
  pending: PendingConfirmation;
  onClose: (confirmed: boolean) => void;
}) {
  const isDanger = pending.tone === "danger";
  const [note, setNote] = useState(pending.decisionNote?.initialValue ?? "");
  const needsNote = Boolean(pending.decisionNote?.required) && !note.trim();
  const Icon = isDanger ? AlertTriangle : CheckCircle2;

  return (
    <AlertDialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose(false);
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[90] bg-[rgb(7_23_18_/_42%)] backdrop-blur-sm" />
        <AlertDialog.Content
          className="fixed top-1/2 left-1/2 z-[91] max-h-[calc(100dvh-3rem)] w-[calc(100%-2rem)] max-w-[430px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[14px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf1] p-5 shadow-[0_28px_70px_rgb(7_23_18_/_24%)]"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (pending.opener?.isConnected) pending.opener.focus();
          }}
        >
          <div className="grid grid-cols-[42px_minmax(0,1fr)] gap-3">
            <span
              className={`grid size-10 place-items-center rounded-[10px] ${isDanger ? "bg-[rgb(165_57_45_/_10%)] text-[var(--danger)]" : "bg-[rgb(0_123_95_/_9%)] text-[var(--green-dark)]"}`}
            >
              <Icon size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0 break-words">
              <AlertDialog.Title className="m-0 text-[1.08rem] font-semibold text-[var(--ink)]">
                {pending.title}
              </AlertDialog.Title>
              <AlertDialog.Description className="mt-2 mb-0 text-sm leading-[1.5] text-[var(--muted)]">
                {pending.description}
              </AlertDialog.Description>
              {pending.details?.length ? (
                <ul className="mt-3 mb-0 grid list-none gap-1 p-0 text-sm font-semibold text-[var(--ink)]">
                  {pending.details.map((detail, index) => (
                    <li key={index}>{detail}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
          {pending.decisionNote ? (
            <label className="mt-4 grid gap-2 text-sm font-semibold text-[var(--ink)]">
              {pending.decisionNote.label ?? "Decision note (optional)"}
              <textarea
                rows={3}
                maxLength={500}
                required={pending.decisionNote.required}
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  pending.decisionNote?.onChange(event.target.value);
                }}
                className="w-full rounded-md border border-[var(--field-border)] bg-white p-3 font-normal focus-visible:outline-2 focus-visible:outline-[var(--green-dark)]"
              />
              <span className="font-normal text-[var(--muted)]">
                {pending.decisionNote.hint ?? "Saved with your decision."}{" "}
                {note.length}/500 characters.
              </span>
            </label>
          ) : null}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <button
                className="min-h-11 rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-4 text-sm font-bold text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--green-dark)]"
                onClick={() => onClose(false)}
                type="button"
              >
                {pending.dismissLabel ?? "Cancel"}
              </button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <button
                className={`min-h-11 max-w-full rounded-md px-4 py-2 text-sm font-bold break-words text-white disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--green-dark)] ${isDanger ? "bg-[var(--danger)]" : "bg-[var(--green-dark)]"}`}
                disabled={needsNote}
                onClick={() => onClose(true)}
                type="button"
              >
                {pending.confirmLabel ?? "Confirm"}
              </button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
