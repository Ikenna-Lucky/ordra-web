import Link from "next/link";
import {
  BarChart3,
  Bell,
  Building2,
  ChevronDown,
  CreditCard,
  FileText,
  Globe2,
  Home,
  Package,
  PackageCheck,
  ReceiptText,
  Search,
  Settings,
  ShoppingCart,
  Truck,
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
  { key: "purchases", label: "Purchases", href: "#", icon: ReceiptText },
  { key: "sales", label: "Sales", href: "#", icon: BarChart3 },
  { key: "finance", label: "Finance", href: "#", icon: CreditCard },
  { key: "products", label: "Products", href: "#", icon: PackageCheck },
  { key: "customers", label: "Customers", href: "#", icon: UsersRound },
  { key: "suppliers", label: "Suppliers", href: "#", icon: Truck },
  { key: "reports", label: "Reports", href: "#", icon: FileText },
];

export function AppShell({ active, children }: AppShellProps) {
  return (
    <main className="min-h-screen bg-[#f3ecde] p-3 text-[var(--ink)]">
      <div className="grid min-h-[calc(100vh-1.5rem)] grid-cols-[260px_minmax(0,1fr)] overflow-hidden rounded-[30px] border border-[rgb(16_20_15_/_12%)] bg-[#fbf7ed] shadow-[0_30px_120px_rgb(37_32_20_/_18%)] max-[980px]:grid-cols-1">
        <aside className="flex flex-col bg-[linear-gradient(180deg,#071d15_0%,#0d2a20_58%,#071712_100%)] px-5 py-6 text-[var(--ivory)] max-[980px]:hidden">
          <Link href="/" aria-label="Ordra home" className="mb-8 inline-flex">
            <OrdraLogo tone="ivory" priority className="h-14 w-auto" />
          </Link>

          <nav className="grid gap-1" aria-label="Workspace navigation">
            {navItems.map(({ key, label, href, icon: Icon }) => {
              const isActive = key === active;

              return (
                <Link
                  className={`grid min-h-12 grid-cols-[34px_1fr] items-center rounded-xl px-3 text-sm font-semibold no-underline transition ${
                    isActive
                      ? "bg-[rgb(255_246_223_/_14%)] text-[var(--ivory)] shadow-[inset_0_1px_0_rgb(255_255_255_/_10%)]"
                      : "text-[rgb(255_246_223_/_70%)] hover:bg-[rgb(255_246_223_/_8%)] hover:text-[var(--ivory)]"
                  }`}
                  href={href}
                  key={key}
                >
                  <Icon size={19} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto border-t border-[rgb(255_246_223_/_14%)] pt-5">
            <Link
              className="grid min-h-12 grid-cols-[34px_1fr] items-center rounded-xl px-3 text-sm font-semibold text-[rgb(255_246_223_/_72%)] no-underline hover:bg-[rgb(255_246_223_/_8%)] hover:text-[var(--ivory)]"
              href="#"
            >
              <Settings size={19} aria-hidden="true" />
              Settings
            </Link>
          </div>
        </aside>

        <section className="min-w-0">
          <header className="sticky top-0 z-20 grid min-h-[82px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-[rgb(16_20_15_/_9%)] bg-[rgb(251_247_237_/_88%)] px-7 backdrop-blur-xl max-[760px]:grid-cols-1 max-[760px]:items-start max-[760px]:py-4">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <button className="inline-flex min-h-11 items-center gap-3 rounded-full border border-[rgb(16_20_15_/_10%)] bg-white px-4 text-sm font-bold text-[var(--ink)] shadow-[0_10px_30px_rgb(37_32_20_/_6%)]">
                <Building2 size={17} aria-hidden="true" />
                Northline Supply Co.
                <ChevronDown size={15} aria-hidden="true" />
              </button>
              <span className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-[var(--muted)]">
                <Globe2 size={16} aria-hidden="true" />
                United States - USD
              </span>
              <span className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-[var(--muted)]">
                <Warehouse size={16} aria-hidden="true" />3 locations
              </span>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button className="inline-flex size-11 items-center justify-center rounded-full border border-[rgb(16_20_15_/_10%)] bg-white text-[var(--muted)]">
                <Search size={18} aria-hidden="true" />
              </button>
              <button className="inline-flex size-11 items-center justify-center rounded-full border border-[rgb(16_20_15_/_10%)] bg-white text-[var(--muted)]">
                <Bell size={18} aria-hidden="true" />
              </button>
              <button className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[rgb(16_20_15_/_10%)] bg-white px-3 text-sm font-bold">
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-[var(--green-dark)] text-xs text-white">
                  A
                </span>
                Owner
              </button>
            </div>
          </header>

          <div className="grid gap-4 px-7 py-6">{children}</div>
        </section>
      </div>
    </main>
  );
}
