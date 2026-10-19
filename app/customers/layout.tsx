import { workspaceMetadata } from "@/lib/workspace-metadata";

export const metadata = workspaceMetadata("Customers");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
