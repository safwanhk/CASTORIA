import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL;
  const routes = [
    "",
    "/building",
    "/characters",
    "/couples",
    "/clash",
    "/community",
    "/news",
    "/rules",
    "/enter",
    "/building/confessional",
    "/building/observatory",
    "/building/rooftop",
  ];

  return routes.map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" || path === "/building" ? "daily" : "weekly",
    priority: path === "" || path === "/building" ? 1 : 0.7,
  }));
}
