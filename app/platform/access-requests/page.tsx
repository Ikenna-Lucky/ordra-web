"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  RefreshCw,
  LogOut,
  ShieldCheck,
  LockKeyhole,
} from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";
import { EntryFrame } from "@/components/onboarding/entry-frame";
import s from "@/components/onboarding/onboarding.module.css";
import { API_BASE_URL } from "@/lib/api";
type AccessRequest = {
  id: string;
  company: string;
  ownerName: string | null;
  email: string;
  market: string;
  locations: string;
  stockSetup: string;
  firstWorkflow: string;
  status: string;
  acceptedAt: string | null;
};
type Delivery = {
  id: string;
  recipient: string;
  subject: string;
  status: string;
  attempts: number;
};
export default function AccessRequestReviewPage() {
  const [filter, setFilter] = useState("PENDING");
  const [search, setSearch] = useState("");
  const [token, setToken] = useState("");
  const [rows, setRows] = useState<AccessRequest[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const responses = await Promise.all([
          fetch(`${API_BASE_URL}/platform/access-requests`, {
            cache: "no-store",
          }),
          fetch(`${API_BASE_URL}/platform/access-requests/delivery-status`, {
            cache: "no-store",
          }),
        ]);
        if (!responses.every((response) => response.ok)) return;
        const [requests, emails] = await Promise.all(
          responses.map((response) => response.json()),
        );
        if (active) {
          setRows(requests);
          setDeliveries(emails);
          setToken("cookie-session");
        }
      } catch {
        /* The sign-in form remains available if verification fails. */
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, []);
  async function request(path: string, accessToken: string, body?: unknown) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        "Content-Type": "application/json",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
      if (response.status === 400)
        throw new Error(
          "Check the approval details. Only United States/USD workspaces are currently supported; keep other market requests pending.",
        );
      if (response.status === 401) setToken("");
      throw new Error(
        response.status === 403
          ? "This page requires a platform owner or administrator account."
          : response.status === 409
            ? "This request changed or the email/workspace is already in use. Refresh and review the details."
            : "The request couldn’t be completed. Check the details and try again.",
      );
    }
    return response.json();
  }
  async function refresh(accessToken = token) {
    const [requests, emailRows] = await Promise.all([
      request("/platform/access-requests", accessToken),
      request("/platform/access-requests/delivery-status", accessToken),
    ]);
    setRows(requests);
    setDeliveries(emailRows);
  }
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API_BASE_URL}/platform/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: fields.get("email"),
          password: fields.get("password"),
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok)
        throw new Error(
          "Sign-in failed. Use your platform administrator credentials.",
        );
      const result = await response.json();
      form.reset();
      await refresh(result.accessToken);
      setToken(result.accessToken);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "We couldn’t connect.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function act(id: string, action: string, body: unknown = {}) {
    setBusy(true);
    setMessage("");
    try {
      await request(`/platform/access-requests/${id}/${action}`, token, body);
      await refresh();
      setMessage(
        action === "approve" || action === "resend-invitation"
          ? "Invitation queued. Check email delivery status below."
          : "Request rejected.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "We couldn’t complete this action.",
      );
    } finally {
      setBusy(false);
    }
  }
  const labels: Record<string, string> = {
    US: "United States",
    GB: "United Kingdom",
    NG: "Nigeria",
    EU: "European Union",
    OTHER: "Other market",
    ONE: "1 location",
    TWO_TO_FIVE: "2–5 locations",
    SIX_PLUS: "6+ locations",
    MULTI_MARKET: "Multiple markets",
    SINGLE: "Single warehouse",
    MULTIPLE: "Multiple warehouses",
    WAREHOUSE_AND_SHOP: "Warehouse and shop",
    NONE: "No stock module",
    SALES: "Sales orders and dispatch",
    PURCHASING: "Purchasing",
    FINANCE: "Invoices and payments",
    INVENTORY: "Stock transfers and counts",
    PENDING: "Awaiting review",
    APPROVED: "Approved",
    REJECTED: "Not approved",
    SENT: "Sent",
    FAILED: "Needs attention",
    SENDING: "Sending",
    SUPERSEDED: "Replaced",
  };
  if (!token)
    return (
      <EntryFrame kind="platform">
        <span className={s.formMark}>
          <ShieldCheck size={23} aria-hidden="true" />
        </span>
        <p className={s.eyebrow}>Platform administration</p>
        <h2>Welcome back.</h2>
        <p className={s.description}>
          Sign in to review access requests and prepare workspaces for the
          businesses joining Ordra.
        </p>
        {message && (
          <p role="alert" className={s.error}>
            {message}
          </p>
        )}
        <form onSubmit={login} className={s.form} aria-busy={busy}>
          <label className={s.fieldLabel}>
            Platform email
            <input
              className={s.input}
              name="email"
              type="email"
              autoComplete="username"
              placeholder="you@company.com"
              required
            />
          </label>
          <label className={s.fieldLabel}>
            Password
            <input
              className={s.input}
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button disabled={busy} className={s.primary}>
            {busy ? "Signing in…" : "Sign in to platform"}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </form>
        <div className={s.formAside}>
          <LockKeyhole size={15} aria-hidden="true" />
          <p>
            For Ordra platform owners and administrators. To manage your own
            business, use <Link href="/login">workspace sign-in</Link>.
          </p>
        </div>
      </EntryFrame>
    );
  return (
    <main className={s.review}>
      <header className={s.reviewHeader}>
        <div className={s.reviewBrand}>
          <Link href="/" aria-label="Ordra home" className={s.logo}>
            <OrdraLogo tone="ivory" priority />
          </Link>
          <span>Platform operations</span>
        </div>
        <div className={s.reviewHeaderActions}>
          <button
            disabled={busy}
            className={s.secondary}
            onClick={() => {
              setBusy(true);
              void refresh()
                .catch(() => setMessage("Couldn’t refresh requests."))
                .finally(() => setBusy(false));
            }}
          >
            <RefreshCw size={14} aria-hidden="true" />
            Refresh
          </button>
          <button
            disabled={busy}
            className={s.secondary}
            onClick={async () => {
              setBusy(true);
              try {
                await request("/platform/auth/logout", token, {});
              } catch {
                setMessage("Your local session has been cleared.");
              } finally {
                setToken("");
                setRows([]);
                setDeliveries([]);
                setBusy(false);
              }
            }}
          >
            <LogOut size={14} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </header>
      <div className={s.reviewContent}>
        <div className={s.reviewTitle}>
          <div>
            <p className={s.eyebrow}>Ordra administration</p>
            <h1>Access requests</h1>
            <p>
              Review requests, confirm the workspace details and invite the
              owner.
            </p>
          </div>
          <dl className={s.summaryCounts}>
            <div>
              <dt>Awaiting review</dt>
              <dd>
                <strong>
                  {rows.filter((row) => row.status === "PENDING").length}
                </strong>
              </dd>
            </div>
            <div>
              <dt>Approved</dt>
              <dd>
                <strong>
                  {rows.filter((row) => row.status === "APPROVED").length}
                </strong>
              </dd>
            </div>
          </dl>
        </div>
        {message && (
          <p role="status" className={s.notice}>
            {message}
          </p>
        )}
        <div className={s.reviewGrid}>
          <section aria-label="Access requests" className={s.requestList}>
            <div className={s.reviewToolbar}>
              <label className={s.fieldLabel}>
                Find a business or owner
                <input
                  className={s.input}
                  type="search"
                  placeholder="Search name or email"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <label className={s.fieldLabel}>
                Request status
                <select
                  className={s.input}
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                >
                  <option value="PENDING">Awaiting review</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Declined</option>
                  <option value="ALL">All requests</option>
                </select>
              </label>
            </div>
            {rows.length > 0 &&
              !rows.some(
                (row) =>
                  (filter === "ALL" || row.status === filter) &&
                  `${row.company} ${row.ownerName ?? ""} ${row.email}`
                    .toLowerCase()
                    .includes(search.trim().toLowerCase()),
              ) && (
                <div className={s.empty}>
                  <strong>No matching requests.</strong>Try a different name or
                  choose another status.
                </div>
              )}
            {rows.length === 0 && (
              <div className={s.empty}>
                <strong>No requests to review yet.</strong>New business requests
                will appear here after someone submits the access form.
              </div>
            )}
            {rows
              .filter(
                (row) =>
                  (filter === "ALL" || row.status === filter) &&
                  `${row.company} ${row.ownerName ?? ""} ${row.email}`
                    .toLowerCase()
                    .includes(search.trim().toLowerCase()),
              )
              .map((row) => (
                <article key={row.id} className={s.requestCard}>
                  <div className={s.requestCardHead}>
                    <div>
                      <h2>{row.company}</h2>
                      <p className={s.email}>{row.email}</p>
                    </div>
                    <span className={s.badge} data-state={row.status}>
                      {row.acceptedAt
                        ? "Owner has joined"
                        : (labels[row.status] ?? row.status)}
                    </span>
                  </div>
                  <dl className={s.requestFacts}>
                    {[
                      ["Owner", row.ownerName ?? "Not provided"],
                      ["Requested market", row.market],
                      ["Locations", row.locations],
                      ["Stock setup", row.stockSetup],
                      ["First workflow", row.firstWorkflow],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{labels[value] ?? value}</dd>
                      </div>
                    ))}
                  </dl>
                  {row.status === "PENDING" && (
                    <form
                      className={s.approvalForm}
                      aria-busy={busy}
                      onSubmit={(event) => {
                        event.preventDefault();
                        const form = new FormData(event.currentTarget);
                        void act(row.id, "approve", {
                          tenantSlug: form.get("tenantSlug"),
                          ownerName: form.get("ownerName"),
                          countryCode: form.get("countryCode"),
                        });
                      }}
                    >
                      <div className={s.approvalIntro}>
                        <h3>Prepare their workspace</h3>
                        <p>
                          Confirm these details before sending the owner an
                          invitation to set their password.
                        </p>
                      </div>
                      <div className={s.approvalFields}>
                        <label className={s.fieldLabel}>
                          Workspace identifier
                          <input
                            className={s.input}
                            name="tenantSlug"
                            required
                            pattern="[a-z0-9]+(-[a-z0-9]+)*"
                            maxLength={80}
                            placeholder="atlas-trading"
                          />
                          <small>
                            Used when the owner signs in. Lowercase letters,
                            numbers and hyphens.
                          </small>
                        </label>
                        <label className={s.fieldLabel}>
                          Owner’s full name
                          <input
                            className={s.input}
                            name="ownerName"
                            defaultValue={row.ownerName ?? ""}
                            required
                            minLength={2}
                            maxLength={120}
                            placeholder="Full name"
                          />
                        </label>
                        <label className={s.fieldLabel}>
                          Operating country
                          <select
                            className={s.input}
                            name="countryCode"
                            defaultValue={row.market === "US" ? "US" : ""}
                            required
                          >
                            <option value="" disabled>
                              Select a supported country
                            </option>
                            <option value="US">United States · USD</option>
                          </select>
                          <small>
                            Other markets are not yet available. Keep those
                            requests pending.
                          </small>
                        </label>
                      </div>
                      <div className={s.cardActions}>
                        <button disabled={busy} className={s.primary}>
                          Approve and invite owner
                          <ArrowRight size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className={s.danger}
                          onClick={() => {
                            if (window.confirm("Reject this access request?"))
                              void act(row.id, "reject");
                          }}
                        >
                          Decline request
                        </button>
                      </div>
                    </form>
                  )}
                  {row.status === "APPROVED" && !row.acceptedAt && (
                    <div className={s.resend}>
                      <button
                        disabled={busy}
                        className={s.secondary}
                        onClick={() => void act(row.id, "resend-invitation")}
                      >
                        Send a new invitation
                        <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </article>
              ))}
          </section>
          <aside className={s.deliveryPanel}>
            <p className={s.eyebrow}>Communication log</p>
            <h2>Email delivery</h2>
            <p>Follow each review notification and owner invitation.</p>
            {deliveries.length === 0 ? (
              <div className={s.empty}>No emails queued yet.</div>
            ) : (
              <ul className={s.mailList}>
                {deliveries.map((mail) => (
                  <li key={mail.id}>
                    <strong>{mail.subject}</strong>
                    <p>{mail.recipient}</p>
                    <div className={s.mailMeta}>
                      <span className={s.badge} data-state={mail.status}>
                        {labels[mail.status] ?? mail.status}
                      </span>
                      <span>
                        {mail.attempts}{" "}
                        {mail.attempts === 1 ? "attempt" : "attempts"}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className={s.reviewPolicy}>
              Approval creates one initial branch and warehouse. Additional
              locations and workflows need setup afterwards. Current
              provisioning supports United States/USD workspaces.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
