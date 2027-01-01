import type { Metadata } from "next";
import NotFound from "@/app/not-found";
import { SiteDocument } from "@/components/shell/SiteDocument";

export const metadata: Metadata = { title: "Floor not found · CASTORIA" };

/** Addresses that match no page. They have no layout, so this brings its own. */
export default function GlobalNotFound() {
  return (
    <SiteDocument>
      <NotFound />
    </SiteDocument>
  );
}
