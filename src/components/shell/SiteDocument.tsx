import "@/app/globals.css";
import "@/app/pages.css";
import { AppShell } from "@/components/shell/AppShell";
import { WorldProvider } from "@/context/WorldContext";
import { getPublishedWorld } from "@/lib/contentStore";
import { orbitron } from "@/lib/fonts";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "CASTORIA",
  alternateName: "CASTORIA · 3D Floors & Environments",
  description: SITE_DESCRIPTION,
  url: SITE_URL,
};

/** The whole HTML document around every public page, the 404 page included. */
export async function SiteDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${orbitron.variable} h-full antialiased`}>
      <body className="min-h-full bg-bg font-sans text-text">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <WorldProvider published={await getPublishedWorld()}>
          <AppShell>{children}</AppShell>
        </WorldProvider>
      </body>
    </html>
  );
}
