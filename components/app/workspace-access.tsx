"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { ApiError, ordraApi, type CurrentUserContext } from "@/lib/api";
import { readSession, clearSession } from "@/lib/session";

const permissions: Record<string, string | null> = {
  dashboard: null,
  sales: "sales.orders.read",
  orders: "sales.orders.read",
  customers: "master_data.read",
  returns: "sales.orders.read",
  inventory: "inventory.read",
  products: "master_data.read",
  purchases: "purchasing.orders.read",
  suppliers: "master_data.read",
  finance: "finance.ledger.read",
  reports: "reports.read",
  settings: null,
};

export function WorkspaceAccess({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const section = pathname.split("/")[1];
  const protectedRoute = Object.hasOwn(permissions, section);
  const [verified, setVerified] = useState<{
    path: string;
    context: CurrentUserContext;
  } | null>(null);
  const [failedPath, setFailedPath] = useState<string | null>(null);
  useEffect(() => {
    if (!protectedRoute) return;
    let active = true;
    const signIn = () => {
      clearSession();
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    };
    const verify = async () => {
      const session = readSession();
      if (!session) {
        signIn();
        return;
      }
      try {
        const context = await ordraApi.me(session.accessToken);
        if (active) setVerified({ path: pathname, context });
      } catch (error) {
        if (!active) return;
        setVerified(null);
        if (error instanceof ApiError && error.status === 401) signIn();
        else setFailedPath(pathname);
      }
    };
    const expired = () => {
      if (active) {
        setVerified(null);
        signIn();
      }
    };
    const storage = (event: StorageEvent) => {
      if (event.key === "ordra.session") {
        setVerified(null);
        void verify();
      }
    };
    window.addEventListener("ordra:session-expired", expired);
    window.addEventListener("storage", storage);
    void verify();
    const interval = window.setInterval(() => {
      void verify();
    }, 60000);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("ordra:session-expired", expired);
      window.removeEventListener("storage", storage);
    };
  }, [pathname, protectedRoute, router]);
  if (!protectedRoute) return children;
  if (verified?.path !== pathname)
    return (
      <main
        className="grid min-h-screen place-items-center bg-[#faf7ee] p-8 text-center"
        role="status"
      >
        <div>
          <p>
            {failedPath === pathname
              ? "We couldn’t verify your access. Please try again."
              : "Checking your workspace…"}
          </p>
          {failedPath === pathname && (
            <button onClick={() => window.location.reload()}>Try again</button>
          )}
        </div>
      </main>
    );
  const required =
    pathname === "/orders/new"
      ? "sales.orders.manage"
      : pathname === "/purchases/new"
        ? "purchasing.orders.manage"
        : permissions[section];
  if (required && !verified.context.permissions.includes(required))
    return (
      <main className="grid min-h-screen place-items-center bg-[#faf7ee] p-8 text-center">
        <div>
          <h1 className="text-3xl">You don’t have access to this page.</h1>
          <p className="my-4">
            Ask your workspace administrator if you need access.
          </p>
          <Link href="/dashboard">Return to Home</Link>
        </div>
      </main>
    );
  return children;
}
