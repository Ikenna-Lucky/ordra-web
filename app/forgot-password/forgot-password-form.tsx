"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, Mail } from "lucide-react";
import s from "@/components/onboarding/onboarding.module.css";
import { ApiError, ordraApi } from "@/lib/api";

export function ForgotPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    setBusy(true);
    setError("");
    try {
      const { message } = await ordraApi.forgotPassword(email.trim());
      setSent(message);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "We couldn’t connect. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <span className={s.formMark}>
        <Mail size={23} aria-hidden="true" />
      </span>
      <h2>{sent ? "Check your email" : "Forgot your password?"}</h2>
      {sent ? (
        <div role="status" className={s.success}>
          <p>
            {sent} It works once, for 30 minutes. If you don’t see it, check
            your spam folder.
          </p>
          <Link className={s.primary} href="/login">
            Back to sign in
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          <p className={s.description}>
            Enter your work email and we’ll send you a link to choose a new
            password.
          </p>
          <form onSubmit={submit} className={s.form} aria-busy={busy}>
            <label className={s.fieldLabel}>
              Work email
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                className={s.input}
              />
            </label>
            {error && (
              <p role="alert" className={`${s.error} mb-0!`}>
                {error}
              </p>
            )}
            <button disabled={busy} className={s.primary}>
              {busy ? "Sending link…" : "Send link"}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <Link className={s.secondary} href="/login">
              Back to sign in
            </Link>
          </form>
        </>
      )}
    </>
  );
}
