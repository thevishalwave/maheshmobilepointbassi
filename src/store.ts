export type Item = {
  id: string;
  kind: string;
  version: number;
  [key: string]: any;
};
export const categories = [
  "Smartphones",
  "Laptops",
  "LED TVs",
  "Refrigerators",
  "Air Conditioners",
  "Smartwatches",
  "Headphones",
  "Earphones",
  "Air Coolers",
  "Home Appliances",
  "Speakers",
  "Chargers",
  "Cables",
  "Mobile Covers",
  "Other Electronics",
  "Mobile Accessories",
];
export const brands = [
  "Samsung",
  "Vivo",
  "OPPO",
  "Apple",
  "Tecno",
  "Realme",
  "OnePlus",
  "Redmi",
  "Motorola",
  "iQOO",
  "Nothing",
  "Other brands",
];
export const priceFields =
  "mrp sellingPrice discountPercent promotionalPrice offerStart offerEnd disableOffers stock availability";
export const fields: Record<string, string> = {
  Products: `name brand category subcategory model sku image gallery alt summary description ${priceFields} variants specifications colors ram storage display processor camera battery capacity energyRating tonnage resolution graphics operatingSystem warranty featured bestSeller newArrival tags seoTitle seoDescription order hidden`,
  Categories: "name parent image alt order hidden",
  Brands: "name image alt order hidden",
  Banners:
    "name eyebrow summary image alt button destination product start end order hidden",
  Offers:
    "name summary discountInfo image alt button destination start end order hidden",
  Homepage: "name section summary image alt button destination order hidden",
  Business:
    "name location address phone secondPhone whatsapp email opening closing maps instagram facebook youtube social description about journey storeInfo",
  Settings: "name seoDescription logo favicon accent footer privacy terms",
  Team: "name designation image alt biography experience order hidden",
  Gallery: "name group image alt videoUrl order hidden",
  Testimonials: "name rating feedback image alt hidden",
  FAQs: "name answer order hidden",
  Enquiries: "status notes followUp",
  Media: "name group alt",
};
export const sections = [
  "Categories",
  "Featured",
  "Brands",
  "Best sellers",
  "Latest arrivals",
  "Offers",
  "About",
  "Team",
  "Gallery",
  "Testimonials",
  "FAQs",
  "Custom",
];
export const flags =
  "featured bestSeller newArrival hidden disableOffers".split(" ");
export const numbers =
  "mrp sellingPrice discountPercent promotionalPrice stock order rating".split(
    " ",
  );
export const dates = "start end offerStart offerEnd followUp".split(" ");
export const label = (s: string) =>
  s === "mrp"
    ? "MRP"
    : s === "sku"
      ? "SKU"
      : s[0].toUpperCase() +
        s.slice(1).replace(/[A-Z]/g, (x) => " " + x.toLowerCase());
export function active(x: Item, now = Date.now(), offer = false) {
  let a = offer ? x.offerStart : x.start,
    b = offer ? x.offerEnd : x.end;
  return (
    !x.hidden &&
    (!a || +new Date(a + "+05:30") <= now) &&
    (!b || +new Date(b + "+05:30") >= now)
  );
}
export function price(p: Item, now = Date.now()) {
  let base = Number(p.sellingPrice || p.mrp) || 0;
  if (p.disableOffers || !active(p, now, true)) return base;
  return (
    Number(p.promotionalPrice) ||
    (Number(p.discountPercent)
      ? Math.round((p.mrp || base) * (100 - p.discountPercent)) / 100
      : base)
  );
}
export function availability(p: Item) {
  return String(p.stock) === "0"
    ? "Out of stock"
    : p.availability ||
        (Number(p.stock) > 0 ? "In stock" : "Check availability");
}
export const money = (n: number) =>
  n ? "₹" + n.toLocaleString("en-IN") : "Enquire for price";
export const pathFor = (p: Item) => "/product/" + p.id;
export function variantList(p: Item) {
  return String(p.variants || "")
    .split("\n")
    .filter(Boolean)
    .map((l) => l.split("|").map((s) => s.trim()));
}
export const img = (i: number) => `/4-${i}.webp`;
export const model = (i: number) => `/2-${i}.webp`;
export function seed() {
  const list: any[] = [];
  function add(kind: string, id: string, data: any) {
    list.push({ kind, id, data: { order: list.length, ...data } });
  }
  const name = "Mahesh Mobile Point";
  add("Business", "business", {
    name,
    location: "Bassi, Jaipur",
    address:
      "Kalwaniyo Ka Mohalla, Atma Ram College Road, Bassi, Jaipur, Rajasthan, India.",
    phone: "7877777272",
    secondPhone: "7877771717",
    email: "themahesmobilepointbassi@gmail.com",
    opening: "9:00 AM",
    closing: "7:00 PM–8:00 PM (approx.)",
    description:
      "Explore smartphones, accessories and home electronics at our store in Bassi, Jaipur.",
  });
  add("Settings", "settings", {
    name: name + " | Smartphones & Electronics in Bassi, Jaipur",
    accent: "#1255df",
    seoDescription:
      "Discover mobile phones, laptops and home appliances at Mahesh Mobile Point, Bassi, Jaipur. Contact the store for prices and availability.",
  });
  categories.forEach((name, i) =>
    add("Categories", "c" + i, { name, image: img(i) }),
  );
  brands.forEach((name, i) => add("Brands", "b" + i, { name }));
  [
    "Samsung Galaxy S25 Ultra",
    "Apple iPhone 16",
    "OnePlus 13",
    "Vivo X200",
  ].forEach((name, i) =>
    add("Products", name.toLowerCase().replaceAll(" ", "-"), {
      name,
      model: name.split(" ").slice(1).join(" "),
      category: "c0",
      brand: "b" + [0, 3, 6, 1][i],
      image: model(i),
      featured: true,
      alt: name + " illustration",
    }),
  );
  add("Banners", "hero", {
    eyebrow: "Samsung",
    name: "Galaxy S25 Ultra",
    summary: "Galaxy AI. A new era of mobile.",
    image: "/hero.webp",
    button: "Explore Now",
    product: "samsung-galaxy-s25-ultra",
  });
  [1, 2, 3].forEach((i) => {
    const p = list.filter((x) => x.kind === "Products")[i];
    add("Banners", "banner" + i, {
      name: p.data.name,
      eyebrow: "Smartphones",
      summary: "Discover the details. Enquire for availability.",
      image: `/hero${i}.webp`,
      product: p.id,
      button: "Explore Now",
    });
  });
  [
    "Shop by Category",
    "Featured Smartphones",
    "Shop by Brand",
    "Best Sellers",
    "Latest Arrivals",
    "Special Offers",
    "About Us",
    "Meet Our Team",
    "Our Store",
    "Customer Experiences",
    "Frequently Asked Questions",
  ].forEach((name, i) =>
    add("Homepage", "section" + i, { name, section: sections[i] }),
  );
  ["Shankar Lal Sharma", "Mahesh Sharma"].forEach((name, i) =>
    add("Team", "owner" + i, { name, designation: "Owner" }),
  );
  list
    .filter((x) => x.data.image)
    .forEach((x) =>
      add("Media", "asset-" + x.id, {
        name: x.data.name,
        group: x.kind,
        image: x.data.image,
        type: "image/webp",
      }),
    );
  return list;
}

export const specs: Record<string, string[]> = {
  c0: ["ram", "storage", "display", "processor", "camera", "battery"],
  c1: [
    "ram",
    "storage",
    "display",
    "processor",
    "graphics",
    "operatingSystem",
    "battery",
  ],
  c2: ["display", "resolution", "operatingSystem", "energyRating"],
  c3: ["capacity", "energyRating"],
  c4: ["tonnage", "energyRating"],
  c5: ["display", "battery"],
  c6: ["battery"],
  c7: ["battery"],
  c8: ["capacity"],
  c9: ["capacity", "energyRating"],
  c10: ["battery"],
};
