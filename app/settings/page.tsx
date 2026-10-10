"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Globe2,
  ShieldCheck,
  Warehouse,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { MetricSymbol } from "@/components/app/metric-symbol";
import {
  CurrentUserContext,
  TenantHealthSummary,
  TenantMarketSettings,
  TenantStructure,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type SettingsData = {
  context: CurrentUserContext;
  health: TenantHealthSummary;
  market: TenantMarketSettings;
  structure: TenantStructure;
};

export default function SettingsPage() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");

  useEffect(() => {
    let isMounted = true;
    const session = readSession();

    if (!session) {
      Promise.resolve().then(() => {
        if (isMounted) {
          setLoadState("signed-out");
        }
      });
      return;
    }

    Promise.all([
      ordraApi.me(session.accessToken),
      ordraApi.tenantHealth(session.accessToken),
      ordraApi.tenantMarketSettings(session.accessToken),
      ordraApi.tenantStructure(session.accessToken),
    ])
      .then(([context, health, market, structure]) => {
        if (!isMounted) {
          return;
        }

        setData({ context, health, market, structure });
        setLoadState("ready");
      })
      .catch(() => {
        if (isMounted) {
          setLoadState("error");
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const view = useMemo(() => buildSettingsView(data), [data]);

  return (
    <AppShell active="settings">
      {loadState === "error" ? (
        <Notice message="Workspace settings could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to load workspace identity, market settings, structure, and health." />
      ) : null}

      <section className="grid grid-cols-[minmax(0,0.62fr)_minmax(320px,0.38fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Workspace settings
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[890px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
            >
              Confirm the market, structure, access, and system health behind every workflow.
            </h1>
          </div>

          <div className="grid grid-cols-4 gap-3 max-[1080px]:grid-cols-2 max-[620px]:grid-cols-1">
            {view.metrics.map(({ danger, Icon, label, note, value }) => (
              <article
                className={`min-h-[112px] rounded-[12px] border px-4 py-3 ${
                  danger
                    ? "border-[rgb(185_108_0_/_16%)] bg-[#f4ead8]"
                    : "border-[rgb(16_20_15_/_8%)] bg-[#fffdf7]"
                }`}
                key={label}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="m-0 text-sm font-semibold text-[var(--muted)]">
                    {label}
                  </p>
                  <MetricSymbol danger={danger} Icon={Icon} />
                </div>
                <strong className="mt-2 block text-[1.85rem] leading-none">
                  {value}
                </strong>
                <p
                  className={`mt-2 mb-0 text-sm font-semibold ${
                    danger ? "text-[var(--amber)]" : "text-[#15934a]"
                  }`}
                >
                  {note}
                </p>
              </article>
            ))}
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[var(--green-dark)] p-5 text-white shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.18rem] font-[520]`}>
                Current access
              </h2>
              <p className="mt-1 mb-0 text-sm text-[rgb(255_246_223_/_70%)]">
                Signed-in user, role, scopes, and session timing.
              </p>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">
              {view.accessStatus}
            </span>
          </div>
          <div className="grid gap-3">
            {view.accessRows.map((row) => (
              <div
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-white/10 bg-white/[0.06] p-3 text-sm"
                key={row.label}
              >
                <div>
                  <strong className="block">{row.label}</strong>
                  <span className="text-[rgb(255_246_223_/_70%)]">
                    {row.detail}
                  </span>
                </div>
                <strong>{row.value}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="grid grid-cols-[minmax(300px,0.36fr)_minmax(0,0.64fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Market profile
            </h2>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.marketLabel}
            </span>
          </div>
          <div className="grid gap-3">
            {view.marketRows.map((row) => (
              <InfoRow key={row.label} row={row} />
            ))}
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Operating structure
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Branches and warehouses available to this workspace.
              </p>
            </div>
            <span className="rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 py-2 text-sm font-bold text-[var(--muted)]">
              {view.structureMeta}
            </span>
          </div>

          <div className="grid gap-3">
            {view.structureRows.length > 0 ? (
              view.structureRows.map((row) => (
                <div
                  className="grid grid-cols-[minmax(150px,0.6fr)_minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[760px]:grid-cols-1"
                  key={`${row.kind}-${row.code}`}
                >
                  <div>
                    <strong className="block">{row.code}</strong>
                    <span className="text-[var(--muted)]">{row.kind}</span>
                  </div>
                  <strong className="font-semibold">{row.name}</strong>
                  <StatusPill state={row.state} />
                </div>
              ))
            ) : (
              <EmptyState message="Branches and warehouses will appear after structure setup." />
            )}
          </div>
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.52fr)_minmax(0,0.48fr)] gap-4 max-[1120px]:grid-cols-1">
        <HealthPanel title="System health" rows={view.healthRows} />
        <HealthPanel title="Queued work" rows={view.queueRows} />
      </section>
    </AppShell>
  );
}

function buildSettingsView(data: SettingsData | null) {
  const failedWork =
    (data?.health.jobs.failedJobCount ?? 0) +
    (data?.health.communication.failedEmailDispatchCount ?? 0);
  const queuedWork =
    (data?.health.jobs.queuedJobCount ?? 0) +
    (data?.health.queuedWork.queuedExportCount ?? 0) +
    (data?.health.queuedWork.queuedDocumentRenderCount ?? 0) +
    (data?.health.queuedWork.queuedReportSnapshotCount ?? 0);
  const activeBranches = data?.structure.branches.filter((branch) => branch.isActive).length ?? 0;
  const activeWarehouses =
    data?.structure.warehouses.filter((warehouse) => warehouse.isActive).length ?? 0;
  const roles = data?.context.membership.roles ?? [];

  return {
    accessRows: [
      {
        detail: data?.context.user.displayName ?? data?.context.user.email ?? "Signed out",
        label: "User",
        value: data?.context.user.email ?? "-",
      },
      {
        detail: `${roles.length} assigned roles`,
        label: "Role",
        value: roles[0]?.name ?? "-",
      },
      {
        detail: "Branches and warehouses visible to this membership",
        label: "Scopes",
        value: `${data?.context.membership.branchScopes.length ?? 0}/${data?.context.membership.warehouseScopes.length ?? 0}`,
      },
      {
        detail: data?.context.session.expiresAt
          ? `Expires ${formatDateTime(data.context.session.expiresAt)}`
          : "No active session",
        label: "Session",
        value: data?.context.membership.status ?? "-",
      },
    ],
    accessStatus: data?.context.membership.status ?? "Unknown",
    healthRows: [
      {
        danger: failedWork > 0,
        detail: "Background jobs that did not complete",
        label: "Failed jobs",
        value: String(data?.health.jobs.failedJobCount ?? 0),
      },
      {
        danger: (data?.health.communication.failedEmailDispatchCount ?? 0) > 0,
        detail: "Email dispatches that need attention",
        label: "Failed email",
        value: String(data?.health.communication.failedEmailDispatchCount ?? 0),
      },
      {
        danger: false,
        detail: "Active users in this tenant",
        label: "Active members",
        value: String(data?.health.users.activeMembershipCount ?? 0),
      },
      {
        danger: (data?.health.users.disabledMembershipCount ?? 0) > 0,
        detail: "Disabled memberships kept for audit history",
        label: "Disabled members",
        value: String(data?.health.users.disabledMembershipCount ?? 0),
      },
    ],
    marketLabel:
      data?.market.market?.name ??
      data?.market.marketProfile?.name ??
      data?.market.countryCode ??
      "Market",
    marketRows: [
      {
        label: "Country",
        value: data?.market.countryCode ?? "-",
      },
      {
        label: "Base currency",
        value: data?.market.baseCurrency ?? "-",
      },
      {
        label: "Locale",
        value: data?.market.locale ?? "-",
      },
      {
        label: "Timezone",
        value: data?.market.timezone ?? "-",
      },
      {
        label: "Tax label",
        value: data?.market.taxLabel ?? "-",
      },
      {
        label: "Payment providers",
        value: data?.market.enabledPaymentProviders?.join(", ") || "Not configured",
      },
    ],
    metrics: [
      {
        Icon: Building2,
        danger: !data?.health.tenant.status,
        label: "Tenant status",
        note: data?.health.tenant.slug ?? "No workspace loaded",
        value: data?.health.tenant.status ?? "-",
      },
      {
        Icon: Globe2,
        danger: false,
        label: "Market",
        note: data?.market.locale ?? "No locale",
        value: data?.market.baseCurrency ?? "-",
      },
      {
        Icon: Warehouse,
        danger: activeWarehouses === 0,
        label: "Locations",
        note: `${activeBranches} active branches`,
        value: String(activeWarehouses),
      },
      {
        Icon: ShieldCheck,
        danger: failedWork > 0,
        label: "System risk",
        note: `${queuedWork} queued work items`,
        value: failedWork > 0 ? "Review" : "Clear",
      },
    ] satisfies Array<{
      danger: boolean;
      Icon: LucideIcon;
      label: string;
      note: string;
      value: string;
    }>,
    queueRows: [
      {
        danger: (data?.health.jobs.queuedJobCount ?? 0) > 0,
        detail: "Background jobs waiting to run",
        label: "Queued jobs",
        value: String(data?.health.jobs.queuedJobCount ?? 0),
      },
      {
        danger: (data?.health.queuedWork.queuedExportCount ?? 0) > 0,
        detail: "Tenant export jobs waiting",
        label: "Queued exports",
        value: String(data?.health.queuedWork.queuedExportCount ?? 0),
      },
      {
        danger: (data?.health.queuedWork.queuedDocumentRenderCount ?? 0) > 0,
        detail: "Document renders waiting",
        label: "Queued documents",
        value: String(data?.health.queuedWork.queuedDocumentRenderCount ?? 0),
      },
      {
        danger: (data?.health.queuedWork.queuedReportSnapshotCount ?? 0) > 0,
        detail: "Report snapshots waiting",
        label: "Queued reports",
        value: String(data?.health.queuedWork.queuedReportSnapshotCount ?? 0),
      },
    ],
    structureMeta: `${activeBranches} branches / ${activeWarehouses} warehouses`,
    structureRows: [
      ...(data?.structure.branches ?? []).map((branch) => ({
        code: branch.code,
        kind: "Branch",
        name: branch.name,
        state: branch.isActive ? "Active" : "Inactive",
      })),
      ...(data?.structure.warehouses ?? []).map((warehouse) => ({
        code: warehouse.code,
        kind: "Warehouse",
        name: warehouse.name,
        state: warehouse.isActive ? "Active" : "Inactive",
      })),
    ],
  };
}

function InfoRow({ row }: { row: { label: string; value: string } }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4 text-sm">
      <span className="font-semibold text-[var(--muted)]">{row.label}</span>
      <strong className="text-right">{row.value}</strong>
    </div>
  );
}

function HealthPanel({
  rows,
  title,
}: {
  rows: Array<{
    danger: boolean;
    detail: string;
    label: string;
    value: string;
  }>;
  title: string;
}) {
  return (
    <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <h2 className={`${displayFont} m-0 mb-4 text-[1.14rem] font-[520]`}>
        {title}
      </h2>
      <div className="grid gap-2">
        {rows.map((row) => (
          <div
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4 text-sm"
            key={row.label}
          >
            <div>
              <strong className="block">{row.label}</strong>
              <span className="text-[var(--muted)]">{row.detail}</span>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                row.danger
                  ? "bg-[rgb(185_108_0_/_10%)] text-[var(--amber)]"
                  : "bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]"
              }`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

function Notice({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-[12px] border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_9%)] px-4 py-3 text-sm font-semibold text-[var(--amber)]">
      <AlertTriangle size={16} aria-hidden="true" />
      {message}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="grid min-h-[126px] place-items-center rounded-[12px] border border-dashed border-[rgb(16_20_15_/_14%)] bg-[#fffdf7] px-5 text-center text-sm font-semibold text-[var(--muted)]">
      {message}
    </div>
  );
}

function StatusPill({ state }: { state: string }) {
  const calm = state.toLowerCase() === "active";

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-bold ${
        calm
          ? "bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]"
          : "bg-[rgb(185_108_0_/_10%)] text-[var(--amber)]"
      }`}
    >
      {state}
    </span>
  );
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
  }).format(new Date(value));
}
