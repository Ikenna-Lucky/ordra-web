"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ChartColumn,
  ChartNoAxesColumn,
  Building2,
  ChevronDown,
  CreditCard,
  FileSpreadsheet,
  Globe2,
  Home,
  Package,
  RotateCcw,
  Tags,
  Settings,
  ShoppingCart,
  Truck,
  UserRound,
  UsersRound,
  Warehouse,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";
import { ApiError, CurrentUserContext, ordraApi } from "@/lib/api";
import { clearSession, readSession } from "@/lib/session";

type AppShellProps = {
  active:
    | "dashboard"
    | "customers"
    | "finance"
    | "inventory"
    | "orders"
    | "products"
    | "purchases"
    | "reports"
    | "returns"
    | "sales"
    | "settings"
    | "suppliers";
  children: React.ReactNode;
};

const navItems: Array<{
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
}> = [
  { key: "dashboard", label: "Home", href: "/dashboard", icon: Home },
  { key: "orders", label: "Orders", href: "/orders", icon: ShoppingCart },
  { key: "inventory", label: "Inventory", href: "/inventory", icon: Package },
  { key: "purchases", label: "Purchases", href: "/purchases", icon: FileSpreadsheet },
  { key: "sales", label: "Sales", href: "/sales", icon: ChartNoAxesColumn },
  { key: "returns", label: "Returns", href: "/returns", icon: RotateCcw },
  { key: "finance", label: "Finance", href: "/finance", icon: CreditCard },
  { key: "products", label: "Products", href: "/products", icon: Tags },
  { key: "customers", label: "Customers", href: "/customers", icon: UsersRound },
  { key: "suppliers", label: "Suppliers", href: "/suppliers", icon: Truck },
  { key: "reports", label: "Reports", href: "/reports", icon: ChartColumn },
];

export function AppShell({ active, children }: AppShellProps) {
  const [workspace, setWorkspace] = useState<CurrentUserContext | null>(null);
  const [authState, setAuthState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");

  useEffect(() => {
    let isMounted = true;
    const session = readSession();

    if (!session) {
      Promise.resolve().then(() => {
        if (isMounted) {
          setAuthState("signed-out");
        }
      });
      return;
    }

    ordraApi
      .me(session.accessToken)
      .then((context) => {
        if (!isMounted) {
          return;
        }

        setWorkspace(context);
        setAuthState("ready");
      })
      .catch((error) => {
        if (!isMounted) {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          clearSession();
          setAuthState("signed-out");
          return;
        }

        setAuthState("error");
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const shellDisplay = useMemo(() => workspaceDisplay(workspace), [workspace]);

  return (
    <main className="min-h-screen bg-[#fbf7ed] text-[var(--ink)]">
      <div className="grid min-h-screen grid-cols-[250px_minmax(0,1fr)] max-[980px]:grid-cols-1">
        <aside className="sticky top-0 flex h-screen flex-col bg-[linear-gradient(180deg,#071d15_0%,#0d2a20_58%,#071712_100%)] px-7 py-7 text-[var(--ivory)] max-[980px]:hidden">
          <Link href="/" aria-label="Ordra home" className="mb-9 inline-flex">
            <OrdraLogo tone="ivory" priority className="h-13 w-auto" />
          </Link>

          <nav className="grid gap-2" aria-label="Workspace navigation">
            {navItems.map(({ key, label, href, icon: Icon }) => {
              const isActive = key === active;

              return (
                <Link
                  className={`grid min-h-[52px] grid-cols-[42px_1fr] items-center rounded-[9px] px-3 text-[0.98rem] font-medium no-underline transition ${
                    isActive
                      ? "bg-[rgb(255_246_223_/_15%)] text-[var(--ivory)] shadow-[inset_0_1px_0_rgb(255_255_255_/_10%)]"
                      : "text-[rgb(255_246_223_/_82%)] hover:bg-[rgb(255_246_223_/_8%)] hover:text-[var(--ivory)]"
                  }`}
                  href={href}
                  key={key}
                >
                  <Icon size={24} strokeWidth={2.1} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto border-t border-[rgb(255_246_223_/_14%)] pt-6">
            <Link
              className={`grid min-h-[52px] grid-cols-[42px_1fr] items-center rounded-[9px] px-3 text-[0.98rem] font-medium no-underline transition ${
                active === "settings"
                  ? "bg-[rgb(255_246_223_/_15%)] text-[var(--ivory)] shadow-[inset_0_1px_0_rgb(255_255_255_/_10%)]"
                  : "text-[rgb(255_246_223_/_82%)] hover:bg-[rgb(255_246_223_/_8%)] hover:text-[var(--ivory)]"
              }`}
              href="/settings"
            >
              <Settings size={24} strokeWidth={2.1} aria-hidden="true" />
              Settings
            </Link>
          </div>
        </aside>

        <section className="min-w-0 bg-[#fbf7ed]">
          <header className="sticky top-0 z-30 grid min-h-[82px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-[rgb(16_20_15_/_8%)] bg-[rgb(251_247_237_/_94%)] px-7 backdrop-blur-xl max-[760px]:grid-cols-1 max-[760px]:items-start max-[760px]:py-4">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <button className="inline-flex min-h-11 items-center gap-3 rounded-[10px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] px-4 text-sm font-semibold text-[var(--ink)] shadow-[0_8px_24px_rgb(37_32_20_/_4%)]">
                <Building2 size={17} aria-hidden="true" />
                {shellDisplay.tenantName}
                <ChevronDown size={15} aria-hidden="true" />
              </button>
            </div>
            <div className="flex min-w-0 flex-wrap items-center justify-end gap-4 text-sm font-semibold text-[var(--ink)]">
              <span className="inline-flex min-h-10 items-center gap-2">
                <Globe2 size={16} aria-hidden="true" />
                {shellDisplay.marketLabel}
                <ChevronDown size={14} aria-hidden="true" />
              </span>
              <span className="h-7 w-px bg-[rgb(16_20_15_/_9%)]" />
              <span className="inline-flex min-h-10 items-center gap-2">
                <Warehouse size={16} aria-hidden="true" />
                {shellDisplay.locationLabel}
                <ChevronDown size={14} aria-hidden="true" />
              </span>
              <span className="h-7 w-px bg-[rgb(16_20_15_/_9%)]" />
              <button className="inline-flex min-h-11 items-center gap-3 rounded-full border-0 bg-transparent p-0 text-sm font-semibold text-[var(--ink)]">
                <UserRound size={17} aria-hidden="true" />
                {shellDisplay.roleLabel}
                <ChevronDown size={14} aria-hidden="true" />
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-[var(--green-dark)] text-xs text-white">
                  {shellDisplay.avatarInitial}
                </span>
              </button>
            </div>
          </header>

          {authState === "signed-out" ? (
            <div className="border-b border-[rgb(185_108_0_/_16%)] bg-[rgb(185_108_0_/_8%)] px-7 py-3 text-sm font-semibold text-[var(--amber)] max-[760px]:px-4">
              Sign in to load live workspace data from the backend.
            </div>
          ) : null}

          {authState === "error" ? (
            <div className="border-b border-[rgb(185_108_0_/_16%)] bg-[rgb(185_108_0_/_8%)] px-7 py-3 text-sm font-semibold text-[var(--amber)] max-[760px]:px-4">
              Workspace data could not be loaded. The screen is showing cached
              layout labels only.
            </div>
          ) : null}

          <div className="grid gap-4 px-7 py-6 max-[760px]:px-4">{children}</div>
        </section>
      </div>
    </main>
  );
}

function workspaceDisplay(context: CurrentUserContext | null) {
  const tenantName = context?.tenant.name ?? "Workspace";
  const market =
    context?.tenant.marketSettings?.market?.name ??
    context?.tenant.marketSettings?.marketProfile?.name ??
    context?.tenant.countryCode ??
    "Market";
  const currency =
    context?.tenant.marketSettings?.baseCurrency ??
    context?.tenant.baseCurrency ??
    "Currency";
  const scopedLocations = context?.membership.warehouseScopes.length ?? 0;
  const roles = context?.membership.roles ?? [];
  const roleLabel =
    roles.find((role) => role.name.toLowerCase().includes("owner"))?.name ??
    roles[0]?.name ??
    "Role";
  const displayName =
    context?.user.displayName ?? context?.user.email ?? tenantName;

  return {
    avatarInitial: displayName.trim().charAt(0).toUpperCase() || "A",
    locationLabel:
      scopedLocations === 1
        ? "1 location"
        : scopedLocations > 1
          ? `${scopedLocations} locations`
          : "All locations",
    marketLabel: `${market} - ${currency}`,
    roleLabel,
    tenantName,
  };
}
