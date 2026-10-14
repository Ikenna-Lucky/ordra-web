"use client";

import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

type OperationFeedbackProps = {
  message: string;
};

export function OperationFeedback({ message }: OperationFeedbackProps) {
  const tone = feedbackTone(message);
  const Icon =
    tone === "success" ? CheckCircle2 : tone === "warning" ? AlertTriangle : Info;
  const styles = {
    error:
      "border-[rgb(140_31_18_/_18%)] bg-[rgb(140_31_18_/_8%)] text-[#8c2414]",
    success:
      "border-[rgb(0_123_95_/_18%)] bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]",
    warning:
      "border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_9%)] text-[var(--amber)]",
  }[tone];

  return (
    <div
      aria-live="polite"
      className={`grid grid-cols-[34px_minmax(0,1fr)] items-start gap-3 rounded-[12px] border px-4 py-3 text-sm font-semibold ${styles}`}
      role={tone === "success" ? "status" : "alert"}
    >
      <span className="grid size-8 place-items-center rounded-full bg-white/55">
        <Icon size={17} aria-hidden="true" />
      </span>
      <span>
        <strong className="block">{feedbackTitle(tone)}</strong>
        <span className="mt-0.5 block font-medium leading-[1.45]">{message}</span>
      </span>
    </div>
  );
}

function feedbackTone(message: string) {
  const normalized = message.toLowerCase();

  if (
    [
      "could not",
      "failed",
      "required",
      "choose",
      "enter",
      "need ",
      "only ",
      "sign in",
      "unable",
    ].some((word) => normalized.includes(word))
  ) {
    return "warning" as const;
  }

  if (
    [
      "created",
      "updated",
      "saved",
      "posted",
      "recorded",
      "queued",
      "completed",
      "received",
      "matched",
      "reversed",
      "locked",
      "opened",
      "generated",
      "confirmed",
      "ready",
      "assigned",
      "granted",
      "revoked",
      "removed",
      "activated",
      "disabled",
      "deactivated",
      "archived",
      "imported",
    ].some((word) => normalized.includes(word))
  ) {
    return "success" as const;
  }

  return "warning" as const;
}

function feedbackTitle(tone: "error" | "success" | "warning") {
  return {
    error: "Could not complete action",
    success: "Action completed",
    warning: "Action needs attention",
  }[tone];
}
