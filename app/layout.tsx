import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ordra",
  description: "Global-ready ERP control desk for growing operators."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
