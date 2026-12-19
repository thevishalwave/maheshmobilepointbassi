import { cache } from "react";
import { load } from "@/data";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Storefront from "./Storefront";
export const base = async () =>
  process.env.SITE_URL || "https://" + (await headers()).get("host");
const site = cache(async (slug = "") => {
  const rows = await load(),
    s = rows.find((x) => x.kind === "Settings")!,
    b = rows.find((x) => x.kind === "Business")!,
    p = rows.find((x) => x.kind === "Products" && x.id === slug);
  if (slug && !p) notFound();
  return {
    rows,
    p,
    b,
    s,
    url: (await base()) + (slug ? "/product/" + slug : "/"),
  };
});
export async function metadataFor(slug = "") {
  const { p, b, s, url } = await site(slug),
    title = p ? p.seoTitle || p.name + " | " + b.name : s.name,
    description = p?.seoDescription || p?.summary || s.seoDescription;
  return {
    title,
    description,
    alternates: { canonical: url },
    icons: s.favicon ? { icon: s.favicon } : undefined,
    openGraph: {
      title,
      description,
      url,
      images: p?.image ? [(await base()) + p.image] : [],
    },
  };
}
export async function Shop({ slug = "" }: { slug?: string }) {
  const { p, b, url, rows } = await site(slug);
  const schema = {
    "@context": "https://schema.org",
    url,
    ...(p
      ? {
          "@type": "Product",
          name: p.name,
          description: p.description || p.summary,
          image: p.image && (await base()) + p.image,
          model: p.model,
          brand: rows.find((x) => x.id === p.brand)?.name,
        }
      : {
          "@type": "ElectronicsStore",
          name: b.name,
          address: b.address,
          telephone: b.phone,
          email: b.email,
        }),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replaceAll("<", "\\u003c"),
        }}
      />
      <Storefront rows={rows} detail={slug} />
    </>
  );
}
