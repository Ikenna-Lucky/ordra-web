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
  const [memberInvitation, setMemberInvitation] = useState(false);
  const [existingAccount, setExistingAccount] = useState(false);
  const [inspecting, setInspecting] = useState(true);
  const pending = useRef(false);
  useEffect(() => {
    const parameters = new URLSearchParams(window.location.hash.slice(1));
    const value = parameters.get("token") ?? "";
    const member = parameters.get("kind") === "member";
    const controller = new AbortController();
    async function inspect() {
      setToken(value);
      setMemberInvitation(member);
      try {
        if (member && value) {
          const response = await fetch(
            `${API_BASE_URL}/member-invitations/inspect`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token: value }),
              signal: controller.signal,
            },
          );
          if (!response.ok)
            throw new Error(
              "This invitation is unavailable or has expired. Ask your workspace administrator for a new one.",
            );
          const result = await response.json();
          setExistingAccount(
            Boolean(result.data?.existingAccount ?? result.existingAccount),
          );
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setStatus(
          error instanceof Error
            ? error.message
            : "We couldn’t check this invitation. Reopen the link to try again.",
        );
        setToken("");
      } finally {
        if (!controller.signal.aborted) setInspecting(false);
      }
    }
    void inspect();
    return () => controller.abort();
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (!existingAccount && password !== form.get("confirm")) {
      setStatus("The passwords don’t match. Please try again.");
      return;
    }
    pending.current = true;
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch(
        `${API_BASE_URL}/${memberInvitation ? "member-invitations/accept" : "access-requests/accept-invitation"}`,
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
            ? "Check your password and invitation. If the link has expired, ask your workspace administrator for a new one."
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
            Your invitation is accepted. Sign in using the workspace identifier
            and email address in your invitation.
          </p>
          <Link className={s.primary} href="/login">
            Go to your workspace
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          <p className={s.description}>
            {existingAccount
              ? "Enter your existing Ordra password to join this workspace. Your password stays the same for your other workspaces."
              : "Choose a password to accept your invitation and start working with your team."}
          </p>
          <form onSubmit={submit} className={s.form} aria-busy={busy}>
            <div className={s.fieldLabel}>
              <label htmlFor="invitation-password">
                {existingAccount ? "Your Ordra password" : "Create password"}
              </label>
              <div className={s.passwordField}>
                <input
                  id="invitation-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    existingAccount ? "current-password" : "new-password"
                  }
                  required
                  minLength={existingAccount ? 1 : 12}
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
              {existingAccount
                ? "Use the password you already use to sign in to Ordra."
                : "At least 12 characters. A few memorable words make a good starting point."}
            </p>
            {!existingAccount && (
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
            )}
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
            <button
              disabled={busy || !token || inspecting}
              className={s.primary}
            >
              {inspecting
                ? "Checking invitation…"
                : busy
                  ? "Accepting invitation…"
                  : "Accept invitation"}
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
