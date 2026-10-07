import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ordra",
  description: "Nigeria-first ERP control desk for growing businesses."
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
