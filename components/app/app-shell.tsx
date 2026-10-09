import Link from "next/link";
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

type AppShellProps = {
  active: "dashboard" | "inventory";
  children: React.ReactNode;
};

const navItems: Array<{
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
}> = [
  { key: "dashboard", label: "Home", href: "/dashboard", icon: Home },
  { key: "orders", label: "Orders", href: "#", icon: ShoppingCart },
  { key: "inventory", label: "Inventory", href: "/inventory", icon: Package },
  { key: "purchases", label: "Purchases", href: "#", icon: FileSpreadsheet },
  { key: "sales", label: "Sales", href: "#", icon: ChartNoAxesColumn },
  { key: "finance", label: "Finance", href: "#", icon: CreditCard },
  { key: "products", label: "Products", href: "#", icon: Tags },
  { key: "customers", label: "Customers", href: "#", icon: UsersRound },
  { key: "suppliers", label: "Suppliers", href: "#", icon: Truck },
  { key: "reports", label: "Reports", href: "#", icon: ChartColumn },
];

export function AppShell({ active, children }: AppShellProps) {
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
              className="grid min-h-[52px] grid-cols-[42px_1fr] items-center rounded-[9px] px-3 text-[0.98rem] font-medium text-[rgb(255_246_223_/_82%)] no-underline hover:bg-[rgb(255_246_223_/_8%)] hover:text-[var(--ivory)]"
              href="#"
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
                Northline Supply Co.
                <ChevronDown size={15} aria-hidden="true" />
              </button>
            </div>
            <div className="flex min-w-0 flex-wrap items-center justify-end gap-4 text-sm font-semibold text-[var(--ink)]">
              <span className="inline-flex min-h-10 items-center gap-2">
                <Globe2 size={16} aria-hidden="true" />
                United States - USD
                <ChevronDown size={14} aria-hidden="true" />
              </span>
              <span className="h-7 w-px bg-[rgb(16_20_15_/_9%)]" />
              <span className="inline-flex min-h-10 items-center gap-2">
                <Warehouse size={16} aria-hidden="true" />
                3 locations
                <ChevronDown size={14} aria-hidden="true" />
              </span>
              <span className="h-7 w-px bg-[rgb(16_20_15_/_9%)]" />
              <button className="inline-flex min-h-11 items-center gap-3 rounded-full border-0 bg-transparent p-0 text-sm font-semibold text-[var(--ink)]">
                <UserRound size={17} aria-hidden="true" />
                Owner
                <ChevronDown size={14} aria-hidden="true" />
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-[var(--green-dark)] text-xs text-white">
                  A
                </span>
              </button>
            </div>
          </header>

          <div className="grid gap-4 px-7 py-6 max-[760px]:px-4">{children}</div>
        </section>
      </div>
    </main>
  );
}
