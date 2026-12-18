"use client";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { EntryFrame } from "@/components/onboarding/entry-frame";
import s from "@/components/onboarding/onboarding.module.css";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { API_BASE_URL } from "@/lib/api";
export default function AcceptInvitationPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [token, setToken] = useState("");
  const [status, setStatus] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  useEffect(() => {
    const value =
      new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
    Promise.resolve().then(() => setToken(value));
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== form.get("confirm")) {
      setStatus("The passwords don’t match. Please try again.");
      return;
    }
    pending.current = true;
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch(
        `${API_BASE_URL}/access-requests/accept-invitation`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, password }),
          signal: AbortSignal.timeout(20000),
        },
      );
      if (!response.ok)
        throw new Error(
          response.status === 400
            ? "This invitation is invalid, expired or already used. Ask the Ordra team for a new one."
            : "We couldn’t set your password. Please try again.",
        );
      setDone(true);
      window.history.replaceState(null, "", window.location.pathname);
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "We couldn’t connect. Please try again.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <EntryFrame kind="invitation">
      <span className={s.formMark}>
        {done ? (
          <Check size={24} aria-hidden="true" />
        ) : (
          <KeyRound size={23} aria-hidden="true" />
        )}
      </span>
      <p className={s.eyebrow}>
        {done ? "Invitation accepted" : "Your invitation · final step"}
      </p>
      <h2>{done ? "You’re ready to begin." : "Make this workspace yours."}</h2>
      {done ? (
        <div role="status" className={s.success}>
          <p>
            Your password is set. Sign in using the workspace identifier and
            email address in your invitation.
          </p>
          <Link className={s.primary} href="/login">
            Go to your workspace
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          <p className={s.description}>
            Choose a password to accept your invitation and start working with
            your team.
          </p>
          <form onSubmit={submit} className={s.form} aria-busy={busy}>
            <div className={s.fieldLabel}>
              <label htmlFor="invitation-password">Create password</label>
              <div className={s.passwordField}>
                <input
                  id="invitation-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={128}
                  className={s.input}
                  aria-describedby="password-guidance"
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
            </div>
            <p id="password-guidance" className={s.hint}>
              At least 12 characters. A few memorable words make a good starting
              point.
            </p>
            <label className={s.fieldLabel}>
              Confirm password
              <input
                name="confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                className={s.input}
              />
            </label>
            {status && (
              <p role="alert" className={s.error}>
                {status}
              </p>
            )}
            {!token && (
              <p role="alert" className={s.notice}>
                Open the complete invitation link from your email to set your
                password.
              </p>
            )}
            <button disabled={busy || !token} className={s.primary}>
              {busy ? "Setting up your password…" : "Accept invitation"}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>
          <div className={s.formAside}>
            <ShieldCheck size={16} aria-hidden="true" />
            <p>
              This invitation is just for you. It can be used once and expires
              after 48 hours.
            </p>
          </div>
        </>
      )}
    </EntryFrame>
  );
}
