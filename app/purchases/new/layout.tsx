import { workspaceMetadata } from "@/lib/workspace-metadata";

export const metadata = workspaceMetadata("New purchase order");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
