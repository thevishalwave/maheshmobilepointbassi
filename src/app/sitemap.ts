import { load } from "@/data";
import { base } from "./site";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const url = await base();
  return [
    { url },
    ...(await load())
      .filter((r) => r.kind === "Products")
      .map((r) => ({ url: url + "/product/" + r.id, lastModified: r.updated })),
  ];
}
