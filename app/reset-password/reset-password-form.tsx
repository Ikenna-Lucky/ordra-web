"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Eye, EyeOff, KeyRound } from "lucide-react";
import s from "@/components/onboarding/onboarding.module.css";
import { ApiError, ordraApi } from "@/lib/api";
import { clearSession } from "@/lib/session";

export function ResetPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    // The part after # stays in the browser, so the link is never in server logs.
    const token = new URLSearchParams(window.location.hash.slice(1)).get(
      "token",
    );

    if (!token || !/^[a-f0-9]{64}$/.test(token)) {
      setError("This link is not complete. Open the full link in your email.");
      return;
    }
    if (password !== form.get("confirm")) {
      setError("The passwords don’t match. Please try again.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await ordraApi.resetPassword({ token, password });
      clearSession();
      window.history.replaceState(null, "", window.location.pathname);
      setDone(true);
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

  if (done) {
    return (
      <>
        <span className={s.formMark}>
          <Check size={24} aria-hidden="true" />
        </span>
        <h2>Password changed</h2>
        <div role="status" className={s.success}>
          <p>
            You were signed out on every device. Sign in again with your new
            password.
          </p>
          <Link className={s.primary} href="/login">
            Go to sign in
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </>
    );
  }

  const inputType = showPassword ? "text" : "password";
  return (
    <>
      <span className={s.formMark}>
        <KeyRound size={23} aria-hidden="true" />
      </span>
      <h2>Choose a new password</h2>
      <p className={s.description}>
        You will be signed out on every device, then you can sign in again.
      </p>
      <form onSubmit={submit} className={s.form} aria-busy={busy}>
        <div className={s.fieldLabel}>
          <label htmlFor="new-password">New password</label>
          <div className={s.passwordField}>
            <input
              id="new-password"
              name="password"
              type={inputType}
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              className={s.input}
              aria-describedby="password-hint"
            />
            <button
              type="button"
              className={s.reveal}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff size={17} aria-hidden="true" />
              ) : (
                <Eye size={17} aria-hidden="true" />
              )}
            </button>
          </div>
          <p id="password-hint" className={`${s.hint} font-normal`}>
            At least 12 characters.
          </p>
        </div>
        <label className={s.fieldLabel}>
          Confirm new password
          <input
            name="confirm"
            type={inputType}
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            className={s.input}
          />
        </label>
        {error && (
          <p role="alert" className={`${s.error} mb-0!`}>
            {error}
          </p>
        )}
        <button disabled={busy} className={s.primary}>
          {busy ? "Saving…" : "Save new password"}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
        <Link className={s.secondary} href="/forgot-password">
          Ask for a new link
        </Link>
      </form>
    </>
  );
}
