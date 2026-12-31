import { workspaceMetadata } from "@/lib/workspace-metadata";

export const metadata = workspaceMetadata("Your account");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
