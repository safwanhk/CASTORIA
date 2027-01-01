import type { Metadata, Viewport } from "next";
import { SiteDocument } from "@/components/shell/SiteDocument";
import { SITE_DESCRIPTION as siteDescription, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "CASTORIA · 3D Floors & Environments",
    template: "%s · CASTORIA",
  },
  description: siteDescription,
  applicationName: "CASTORIA",
  keywords: [
    "CASTORIA",
    "3D Floors",
    "Environments",
    "architecture",
    "meme coin",
    "reality show",
    "interactive building",
  ],
  icons: {
    icon: "/castoria-logo.png",
    apple: "/castoria-logo.png",
  },
  openGraph: {
    title: "CASTORIA · 3D Floors & Environments",
    description: siteDescription,
    type: "website",
    siteName: "CASTORIA",
    images: [
      {
        url: "/castoria-logo.png",
        width: 512,
        height: 512,
        alt: "CASTORIA blue cube mark",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "CASTORIA · 3D Floors & Environments",
    description: siteDescription,
    images: ["/castoria-logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    // Each page points at itself
    canonical: "./",
  },
};

export const viewport: Viewport = {
  themeColor: "#050508",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteDocument>{children}</SiteDocument>;
}
