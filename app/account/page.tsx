"use client";

import { useState, type FormEvent } from "react";
import { AppNotice } from "@/components/app/app-state";
import { AppShell } from "@/components/app/app-shell";
import { Panel } from "@/components/app/panel";
import { ordraApi } from "@/lib/api";
import {
  failureFeedback,
  successFeedback,
  warningFeedback,
  type Feedback,
} from "@/lib/feedback";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

export default function AccountPage() {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [saving, setSaving] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const currentPassword = String(values.get("currentPassword") ?? "");
    const newPassword = String(values.get("newPassword") ?? "");

    if (newPassword !== values.get("confirm")) {
      setFeedback(
        warningFeedback("The new passwords don’t match. Please try again."),
      );
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const { message } = await ordraApi.changePassword({
        currentPassword,
        newPassword,
      });
      form.reset();
      setShowPasswords(false);
      setFeedback(successFeedback(message));
    } catch (error) {
      setFeedback(
        failureFeedback(
          error,
          "We couldn’t change your password. Please try again.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  const type = showPasswords ? "text" : "password";
  return (
    <AppShell active="account">
      {feedback ? <AppNotice {...feedback} /> : null}

      <header>
        <h1
          className={`${displayFont} m-0 text-[2.65rem] font-[390] leading-[1.06] max-[760px]:text-[2.1rem]`}
        >
          Your account
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
          Your password is the same for every workspace you belong to.
        </p>
      </header>

      <div className="max-w-[560px]">
        <Panel title="Change password">
          <form
            onSubmit={changePassword}
            className="grid gap-4"
            aria-busy={saving}
          >
            <PasswordField
              label="Current password"
              name="currentPassword"
              type={type}
              autoComplete="current-password"
            />
            <PasswordField
              label="New password"
              name="newPassword"
              type={type}
              autoComplete="new-password"
              minLength={12}
              hint="At least 12 characters."
            />
            <PasswordField
              label="Confirm new password"
              name="confirm"
              type={type}
              autoComplete="new-password"
              minLength={12}
            />
            <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="size-4 accent-[var(--green)]"
                checked={showPasswords}
                onChange={(event) => setShowPasswords(event.target.checked)}
              />
              Show passwords
            </label>
            <p className="m-0 text-sm leading-relaxed text-[var(--muted)]">
              You will stay signed in here. Your other devices will be signed
              out.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="min-h-11 w-fit cursor-pointer rounded-md border-0 bg-[var(--green-dark)] px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 max-[480px]:w-full"
            >
              {saving ? "Saving…" : "Change password"}
            </button>
          </form>
        </Panel>
      </div>
    </AppShell>
  );
}

function PasswordField({
  label,
  hint,
  name,
  ...input
}: {
  label: string;
  hint?: string;
  name: string;
  type: string;
  autoComplete: string;
  minLength?: number;
}) {
  const hintId = `${name}-hint`;
  return (
    <div className="grid gap-2">
      <label htmlFor={name} className="text-sm font-semibold">
        {label}
      </label>
      <input
        {...input}
        id={name}
        name={name}
        required
        maxLength={128}
        aria-describedby={hint ? hintId : undefined}
        className="min-h-11 w-full rounded-md border border-[var(--field-border)] bg-[#fffdf7] px-3 text-sm font-semibold text-[var(--ink)]"
      />
      {hint ? (
        <p id={hintId} className="m-0 text-xs text-[var(--muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
