"use client";
import { useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Building2,
  Globe2,
  Mail,
  MapPinned,
  PackageCheck,
  Route,
  UserRound,
} from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
const fieldClass =
  "min-h-12 w-full rounded-full border border-[rgb(16_20_15_/_14%)] bg-[rgb(255_250_240_/_92%)] px-4 text-sm text-[var(--ink)] outline-none placeholder:text-[rgb(16_20_15_/_38%)] focus:border-[var(--green)]";

export function RequestAccessForm() {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setSending(true);
    setError("");
    const values = new FormData(event.currentTarget);
    const body = Object.fromEntries(
      [
        "company",
        "ownerName",
        "email",
        "market",
        "locations",
        "stockSetup",
        "firstWorkflow",
      ].map((key) => [key, String(values.get(key) ?? "").trim()]),
    );
    try {
      const response = await fetch(`${API_BASE_URL}/access-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok)
        throw new Error(
          response.status === 429
            ? "You’ve sent several requests. Please wait a few minutes before trying again."
            : response.status === 400
              ? "Please check your business details and email address, then try again."
              : "We couldn’t send your request. Please try again shortly.",
        );
      setSent(true);
    } catch (failure) {
      setError(
        failure instanceof Error && failure.name === "Error"
          ? failure.message
          : "We couldn’t connect. Check your connection and try again. Your details are still here.",
      );
    } finally {
      pending.current = false;
      setSending(false);
    }
  }
  if (sent)
    return (
      <div
        role="status"
        className="rounded-2xl border border-[var(--green)]/20 p-6"
      >
        <h2 className="text-xl font-semibold">Request received</h2>
        <p className="mt-3 text-sm leading-relaxed">
          We’ll review your business details and email you about the next step.
          Your workspace will be created after approval.
        </p>
      </div>
    );
  return (
    <form
      onSubmit={submit}
      aria-busy={sending}
      className="grid gap-4 max-[560px]:gap-3"
    >
      <label className="grid gap-2">
        <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
          Owner’s full name
        </span>
        <div className="relative">
          <UserRound
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
            size={18}
            aria-hidden="true"
          />
          <input
            className={`${fieldClass} pl-11`}
            name="ownerName"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
            placeholder="Your full name"
            type="text"
          />
        </div>
      </label>
      <label className="grid gap-2">
        <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
          Company
        </span>
        <div className="relative">
          <Building2
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
            size={18}
            aria-hidden="true"
          />
          <input
            className={`${fieldClass} pl-11`}
            name="company"
            required
            minLength={2}
            maxLength={120}
            placeholder="Northline Supply Co."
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
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
            size={18}
            aria-hidden="true"
          />
          <input
            className={`${fieldClass} pl-11`}
            name="email"
            required
            maxLength={254}
            placeholder="owner@company.com"
            type="email"
          />
        </div>
      </label>

      <div className="grid grid-cols-2 gap-3 max-[720px]:grid-cols-1">
        <label className="grid gap-2">
          <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
            Market
          </span>
          <div className="relative">
            <Globe2
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
              size={18}
              aria-hidden="true"
            />
            <select
              name="market"
              required
              className={`${fieldClass} appearance-none pl-11`}
            >
              <option value="US">United States</option>
              <option value="GB">United Kingdom</option>
              <option value="EU">European Union</option>
              <option value="NG">Nigeria</option>
              <option value="OTHER">Other market</option>
            </select>
          </div>
        </label>
        <label className="grid gap-2">
          <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
            Locations
          </span>
          <div className="relative">
            <MapPinned
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
              size={18}
              aria-hidden="true"
            />
            <select
              name="locations"
              required
              className={`${fieldClass} appearance-none pl-11`}
            >
              <option value="ONE">1 location</option>
              <option value="TWO_TO_FIVE">2 to 5 locations</option>
              <option value="SIX_PLUS">6+ locations</option>
              <option value="MULTI_MARKET">Multi-market rollout</option>
            </select>
          </div>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 max-[720px]:grid-cols-1">
        <label className="grid gap-2">
          <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
            Stock setup
          </span>
          <div className="relative">
            <PackageCheck
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
              size={18}
              aria-hidden="true"
            />
            <select
              name="stockSetup"
              required
              className={`${fieldClass} appearance-none pl-11`}
            >
              <option value="SINGLE">Single warehouse</option>
              <option value="MULTIPLE">Multiple warehouses</option>
              <option value="WAREHOUSE_AND_SHOP">
                Warehouse + shop floors
              </option>
              <option value="NONE">No stock module yet</option>
            </select>
          </div>
        </label>
        <label className="grid gap-2">
          <span className="text-[0.72rem] font-black uppercase tracking-[0.12em] text-[var(--green)]">
            First workflow
          </span>
          <div className="relative">
            <Route
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[rgb(16_20_15_/_42%)]"
              size={18}
              aria-hidden="true"
            />
            <select
              name="firstWorkflow"
              required
              className={`${fieldClass} appearance-none pl-11`}
            >
              <option value="SALES">Sales orders and dispatch</option>
              <option value="PURCHASING">Purchase approval to payment</option>
              <option value="FINANCE">Invoices and bank reconciliation</option>
              <option value="INVENTORY">Transfers and stock counts</option>
            </select>
          </div>
        </label>
      </div>

      <button
        className="mt-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-0 bg-[var(--green)] text-white font-black shadow-[0_16px_40px_rgb(0_87_67_/_22%)]"
        type="submit"
        disabled={sending}
      >
        {sending ? "Sending request…" : "Send access request"}
        <ArrowRight size={16} aria-hidden="true" />
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
    </form>
  );
}
