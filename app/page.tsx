import { LandingPage } from "@/components/landing/landing-page";

export const metadata: import("next").Metadata = {
  title: "Ordra | Global ERP for Stock, Sales & Finance",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Ordra",
    url: "/",
    title: "Ordra | Global ERP for Stock, Sales & Finance",
    description:
      "Ordra connects inventory, purchasing, sales, approvals, and finance in one accountable ERP workspace for teams operating across markets.",
  },
};

export default function Home() {
  return <LandingPage />;
}
