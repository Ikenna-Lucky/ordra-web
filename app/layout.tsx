import type { Metadata, Viewport } from "next";
import "./globals.css";
import { WorkspaceAccess } from "@/components/app/workspace-access";

const description =
  "Ordra connects inventory, purchasing, sales, approvals, and finance in one accountable ERP workspace for teams operating across markets.";
const siteUrl =
  process.env.SITE_URL ??
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  applicationName: "Ordra",
  metadataBase: new URL(siteUrl),
  title: {
    default: "Ordra | Global ERP for Stock, Sales & Finance",
    template: "%s | Ordra",
  },
  description,
  openGraph: {
    type: "website",
    siteName: "Ordra",
    title: "Ordra | Global ERP for Stock, Sales & Finance",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Ordra | Global ERP for Stock, Sales & Finance",
    description,
  },
  appleWebApp: {
    capable: true,
    title: "Ordra",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#06251b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <WorkspaceAccess>{children}</WorkspaceAccess>
      </body>
    </html>
  );
}
