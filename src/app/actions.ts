"use server";
import { db } from "@/db";
import { audit, records, limits, users, sessions, files } from "@/db/schema";
import { eq, and, lt, sql, desc } from "drizzle-orm";
import { operator, load, digest } from "@/data";
import { cookies, headers } from "next/headers";
import { randomBytes, scrypt, timingSafeEqual, randomUUID } from "crypto";
import { promisify } from "util";
import {
  fields,
  numbers,
  flags,
  dates,
  sections,
  variantList,
  priceFields,
  Item,
} from "@/store";
import sharp from "sharp";
import { z } from "zod";
const derive = promisify(scrypt);
const random = () => randomBytes(32).toString("hex");
async function matches(password: string, hash: string) {
  const [salt, key] = hash.split(":");
  return timingSafeEqual(
    (await derive(password, salt, 64)) as Buffer,
    Buffer.from(key, "hex"),
  );
}
class Notice extends Error {}
function check(test: unknown, message: string): asserts test {
  if (!test) throw new Notice(message);
}
async function attempt<T>(fn: () => Promise<T>) {
  try {
    return { ok: true as const, value: await fn() };
  } catch (e) {
    if (!(e instanceof Notice))
      console.error(
        "Store operation failed",
        e instanceof Error ? e.name : "Unknown",
      );
    return {
      ok: false as const,
      error:
        e instanceof Notice
          ? e.message
          : "Could not complete this request. Please try again.",
    };
  }
}
async function limit(scope: string, max: number) {
  const h = await headers(),
    key =
      scope +
      digest(
        h.get("x-real-ip") ||
          h.get("x-forwarded-for")?.split(",").at(-1) ||
          "local",
      );
  await db.delete(limits).where(lt(limits.expires, new Date()));
  const [a] = await db
    .insert(limits)
    .values({ key, count: 1, expires: new Date(Date.now() + 600000) })
    .onConflictDoUpdate({
      target: limits.key,
      set: { count: sql`${limits.count}+1` },
    })
    .returning();
  check(a.count <= max, "Too many attempts. Please wait 10 minutes.");
}
export async function account(mode: string, password = "", secret = "") {
  return attempt(async () => {
    const jar = await cookies();
    const current = await operator();
    if (mode === "logout") {
      await db
        .delete(sessions)
        .where(eq(sessions.id, digest(jar.get("store_session")?.value || "")));
      jar.delete("store_session");
      return;
    }
    await limit("auth", 10);
    const [u] = await db.select().from(users).where(eq(users.name, "owner"));
    check(
      typeof password === "string" &&
        password.length <= 256 &&
        typeof secret === "string" &&
        secret.length <= 256,
      "Invalid credentials",
    );
    if (mode === "login") {
      check(
        u && (await matches(password, u.password)),
        "Invalid login. Use initial setup if not configured.",
      );
    } else {
      check(password.length >= 12, "Use at least 12 characters.");
      if (mode === "change") {
        check(
          current && u && (await matches(secret, u.password)),
          "Invalid current password.",
        );
      } else {
        const key = u
          ? process.env.ADMIN_RECOVERY_TOKEN
          : process.env.ADMIN_SETUP_TOKEN;
        check(
          mode === "setup" &&
            key &&
            key.length >= 32 &&
            timingSafeEqual(
              Buffer.from(digest(key)),
              Buffer.from(digest(secret)),
            ),
          "Invalid or unavailable setup / recovery token. Contact your hosting administrator.",
        );
      }
      const salt = random(),
        hash =
          salt +
          ":" +
          ((await derive(password, salt, 64)) as Buffer).toString("hex");
      await db.transaction(async (tx) => {
        if (u)
          await tx
            .update(users)
            .set({ password: hash })
            .where(eq(users.name, "owner"));
        else await tx.insert(users).values({ name: "owner", password: hash });
        await tx.delete(sessions);
        await tx
          .insert(audit)
          .values({ actor: "owner", action: "Password set", details: mode });
      });
    }
    const id = random();
    await db
      .insert(sessions)
      .values({
        id: digest(id),
        name: "owner",
        expires: new Date(Date.now() + 28800000),
      });
    jar.set("store_session", id, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: 28800,
      path: "/",
    });
  });
}
const enquiry = z.object({
  type: z.enum(["Contact", "Product enquiry", "Callback", "Feedback"]),
  name: z.string().trim().min(2).max(100),
  mobile: z
    .string()
    .regex(/^(?:\+91)?[6-9]\d{9}$/)
    .or(z.literal(""))
    .default(""),
  email: z.string().email().max(200).or(z.literal("")).optional(),
  subject: z.string().max(200).optional(),
  product: z.string().max(200).optional(),
  model: z.string().max(100).optional(),
  message: z.string().trim().max(3000).optional(),
  suggestions: z.string().max(1000).optional(),
  preferredTime: z.string().max(100).optional(),
  rating: z.enum(["1", "2", "3", "4", "5"]).optional(),
  website: z.literal("").optional(),
});
export async function send(data: unknown) {
  return attempt(async () => {
    await limit("contact", 12);
    const r = enquiry.safeParse(data);
    check(
      r.success,
      "Please check your details and enter a valid Indian mobile number.",
    );
    const d = r.data;
    check(
      d.type === "Feedback"
        ? d.rating && d.message
        : d.mobile && (d.type !== "Contact" || d.message),
      "Please complete all required fields.",
    );
    await db
      .insert(records)
      .values({
        kind: "Enquiries",
        id: randomUUID(),
        data: { ...d, status: "Pending", received: new Date().toISOString() },
      });
  });
}
export async function panel() {
  return attempt(async () => {
    check(
      (await operator())?.role === "owner",
      "Session expired. Please sign in again.",
    );
    return {
      rows: await load(true),
      log: (
        await db.select().from(audit).orderBy(desc(audit.id)).limit(500)
      ).map((r) => ({ ...r, time: r.time.toISOString() })),
    };
  });
}
function validate(kind: string, input: Item, old: any) {
  const data: Record<string, any> = old ? { ...old.data } : {};
  for (const k of fields[kind].split(" ")) {
    const val = input[k] ?? "";
    if (flags.includes(k)) {
      data[k] = !!val;
      continue;
    }
    check(
      ["string", "number"].includes(typeof val) && String(val).length <= 12000,
      "Invalid " + k,
    );
    let s = String(val).trim();
    if (s && numbers.includes(k))
      check(
        /^\d{1,9}(\.\d{1,2})?$/.test(s) &&
          (!["order", "stock", "rating"].includes(k) || Number.isInteger(+s)),
        "Invalid " + k,
      );
    if (s && dates.includes(k))
      check(
        /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s) && Number.isFinite(Date.parse(s)),
        "Invalid date",
      );
    if (
      s &&
      [
        "maps",
        "social",
        "instagram",
        "youtube",
        "facebook",
        "videoUrl",
        "destination",
      ].includes(k)
    )
      check(
        /^https:\/\/[^\s]+$/.test(s) || /^\/[a-z0-9#?]/i.test(s),
        "Use an HTTPS link or local path.",
      );
    if (
      s &&
      ["logo", "favicon", "image", "gallery"].includes(k) &&
      !(kind === "Homepage" && k === "gallery")
    )
      check(
        s
          .split("\n")
          .every(
            (a) =>
              /^\/[\w./-]+$/.test(a) && !a.includes("..") && !a.includes("//"),
          ),
        "Choose a library image.",
      );
    if (s && ["phone", "secondPhone", "whatsapp"].includes(k))
      check(/^\+?\d{10,15}$/.test(s), "Invalid phone number");
    if (s && k === "email")
      check(z.string().email().safeParse(s).success, "Invalid email");
    data[k] = s;
  }
  if (kind !== "Enquiries")
    check(
      data.name && data.name.length < 180,
      "Name is required (max 179 characters).",
    );
  else
    check(
      old && ["Pending", "Contacted", "Completed"].includes(data.status),
      "Invalid status",
    );
  if (kind === "Homepage")
    check(sections.includes(data.section), "Select a section");
  if (kind === "Business")
    check(
      data.phone && data.address && data.email,
      "Phone, address and email are required.",
    );
  if (data.accent) check(/^#[0-9a-f]{6}$/i.test(data.accent), "Invalid color");
  if (data.rating)
    check(+data.rating >= 1 && +data.rating <= 5, "Rating must be 1–5");
  for (const [a, b] of [
    ["start", "end"],
    ["offerStart", "offerEnd"],
  ])
    if (data[a] && data[b]) check(data[b] > data[a], "End must follow start.");
  if (kind === "Products") {
    check(!data.sku || data.sku.length < 100, "SKU too long");
    const { mrp, sellingPrice, discountPercent, promotionalPrice } = data;
    check(data.category, "Select a category");
    check(
      [mrp, sellingPrice, promotionalPrice].every((v) => !v || +v > 0) &&
        (!mrp || !sellingPrice || +sellingPrice <= +mrp),
      "Prices must be positive and selling price cannot exceed MRP.",
    );
    check(
      +discountPercent < 100 && (!+discountPercent || mrp || sellingPrice),
      "Check discount and base price.",
    );
    const base = +(sellingPrice || mrp);
    check(
      !promotionalPrice || +promotionalPrice <= base,
      "Promotion must not exceed base price.",
    );
    check(
      !+discountPercent || !promotionalPrice,
      "Choose a discount or promotional price, not both.",
    );
    if (+discountPercent)
      check(
        Math.round(+(mrp || sellingPrice) * (100 - Number(discountPercent))) <=
          base * 100 &&
          Math.round(+(mrp || sellingPrice) * (100 - Number(discountPercent))) >
            0,
        "Discounted price must be positive and not exceed selling price.",
      );
    for (const v of variantList(data as Item))
      check(
        v[0] &&
          v.length <= 3 &&
          (!v[1] ||
            (/^\d{1,9}(\.\d{1,2})?$/.test(v[1]) &&
              +v[1] > 0 &&
              (!mrp || +v[1] <= +mrp))) &&
          (!v[2] || /^\d+$/.test(v[2])),
        "Use variant | price | stock per line.",
      );
  }
  return data;
}
export async function save(inputs: Item[], remove = false, upload?: FormData) {
  return attempt(async () => {
    const user = await operator();
    check(user?.role === "owner", "Please sign in again.");
    check(inputs.length > 0 && inputs.length <= 500, "Choose 1–500 records.");
    let bytes = "",
      info = "";
    if (upload) {
      const f = upload.get("file");
      check(
        inputs.length === 1 &&
          inputs[0].kind === "Media" &&
          f instanceof File &&
          f.size <= 5000000 &&
          ["image/png", "image/webp", "image/jpeg", "image/avif"].includes(
            f.type,
          ),
        "Upload PNG, WebP, JPEG or AVIF up to 5 MB.",
      );
      const buffer = Buffer.from(await f.arrayBuffer());
      check(
        buffer.slice(0, 3).toString("hex") === "ffd8ff" ||
          buffer.slice(0, 8).toString("hex") === "89504e470d0a1a0a" ||
          buffer.slice(8, 12).toString() === "WEBP" ||
          ["avif", "avis"].includes(buffer.slice(8, 12).toString()),
        "Unsupported image content",
      );
      const pic = sharp(buffer, { limitInputPixels: 25000000 });
      const meta = await pic.metadata();
      check(
        ["jpeg", "png", "webp", "heif"].includes(meta.format || ""),
        "Unsupported format",
      );
      const size = Math.min(
        2400,
        Math.max(80, Number(upload.get("size")) || 1800),
      );
      const result = await pic
        .rotate()
        .resize(size, upload.get("square") ? size : size, {
          fit: upload.get("square") ? "cover" : "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer({ resolveWithObject: true });
      bytes = result.data.toString("base64");
      info = `${result.info.width} × ${result.info.height} · ${Math.ceil(result.info.size / 1024)} KB`;
    }
    return db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(785102)`);
      const all = await tx.select().from(records);
      let saved = "";
      const touched = new Set<string>();
      for (const input of inputs) {
        const { kind } = input;
        check(Object.hasOwn(fields, kind), "Unknown section");
        const old = all.find((x) => x.id === input.id);
        check(
          !input.id ||
            (old && old.kind === kind && old.version === input.version),
          "This record changed. Refresh before saving.",
        );
        check(
          old || !["Settings", "Business", "Enquiries"].includes(kind),
          "Invalid record",
        );
        const slug =
          kind === "Products"
            ? String(input.name)
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "")
                .slice(0, 85)
            : "";
        const id =
          old?.id ||
          (slug && !all.some((x) => x.id === slug) ? slug : randomUUID());
        check(!touched.has(id), "Duplicate entry in request");
        touched.add(id);
        saved = id;
        let action = "Updated " + kind,
          details = String(old?.data.name || "");
        if (remove) {
          check(
            old && !["Settings", "Business"].includes(kind),
            "Cannot delete this entry.",
          );
          check(
            !all.some(
              (x) =>
                x.id !== id &&
                (["brand", "category", "subcategory", "parent", "product"].some(
                  (k) => x.data[k] === id,
                ) ||
                  (kind === "Media" &&
                    JSON.stringify(x.data).includes(old.data.image))),
            ),
            "In use. Reassign linked content first.",
          );
          await tx.delete(records).where(eq(records.id, id));
          action = "Deleted " + kind;
        } else {
          const data = validate(kind, input, old);
          if (kind === "Products" && data.sku)
            check(
              !all.some(
                (x) =>
                  x.kind === kind && x.id !== id && x.data.sku === data.sku,
              ),
              "This SKU already exists.",
            );
          for (const [k, target] of Object.entries({
            brand: "Brands",
            category: "Categories",
            subcategory: "Categories",
            parent: "Categories",
            product: "Products",
          })) {
            if (kind !== "Enquiries" && data[k])
              check(
                all.some(
                  (r) =>
                    r.id === data[k] &&
                    r.id !== id &&
                    r.kind === target &&
                    (k !== "subcategory" || r.data.parent === data.category) &&
                    (k !== "parent" || !r.data.parent),
                ),
                "Invalid " + k,
              );
          }
          if (kind === "Media") {
            check(bytes || old, "Choose an image");
            if (bytes) {
              data.image = "/media/" + id;
              data.type = "image/webp";
              data.info = info;
              if (old && old.data.image !== data.image) {
                for (const x of all.filter(
                  (x) =>
                    x.id !== id &&
                    JSON.stringify(x.data).includes(old.data.image),
                ))
                  await tx
                    .update(records)
                    .set({
                      data: JSON.parse(
                        JSON.stringify(x.data).replaceAll(
                          old.data.image,
                          data.image,
                        ),
                      ),
                      version: x.version + 1,
                    })
                    .where(eq(records.id, x.id));
              }
            }
          }
          if (old)
            await tx
              .update(records)
              .set({ data, version: old.version + 1, updated: new Date() })
              .where(eq(records.id, id));
          else await tx.insert(records).values({ kind, id, data });
          if (bytes)
            await tx
              .insert(files)
              .values({ id, bytes })
              .onConflictDoUpdate({ target: files.id, set: { bytes } });
          details = String(data.name || id);
          if (!old) action = "Created " + kind;
          if (kind === "Products") {
            const changes = (priceFields + " variants")
              .split(" ")
              .filter(
                (k) => String(old?.data[k] ?? "") !== String(data[k] ?? ""),
              )
              .map((k) => `${k}: ${old?.data[k] || "—"} → ${data[k] || "—"}`);
            if (changes.length) {
              action = "Price / stock";
              details += " · " + changes.join(", ");
            }
          }
        }
        await tx
          .insert(audit)
          .values({
            actor: user.name,
            action,
            details: kind === "Enquiries" ? id : details,
          });
      }
      return saved;
    });
  });
}
