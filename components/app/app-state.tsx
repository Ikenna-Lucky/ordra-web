"use client";

import {
  AlertTriangle,
  CheckCircle2,
  CircleHelp,
  CircleX,
  Inbox,
} from "lucide-react";
import type { ReactNode } from "react";
import type { FeedbackTone } from "@/lib/feedback";

type AppNoticeProps = {
  message: string;
  tone?: FeedbackTone;
};

type AppEmptyStateProps = {
  action?: ReactNode;
  message: string;
  title?: string;
};

const amberNotice =
  "border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_9%)] text-[var(--amber-text)]";

const noticeStyles = {
  success: {
    className:
      "border-[rgb(0_123_95_/_18%)] bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]",
    icon: CheckCircle2,
    title: "Action completed",
  },
  warning: {
    className: amberNotice,
    icon: AlertTriangle,
    title: "Needs attention",
  },
  error: {
    className:
      "border-[rgb(165_57_45_/_20%)] bg-[rgb(165_57_45_/_8%)] text-[var(--danger)]",
    icon: CircleX,
    title: "Something went wrong",
  },
  unconfirmed: {
    className: amberNotice,
    icon: AlertTriangle,
    title: "Not confirmed",
  },
};

export function AppNotice({ message, tone = "warning" }: AppNoticeProps) {
  const { className, icon: Icon, title } = noticeStyles[tone];
  const isSuccess = tone === "success";

  return (
    <section
      aria-live={isSuccess ? "polite" : "assertive"}
      className={`grid grid-cols-[34px_minmax(0,1fr)] items-start gap-3 rounded-[14px] border px-4 py-3 text-sm shadow-[0_10px_28px_rgb(37_32_20_/_4%)] ${className}`}
      role={isSuccess ? "status" : "alert"}
    >
      <span className="grid size-8 place-items-center rounded-full bg-[#fffdf7]/75">
        <Icon size={17} aria-hidden="true" />
      </span>
      <span className="grid gap-0.5">
        <strong className="text-[0.82rem]">{title}</strong>
        <span className="font-medium leading-[1.45]">{message}</span>
      </span>
    </section>
  );
}

export function AppEmptyState({
  action,
  message,
  title = "No records yet",
}: AppEmptyStateProps) {
  return (
    <div className="grid min-h-[150px] place-items-center rounded-[12px] border border-dashed border-[rgb(16_20_15_/_16%)] bg-[#fffdf7] px-5 py-6 text-center">
      <div className="grid max-w-[360px] justify-items-center gap-3">
        <span className="grid size-11 place-items-center rounded-[14px] bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]">
          <Inbox size={19} aria-hidden="true" />
        </span>
        <span>
          <strong className="block text-sm text-[var(--ink)]">{title}</strong>
          <span className="mt-1 block text-sm font-medium leading-[1.5] text-[var(--muted)]">
            {message}
          </span>
        </span>
        {action ? <span>{action}</span> : null}
      </div>
    </div>
  );
}

export function AppHelpState({ message }: { message: string }) {
  return (
    <div className="grid grid-cols-[34px_minmax(0,1fr)] items-start gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm text-[var(--muted)]">
      <span className="grid size-8 place-items-center rounded-full bg-[rgb(16_20_15_/_5%)] text-[var(--ink)]">
        <CircleHelp size={17} aria-hidden="true" />
      </span>
      <span className="font-medium leading-[1.45]">{message}</span>
    </div>
  );
}
