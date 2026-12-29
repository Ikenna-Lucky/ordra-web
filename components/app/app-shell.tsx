"use client";

import Link from "next/link";
import styles from "./app-shell.module.css";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ChartColumn,
  Building2,
  ChevronDown,
  CreditCard,
  Globe2,
  Home,
  LogOut,
  Menu,
  X,
  Package,
  Settings,
  ShoppingCart,
  Truck,
  UserRound,
  Warehouse,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ApiError, CurrentUserContext, ordraApi, apiFetch } from "@/lib/api";
import { clearSession, readSession } from "@/lib/session";

type AppShellProps = {
  active:
    | "account"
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

const menuItemClass =
  "mt-1 min-h-11 cursor-pointer font-medium no-underline focus:bg-[rgb(0_123_95_/_9%)] focus:text-[var(--green-dark)]";

type NavItem = { label: string; href: string; permission?: string };
const navGroups: Array<{ label: string; icon: LucideIcon; items: NavItem[] }> =
  [
    {
      label: "Sales",
      icon: ShoppingCart,
      items: [
        {
          label: "Sales overview",
          href: "/sales",
          permission: "sales.orders.read",
        },
        {
          label: "Sales orders",
          href: "/orders",
          permission: "sales.orders.read",
        },
        {
          label: "Customers",
          href: "/customers",
          permission: "master_data.read",
        },
        { label: "Returns", href: "/returns", permission: "sales.orders.read" },
      ],
    },
    {
      label: "Inventory",
      icon: Package,
      items: [
        {
          label: "Stock & movements",
          href: "/inventory",
          permission: "inventory.read",
        },
        {
          label: "Products",
          href: "/products",
          permission: "master_data.read",
        },
      ],
    },
    {
      label: "Purchasing",
      icon: Truck,
      items: [
        {
          label: "Purchase orders",
          href: "/purchases",
          permission: "purchasing.orders.read",
        },
        {
          label: "Suppliers",
          href: "/suppliers",
          permission: "master_data.read",
        },
      ],
    },
    {
      label: "Finance",
      icon: CreditCard,
      items: [
        {
          label: "Overview",
          href: "/finance",
          permission: "finance.ledger.read",
        },
        {
          label: "Accounting",
          href: "/finance/accounting",
          permission: "finance.ledger.read",
        },
        {
          label: "Payments & reconciliation",
          href: "/finance/payments",
          permission: "finance.ledger.read",
        },
        {
          label: "Ledger activity",
          href: "/finance/activity",
          permission: "finance.ledger.read",
        },
      ],
    },
  ];

export function AppShell({ active, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [mobileNavigation, setMobileNavigation] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {},
  );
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

  async function signOut() {
    setSigningOut(true);
    setLogoutError("");
    try {
      await apiFetch("/auth/logout", { method: "POST" });
      clearSession();
      router.replace("/login");
      router.refresh();
    } catch {
      setLogoutError("We couldn’t confirm sign-out. Please try again.");
      setSigningOut(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#fbf7ed] text-[var(--ink)]">
      <div className="grid min-h-screen grid-cols-[250px_minmax(0,1fr)] max-[980px]:grid-cols-1">
        <aside
          id="workspace-sidebar"
          className={`sticky top-0 flex h-screen flex-col [--focus-ring:var(--acid)] bg-[linear-gradient(180deg,#071d15_0%,#0d2a20_58%,#071712_100%)] px-7 py-7 text-[var(--ivory)] max-[980px]:fixed max-[980px]:inset-y-0 max-[980px]:left-0 max-[980px]:z-50 max-[980px]:w-[280px] ${mobileNavigation ? "max-[980px]:flex" : "max-[980px]:hidden"}`}
        >
          <button
            type="button"
            onClick={() => setMobileNavigation(false)}
            className="mb-3 self-end min-h-11 min-w-11 min-[981px]:hidden"
            aria-label="Close workspace navigation"
          >
            <X size={22} />
          </button>
          <Link href="/" aria-label="Ordra home" className="mb-9 inline-flex">
            <OrdraLogo tone="ivory" priority className="h-13 w-auto" />
          </Link>

          <nav className={styles.navigation} aria-label="Workspace navigation">
            <Link
              href="/dashboard"
              aria-current={pathname === "/dashboard" ? "page" : undefined}
              className={`flex min-h-10 items-center gap-3 rounded-lg px-3 ${active === "dashboard" ? "bg-white/15" : "hover:bg-white/10"}`}
            >
              <Home size={23} />
              Home
            </Link>
            {navGroups.map(({ label, icon: Icon, items }) => {
              const visibleItems = items.filter(
                (item) =>
                  !workspace ||
                  !item.permission ||
                  workspace.permissions.includes(item.permission),
              );
              if (!visibleItems.length) return null;
              const containsCurrent = visibleItems.some(
                (item) =>
                  pathname === item.href ||
                  (item.href !== "/finance" &&
                    pathname.startsWith(item.href + "/")),
              );
              const expanded =
                containsCurrent || expandedGroups[label] === true;
              return (
                <div key={label}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`nav-${label}`}
                    onClick={() =>
                      setExpandedGroups((current) => ({
                        ...current,
                        [label]: !expanded,
                      }))
                    }
                    className={`flex w-full min-h-10 items-center gap-3 rounded-lg px-3 text-left text-[0.9rem] ${containsCurrent ? "bg-white/10" : "hover:bg-white/10"}`}
                  >
                    <Icon size={20} aria-hidden="true" />
                    <span className="flex-1">{label}</span>
                    <ChevronDown
                      size={15}
                      aria-hidden="true"
                      className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                    />
                  </button>
                  <ul
                    id={`nav-${label}`}
                    hidden={!expanded}
                    className={styles.submenu}
                  >
                    {visibleItems.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={
                            pathname === item.href ? "page" : undefined
                          }
                          className={styles.submenuLink}
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
            {(!workspace || workspace.permissions.includes("reports.read")) && (
              <Link
                href="/reports"
                aria-current={active === "reports" ? "page" : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-lg px-3 ${active === "reports" ? "bg-white/15" : "hover:bg-white/10"}`}
              >
                <ChartColumn size={23} />
                Reports
              </Link>
            )}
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
          <header className="sticky top-0 z-30 grid min-h-[82px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-[rgb(16_20_15_/_8%)] bg-[rgb(251_247_237_/_94%)] px-7 backdrop-blur-xl max-[760px]:grid-cols-1 max-[760px]:items-start max-[760px]:gap-1 max-[760px]:px-4 max-[760px]:py-2">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <button
                type="button"
                aria-label="Open workspace navigation"
                aria-expanded={mobileNavigation}
                aria-controls="workspace-sidebar"
                onClick={() => setMobileNavigation(true)}
                className="min-h-11 min-w-11 min-[981px]:hidden"
              >
                <Menu size={22} />
              </button>

              <span className="inline-flex min-h-11 min-w-0 items-center gap-2 text-sm font-semibold">
                <Building2 size={17} aria-hidden="true" className="shrink-0" />
                <span className="truncate">{shellDisplay.tenantName}</span>
              </span>
            </div>
            <div className="flex min-w-0 flex-wrap items-center justify-end gap-4 text-sm font-semibold text-[var(--ink)] max-[760px]:justify-start max-[480px]:justify-between max-[480px]:gap-2">
              <span className="inline-flex min-h-10 items-center gap-2">
                <Globe2 size={16} aria-hidden="true" />
                {shellDisplay.marketLabel}
              </span>
              <span className="h-7 w-px bg-[rgb(16_20_15_/_9%)] max-[480px]:hidden" />
              <span className="inline-flex min-h-10 items-center gap-2">
                <Warehouse size={16} aria-hidden="true" />
                {shellDisplay.locationLabel}
              </span>
              <span className="h-7 w-px bg-[rgb(16_20_15_/_9%)] max-[480px]:hidden" />
              {/* modal={false} keeps the page scrollbar, so nothing jumps */}
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger
                  className="inline-flex min-h-11 items-center gap-2 rounded-full pr-1"
                  disabled={signingOut}
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--green-dark)] text-xs text-white"
                  >
                    {shellDisplay.avatarInitial}
                  </span>
                  <span className="max-w-[180px] truncate max-[480px]:sr-only">
                    {signingOut ? "Signing out…" : shellDisplay.userName}
                  </span>
                  <ChevronDown size={14} aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 rounded-[10px] border-[var(--line)] bg-[#fffdf7] text-[var(--ink)]"
                >
                  <DropdownMenuLabel className="border-b border-[rgb(16_20_15_/_9%)] pb-2">
                    <span className="block text-xs font-medium text-[var(--muted)]">
                      Your role
                    </span>
                    {shellDisplay.roleLabel}
                  </DropdownMenuLabel>
                  <DropdownMenuItem asChild className={menuItemClass}>
                    <Link href="/account">
                      <UserRound aria-hidden="true" />
                      Your account
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className={menuItemClass}>
                    <Link href="/settings">
                      <Settings aria-hidden="true" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className={menuItemClass}
                    onSelect={() => void signOut()}
                  >
                    <LogOut aria-hidden="true" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {logoutError && (
            <p role="alert" className="px-7 py-3 text-sm">
              {logoutError}
            </p>
          )}
          {authState === "signed-out" ? (
            <div className="border-b border-[rgb(185_108_0_/_16%)] bg-[rgb(185_108_0_/_8%)] px-7 py-3 text-sm font-semibold text-[var(--amber-text)] max-[760px]:px-4">
              Sign in to see your workspace and pick up where you left off.
            </div>
          ) : null}

          {authState === "error" ? (
            <div className="border-b border-[rgb(185_108_0_/_16%)] bg-[rgb(185_108_0_/_8%)] px-7 py-3 text-sm font-semibold text-[var(--amber-text)] max-[760px]:px-4">
              We couldn’t connect to your workspace. Please refresh to try
              again.
            </div>
          ) : null}

          <div className="grid gap-4 px-7 py-6 max-[760px]:px-4">
            {children}
          </div>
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
  const userName =
    context?.user.displayName || context?.user.email || "Account";

  return {
    avatarInitial: userName.trim().charAt(0).toUpperCase(),
    locationLabel:
      scopedLocations === 1
        ? "1 location"
        : scopedLocations > 1
          ? `${scopedLocations} locations`
          : "All locations",
    marketLabel: `${market} - ${currency}`,
    roleLabel,
    tenantName,
    userName,
  };
}
