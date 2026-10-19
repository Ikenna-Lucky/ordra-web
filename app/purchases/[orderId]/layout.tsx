import { workspaceMetadata } from "@/lib/workspace-metadata";

export const metadata = workspaceMetadata("Purchase order details");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
