import { workspaceMetadata } from "@/lib/workspace-metadata";

export const metadata = workspaceMetadata("Sales order details");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
