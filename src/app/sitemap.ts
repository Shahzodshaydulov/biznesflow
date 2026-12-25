import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/register", "/login"].map((p) => ({ url: `https://biznesflow.netlify.app${p}` }));
}
