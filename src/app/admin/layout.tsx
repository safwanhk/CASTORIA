import "@/app/globals.css";
import "@/app/pages.css";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { WorldProvider } from "@/context/WorldContext";
import { getPublishedWorld } from "@/lib/contentStore";
import { orbitron } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Control room · CASTORIA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Nothing here may be prepared ahead: each visit gets its own script key (src/proxy.ts) */
export const instant = false;

/**
 * A document of its own, apart from the public site. The YouTube player the
 * site uses for music never runs on the page where admins sign in.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <AdminDocument>{children}</AdminDocument>
    </Suspense>
  );
}

async function AdminDocument({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="en" className={`${orbitron.variable} h-full antialiased`}>
      <body className="min-h-full bg-bg font-sans text-text">
        <WorldProvider published={await getPublishedWorld()}>{children}</WorldProvider>
      </body>
    </html>
  );
}
