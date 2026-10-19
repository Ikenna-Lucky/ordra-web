import type { Metadata } from "next";

export function workspaceMetadata(title: string): Metadata {
  return {
    title,
    robots: { index: false, follow: false },
  };
}
