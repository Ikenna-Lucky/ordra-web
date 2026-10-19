import { workspaceMetadata } from "@/lib/workspace-metadata";

export const metadata = workspaceMetadata("Inventory");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
