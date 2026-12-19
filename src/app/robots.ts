import { base } from "./site";
export const dynamic = "force-dynamic";
export default async function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: (await base()) + "/sitemap.xml",
  };
}
