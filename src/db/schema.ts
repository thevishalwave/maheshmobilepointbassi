import {
  pgTable,
  text,
  jsonb,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
export const records = pgTable(
  "records",
  {
    id: text().primaryKey(),
    kind: text().notNull(),
    data: jsonb().$type<Record<string, any>>().notNull(),
    version: integer().notNull().default(1),
    updated: timestamp().defaultNow().notNull(),
  },
  (t) => [index("kind_idx").on(t.kind)],
);
export const users = pgTable("operators", {
  name: text().primaryKey(),
  password: text().notNull(),
  role: text().notNull().default("owner"),
});
export const sessions = pgTable("sessions", {
  id: text().primaryKey(),
  name: text()
    .notNull()
    .references(() => users.name, { onDelete: "cascade" }),
  expires: timestamp().notNull(),
});
export const audit = pgTable("audit", {
  id: integer().generatedAlwaysAsIdentity().primaryKey(),
  actor: text().notNull(),
  action: text().notNull(),
  details: text().notNull(),
  time: timestamp().defaultNow().notNull(),
});
export const limits = pgTable("limits", {
  key: text().primaryKey(),
  count: integer().notNull(),
  expires: timestamp().notNull(),
});
export const files = pgTable("files", {
  id: text()
    .primaryKey()
    .references(() => records.id, { onDelete: "cascade" }),
  bytes: text().notNull(),
});
