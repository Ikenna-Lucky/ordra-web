"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, KeyRound, Mail } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { ApiError, ordraApi } from "@/lib/api";
import { saveSession, clearSession } from "@/lib/session";

const fieldClass =
  "min-h-12 w-full rounded-full border border-[var(--field-border)] bg-white px-4 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]";

export function LoginForm() {
  useEffect(() => {
    clearSession();
  }, []);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const tenantSlug = String(formData.get("tenantSlug") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      const session = await ordraApi.login({ tenantSlug, email, password });
      saveSession(session);
      const next = new URLSearchParams(window.location.search).get("next");
      const safeNext =
        next &&
        /^\/(account|dashboard|sales|orders|customers|returns|inventory|products|purchases|suppliers|finance|reports|settings)(\/|\?|$)/.test(
          next,
        ) &&
        !next.includes("\\")
          ? next
          : "/dashboard";
      router.replace(safeNext);
    } catch (caughtError) {
      const message =
        caughtError instanceof ApiError
          ? caughtError.message
          : "Unable to sign in right now. Check your details and try again.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-2">
          <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
            Workspace slug
          </span>
          <div className="relative">
            <Building2
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[var(--muted)]"
              size={18}
              aria-hidden="true"
            />
            <input
              autoComplete="organization"
              className={`${fieldClass} pl-11`}
              maxLength={80}
              name="tenantSlug"
              placeholder="northline-supply"
              required
              type="text"
            />
          </div>
        </label>
        <label className="grid gap-2">
          <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
            Work email
          </span>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[var(--muted)]"
              size={18}
              aria-hidden="true"
            />
            <input
              autoComplete="email"
              className={`${fieldClass} pl-11`}
              name="email"
              placeholder="owner@company.com"
              required
              type="email"
            />
          </div>
        </label>
        <label className="grid gap-2">
          <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
            Password
          </span>
          <div className="relative">
            <KeyRound
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[var(--muted)]"
              size={18}
              aria-hidden="true"
            />
            <input
              autoComplete="current-password"
              className={`${fieldClass} pl-11`}
              maxLength={128}
              minLength={8}
              name="password"
              placeholder="Enter your password"
              required
              type="password"
            />
          </div>
        </label>

        <Link
          className="justify-self-end text-sm font-black text-[var(--green)] no-underline hover:underline"
          href="/forgot-password"
        >
          Forgot password?
        </Link>

        {error ? (
          <p
            className="m-0 rounded-2xl border border-[rgb(185_108_0_/_22%)] bg-[rgb(185_108_0_/_8%)] p-3 text-sm leading-[1.5] text-[var(--amber-text)]"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <button
          className="mt-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-0 bg-[var(--green)] font-black text-white shadow-[0_16px_40px_rgb(0_87_67_/_22%)] disabled:cursor-not-allowed disabled:opacity-70"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Checking workspace..." : "Continue to workspace"}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>

      <div className="mt-6 rounded-[24px] border border-[rgb(0_123_95_/_16%)] bg-[rgb(0_123_95_/_5%)] p-4">
        <p className="m-0 text-sm leading-[1.6] text-[var(--muted)]">
          No workspace yet?{" "}
          <Link
            className="font-black text-[var(--green)] no-underline hover:underline"
            href="/request-access"
          >
            Request access
          </Link>{" "}
          and we will prepare the workspace before your first invite.
        </p>
      </div>
    </>
  );
}
