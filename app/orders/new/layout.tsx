import { workspaceMetadata } from "@/lib/workspace-metadata";

export const metadata = workspaceMetadata("New sales order");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
