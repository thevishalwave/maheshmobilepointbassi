import "server-only";
import { db } from "@/db";
import { records, sessions, users } from "@/db/schema";
import { and, eq, gt, inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import { createHash } from "crypto";
import { fields, Item, seed, active } from "./store";
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export async function operator() {
  const key = (await cookies()).get("store_session")?.value;
  if (!key) return;
  return (
    await db
      .select({ name: users.name, role: users.role })
      .from(sessions)
      .innerJoin(users, eq(sessions.name, users.name))
      .where(
        and(eq(sessions.id, digest(key)), gt(sessions.expires, new Date())),
      )
  )[0];
}
export async function load(admin = false): Promise<Item[]> {
  if (
    !(
      await db
        .select({ id: records.id })
        .from(records)
        .where(eq(records.id, "business"))
    ).length
  )
    await db.insert(records).values(seed()).onConflictDoNothing();
  const rows = await db
    .select()
    .from(records)
    .where(
      admin
        ? undefined
        : inArray(
            records.kind,
            Object.keys(fields).filter(
              (k) => !["Enquiries", "Media"].includes(k),
            ),
          ),
    );
  const all = rows
    .map(
      (r) =>
        ({
          ...r.data,
          id: r.id,
          kind: r.kind,
          updated: r.updated.toISOString(),
          version: r.version,
        }) as Item,
    )
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  if (admin) return all;
  const visible = new Set(all.filter((x) => active(x)).map((x) => x.id));
  return all
    .filter(
      (x) =>
        visible.has(x.id) &&
        [x.category, x.parent, x.brand, x.subcategory, x.product].every(
          (id) => !id || visible.has(id),
        ),
    )
    .map((x) => {
      delete x.sku;
      return x;
    });
}
