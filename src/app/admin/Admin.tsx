"use client";
import { useState, useEffect, FormEvent } from "react";
import {
  Item,
  fields,
  label,
  flags,
  numbers,
  dates,
  sections,
  price,
  priceFields,
  specs,
  availability,
  money,
  variantList,
} from "@/store";
import { panel, save, account } from "../actions";
import {
  Store,
  X,
  Menu,
  Plus,
  Trash2,
  Copy,
  LogOut,
  ExternalLink,
  ChevronRight,
  Check,
  ArrowUp,
  ArrowDown,
  Upload,
  Camera,
} from "lucide-react";
import Papa from "papaparse";
import "./admin.css";
type Result = Extract<Awaited<ReturnType<typeof panel>>, { ok: true }>["value"];
const date = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
const labels: Record<string, string> = {
  name: "Name / title",
  image: "Main image",
  order: "Display order",
  discountPercent: "Discount %",
  alt: "Image alt text",
  whatsapp: "WhatsApp (confirmed only)",
  start: "Starts (IST)",
  end: "Ends (IST)",
  offerStart: "Offer starts (IST)",
  offerEnd: "Offer ends (IST)",
  followUp: "Follow-up (IST)",
  hidden: "Hide from public",
  disableOffers: "Pause offers",
  variants: "Variants",
  group: "Media group",
  parent: "Parent category",
  maps: "Google Maps link",
  section: "Section type",
  accent: "Accent color",
  gallery: "Additional images",
  specifications: "Other specifications",
  destination: "Button link",
  nameFAQ: "Question",
  sku: "SKU",
  ram: "RAM",
  logo: "Store logo",
  summary: "Short description",
};
const options: Record<string, string[]> = {
  status: ["Pending", "Contacted", "Completed"],
  availability: ["In stock", "Out of stock", "Check availability", "Pre-order"],
  section: sections,
};
const rel: Record<string, string> = {
  brand: "Brands",
  parent: "Categories",
  category: "Categories",
  subcategory: "Categories",
  product: "Products",
};
const prices = priceFields.split(" ");
const csvKeys = ["id", "version", "name", "model", ...prices, "variants"];
const blank = (kind: string): Item => ({ id: "", kind, version: 0 });
function download(items: Item[], keys: string[], name: string) {
  const blob = new Blob([
    "\uFEFF" +
      Papa.unparse(
        items.map((x) => keys.map((k) => x[k] ?? "")),
        { columns: keys, header: false, escapeFormulae: true },
      ),
  ]);
  const a = document.createElement("a");
  a.download = name + ".csv";
  a.href = URL.createObjectURL(
    new Blob([keys.join(",") + "\r\n", blob], {
      type: "text/csv;charset=utf-8",
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function Admin({ signed }: { signed: boolean }) {
  const [mode, setMode] = useState(signed ? "panel" : "login"),
    [busy, wait] = useState(false),
    [msg, notify] = useState(""),
    [state, set] = useState<Result>({ rows: [], log: [] }),
    [tab, go] = useState("Dashboard"),
    [drawer, toggle] = useState(false),
    [edit, E] = useState<Item>(),
    [search, Q] = useState(""),
    [brand, B] = useState(""),
    [cat, C] = useState(""),
    [filter, F] = useState(""),
    [day, D] = useState(""),
    [sort, S] = useState(""),
    [drafts, draft] = useState<Record<string, Item>>({}),
    [selected, select] = useState<string[]>([]),
    [bulk, K] = useState("sellingPrice"),
    [amount, V] = useState(""),
    [preview, previewFile] = useState(""),
    [picker, P] = useState("");
  const { rows, log } = state;
  const get = (k: string) => rows.filter((x) => x.kind === k),
    by = (id: string) => rows.find((x) => x.id === id),
    biz = get("Business")[0],
    products = get("Products"),
    inbox = get("Enquiries").sort((a, b) =>
      b.received.localeCompare(a.received),
    ),
    pricing = tab === "Pricing",
    enquiries = tab === "Enquiries",
    media = tab === "Media",
    history = tab === "Audit log" || tab === "Price history",
    catalog = tab === "Products" || pricing,
    settings = ["Business", "Settings"].includes(tab);
  async function refresh() {
    const r = await panel();
    if (!r.ok) {
      notify(r.error);
      if (r.error.includes("expired")) setMode("login");
      return;
    }
    set(r.value);
    return r.value.rows;
  }
  async function run(fn: () => Promise<void>) {
    wait(true);
    notify("");
    try {
      await fn();
    } catch {
      notify("Request failed. Check your connection and try again.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (signed)
      run(async () => {
        await refresh();
      });
  }, []);
  function reset() {
    draft({});
    select([]);
    Q("");
    B("");
    C("");
    F("");
    D("");
    S("");
    previewFile("");
    P("");
    V("");
  }
  function navigate(t: string) {
    if (
      ((edit && (!settings || edit !== get(tab)[0])) ||
        Object.keys(drafts).length) &&
      !confirm("Leave this screen and discard unsaved edits?")
    )
      return;
    reset();
    E(["Business", "Settings"].includes(t) ? get(t)[0] : undefined);
    go(t);
    toggle(false);
    notify("");
    window.scrollTo(0, 0);
  }
  function editor(r: Item) {
    if (changed.length) {
      notify(
        "Save or discard your staged pricing changes before editing a record.",
      );
      return;
    }
    E({ ...r });
    P("");
    notify("");
    previewFile("");
    window.scrollTo(0, 0);
  }
  function commit(items: Item[], remove = false, file?: FormData) {
    if (!items.length) {
      notify("Select or change at least one row.");
      return;
    }
    if (
      !confirm(
        remove
          ? "Permanently delete this entry?"
          : `Save ${items.length} ${items[0].kind} update(s)? Changes will apply to the storefront.`,
      )
    )
      return;
    run(async () => {
      const r = await save(items, remove, file);
      if (!r.ok) {
        notify(r.error);
        return;
      }
      const fresh = await refresh();
      E(settings ? fresh?.find((x) => x.kind === tab) : undefined);
      draft({});
      select([]);
      previewFile("");
      notify(remove ? "Deleted." : "Changes saved.");
      window.scrollTo(0, 0);
    });
  }
  function auth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    run(async () => {
      const r = await account(
        mode,
        String(data.get("password")),
        String(data.get("secret") || ""),
      );
      if (!r.ok) {
        notify(r.error);
        return;
      }
      window.location.replace("/admin");
    });
  }
  const message = msg && (
    <button className="notice" role="status" onClick={() => notify("")}>
      {msg}
      <X size={15} />
    </button>
  );
  if (mode !== "panel")
    return (
      <main className="login box">
        <Store size={36} color="#1255df" />
        <h1>
          {mode === "login"
            ? "Owner sign in"
            : mode === "setup"
              ? "Setup / recovery"
              : "Change password"}
        </h1>
        <form className="form" key={mode} onSubmit={auth}>
          {mode !== "login" && (
            <label>
              {mode === "setup"
                ? "Secure token from hosting settings"
                : "Current password"}
              <input type="password" name="secret" required />
            </label>
          )}
          <label>
            {mode === "login"
              ? "Owner password"
              : "New password · 12 characters minimum"}
            <input
              type="password"
              name="password"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              required
              minLength={12}
            />
          </label>
          <button disabled={busy} className="primary">
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : "Set password"}
          </button>
          {message}
          <button
            type="button"
            onClick={() => {
              notify("");
              setMode(
                mode === "login"
                  ? "setup"
                  : mode === "change"
                    ? "panel"
                    : "login",
              );
            }}
          >
            {mode === "login" ? "Initial setup or password recovery" : "Back"}
          </button>
          <a href="/">Return to store</a>
        </form>
      </main>
    );
  const list = (pricing ? products : enquiries ? inbox : get(tab))
    .filter(
      (r) =>
        [
          r.name,
          r.model,
          r.sku,
          r.group,
          r.product,
          r.mobile,
          r.message,
          by(r.brand)?.name,
          by(r.category)?.name,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (!cat || r.category === cat) &&
        (!brand || r.brand === brand) &&
        (!day ||
          new Date(Date.parse(r.received) + 19800000)
            .toISOString()
            .startsWith(day)) &&
        (!filter ||
          [
            r.status,
            r.group,
            r.type,
            availability(r),
            r.hidden ? "Hidden" : "Published",
          ].includes(filter)),
    )
    .sort((a, b) =>
      sort === "Name"
        ? a.name.localeCompare(b.name)
        : sort === "Latest"
          ? b.updated.localeCompare(a.updated)
          : sort === "Price"
            ? price(a) - price(b)
            : 0,
    );
  const changed = Object.values(drafts);
  function stage(items: Item[]) {
    draft((prev) => ({
      ...prev,
      ...Object.fromEntries(items.map((i) => [i.id, i])),
    }));
  }
  async function importFile(f: File) {
    if (f.size > 2000000) {
      notify("CSV too large.");
      return;
    }
    const data = Papa.parse<Record<string, string>>(await f.text(), {
      header: true,
      skipEmptyLines: true,
    });
    const out: Item[] = [];
    for (const row of data.data) {
      const orig = products.find((x) => x.id === row.id);
      if (
        !orig ||
        orig.version !== Number(row.version) ||
        data.errors.length ||
        !csvKeys.every((k) => k in row) ||
        out.some((x) => x.id === row.id)
      ) {
        notify("Invalid or stale CSV. Start with a new export.");
        return;
      }
      const r = { ...orig };
      for (const k of [...prices, "variants"])
        r[k] = k === "disableOffers" ? row[k] === "true" : row[k];
      out.push(r);
    }
    stage(out);
    notify(`${out.length} rows staged. Review, then save changes.`);
  }
  function selectFilter(
    value: string,
    setter: (a: string) => void,
    title: string,
    items: Item[] | string[],
  ) {
    return (
      <select
        value={value}
        aria-label={title}
        onChange={(e) => setter(e.target.value)}
      >
        <option value="">{title}</option>
        {items.map((x) =>
          typeof x === "string" ? (
            <option key={x}>{x}</option>
          ) : (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ),
        )}
      </select>
    );
  }
  function field(k: string, r: Item, inline = false) {
    const v = r[k] ?? "",
      update = (value: any) => {
        const next = { ...r, [k]: value };
        if (k === "category") next.subcategory = "";
        if (inline) stage([next]);
        else E(next);
      };
    const text =
      (r.kind === "FAQs" && k === "name" ? "Question" : labels[k]) || label(k);
    let control;
    const props = {
      value: v,
      "aria-label": text,
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => update(e.target.value),
    };
    if (flags.includes(k))
      return (
        <label className="flag" key={k}>
          <input
            type="checkbox"
            checked={!!v}
            onChange={(e) => update(e.target.checked)}
          />
          {text}
        </label>
      );
    if (k === "variants") {
      const values = String(r.variants || "")
        .split("\n")
        .filter(Boolean)
        .map((a) => a.split("|"));
      return (
        <div className="wide" key={k}>
          <b>Variants · override base price & stock</b>
          {values.map((a, i) => (
            <div className="row" key={i}>
              {["Variant name", "Price ₹", "Stock"].map((t, j) => (
                <input
                  key={j}
                  placeholder={t}
                  type={j ? "number" : "text"}
                  min={0}
                  step={j === 1 ? 0.01 : 1}
                  value={a[j] || ""}
                  onChange={(e) => {
                    a[j] = e.target.value.replace(/[|\n]/g, "");
                    update(values.map((l) => l.join("|")).join("\n"));
                  }}
                />
              ))}
              <button
                type="button"
                onClick={() =>
                  update(
                    values
                      .filter((_, index) => index !== i)
                      .map((l) => l.join("|"))
                      .join("\n"),
                  )
                }
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
          <button
            className="outline"
            type="button"
            onClick={() => update((v ? v + "\n" : "") + "Variant||")}
          >
            <Plus size={15} />
            Add variant
          </button>
        </div>
      );
    }
    if (["image", "logo", "favicon", "gallery"].includes(k)) {
      const selectedImages = String(v).split("\n").filter(Boolean);
      return (
        <div key={k} className="wide">
          <b>{text}</b>
          <div className="row">
            {selectedImages.map((a) => (
              <button
                type="button"
                key={a}
                onClick={() =>
                  update(selectedImages.filter((b) => a !== b).join("\n"))
                }
              >
                <img src={a} width="65" alt="Remove" />
                <X size={15} />
              </button>
            ))}
            <button
              className="outline"
              type="button"
              onClick={() => P(picker === k ? "" : k)}
            >
              <Camera size={16} />
              Choose media
            </button>
          </div>
          {picker === k && (
            <div className="picker">
              {get("Media").map((x) => (
                <button
                  type="button"
                  key={x.id}
                  onClick={() => {
                    update(
                      k === "gallery"
                        ? Array.from(
                            new Set([...selectedImages, x.image]),
                          ).join("\n")
                        : x.image,
                    );
                    P("");
                    if (k === "image" && x.alt)
                      E({ ...r, image: x.image, alt: x.alt });
                  }}
                >
                  <img src={x.image} alt={x.alt || x.name} />
                  {x.name}
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }
    if (rel[k])
      control = selectFilter(
        v,
        update,
        "Select " + k,
        get(rel[k]).filter(
          (x) =>
            x.id !== r.id &&
            (k !== "subcategory" ||
              (!!r.category && x.parent === r.category)) &&
            (!["category", "parent"].includes(k) || !x.parent),
        ),
      );
    else if (options[k])
      control = selectFilter(
        v,
        update,
        k === "availability" ? "Auto from stock" : "Choose…",
        options[k],
      );
    else if (
      "summary description about journey biography specifications storeInfo address seoDescription feedback notes answer privacy terms footer"
        .split(" ")
        .includes(k)
    )
      control = (
        <textarea
          {...props}
          placeholder={
            k === "specifications"
              ? {
                  c3: "Capacity, doors, energy rating",
                  c4: "Tonnage, inverter, energy rating",
                  c2: "Size, resolution, refresh rate",
                  c1: "Graphics, ports, operating system",
                }[String(r.category)] || "One specification per line"
              : ""
          }
        />
      );
    else
      control = (
        <input
          {...props}
          required={k === "name"}
          type={
            numbers.includes(k)
              ? "number"
              : dates.includes(k)
                ? "datetime-local"
                : k === "accent"
                  ? "color"
                  : k === "email"
                    ? "email"
                    : "text"
          }
          min={numbers.includes(k) ? 0 : undefined}
          step={numbers.includes(k) ? "any" : undefined}
        />
      );
    return inline ? (
      <div key={k}>{control}</div>
    ) : (
      <label key={k}>
        {text}
        {control}
      </label>
    );
  }
  function editForm(r: Item) {
    return (
      <form
        key={r.id}
        className="box form columnsForm"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          commit([r], false, preview ? f : undefined);
        }}
      >
        {r.kind === "Enquiries" && (
          <div className="wide">
            <h2>
              {r.type} · {r.name}
            </h2>
            <p>{date(r.received)}</p>
            {[
              "mobile",
              "email",
              "subject",
              "product",
              "model",
              "preferredTime",
              "message",
              "rating",
              "suggestions",
            ].map(
              (k) =>
                r[k] && (
                  <p key={k}>
                    <b>{label(k)}:</b> {r[k]}
                  </p>
                ),
            )}
            {r.type === "Feedback" && (
              <button
                type="button"
                className="outline"
                onClick={() =>
                  editor({
                    ...blank("Testimonials"),
                    name: r.name,
                    rating: r.rating,
                    feedback: r.message,
                    hidden: true,
                  })
                }
              >
                Copy to testimonial draft
              </button>
            )}
          </div>
        )}
        {r.kind === "Testimonials" && (
          <p className="wide">
            Only publish reviews and photographs with customer permission. Clear
            “Hide from public” to approve.
          </p>
        )}
        {r.kind === "Media" && (
          <div className="wide">
            {(preview || r.image) && (
              <img
                src={preview || r.image}
                alt="Preview"
                style={{ maxHeight: 200 }}
              />
            )}
            <p>
              {r.info} · PNG, JPEG, WebP or AVIF · maximum 5 MB. Images are
              converted to WebP.
            </p>
            <label>
              Upload / replace
              <input
                name="file"
                required={!r.id}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  previewFile(file ? URL.createObjectURL(file) : "");
                  if (file && !r.name) E({ ...r, name: file.name });
                }}
              />
            </label>
            <label>
              Maximum size in pixels
              <input
                name="size"
                type="number"
                min={80}
                max={2400}
                defaultValue={1800}
              />
            </label>
            <label className="flag">
              <input name="square" type="checkbox" />
              Center crop to square
            </label>
          </div>
        )}
        {fields[r.kind]
          .split(" ")
          .filter(
            (k) =>
              !Object.values(specs).flat().includes(k) ||
              specs[r.category]?.includes(k) ||
              r[k],
          )
          .map((k) => field(k, r))}
        <div className="wide row">
          <button className="primary" disabled={busy}>
            <Check size={17} />
            Save changes
          </button>
          {!settings && (
            <button
              type="button"
              className="outline"
              onClick={() => {
                if (confirm("Discard unsaved changes?")) {
                  E(undefined);
                  previewFile("");
                }
              }}
            >
              Cancel
            </button>
          )}
          {r.id && !settings && (
            <button
              className="danger"
              type="button"
              onClick={() => commit([r], true)}
            >
              <Trash2 size={16} /> Delete
            </button>
          )}
        </div>
      </form>
    );
  }
  function logs(items: Result["log"]) {
    return items.length ? (
      items.map((l) => (
        <div key={l.id} className="entry">
          <strong>{l.action}</strong> {l.details}
          <p>
            {l.actor} · {date(l.time)}
          </p>
        </div>
      ))
    ) : (
      <p>No recorded changes yet.</p>
    );
  }
  const stats: [string, number, string][] = [
    ["Products", products.length, "Products"],
    ["Categories", get("Categories").length, "Categories"],
    ["Brands", get("Brands").length, "Brands"],
    [
      "Active offers",
      get("Offers").filter(
        (x) =>
          !x.hidden &&
          (!x.start || Date.parse(x.start + "+05:30") < Date.now()) &&
          (!x.end || Date.parse(x.end + "+05:30") > Date.now()),
      ).length,
      "Offers",
    ],
    [
      "Available units",
      products.reduce((s, r) => s + (Number(r.stock) || 0), 0),
      "Pricing",
    ],
    [
      "Out of stock",
      products.filter((r) => availability(r) === "Out of stock").length,
      "Products",
    ],
    ["Enquiries", inbox.length, "Enquiries"],
    [
      "Pending",
      inbox.filter((x) => x.status === "Pending").length,
      "Enquiries",
    ],
  ];
  const dashboard = (
    <>
      <div className="stats">
        {stats.map(([text, n, k]) => (
          <button className="box" key={text} onClick={() => navigate(k)}>
            {text}
            <h1>{n}</h1>
          </button>
        ))}
      </div>
      <div className="twins">
        <div className="box">
          <h3>Recent enquiries</h3>
          {!inbox.length && <p>No enquiries yet.</p>}
          {inbox.slice(0, 5).map((x) => (
            <button
              key={x.id}
              className="entry"
              onClick={() => {
                go("Enquiries");
                editor(x);
              }}
            >
              {x.name} · {x.type} · {x.status}
            </button>
          ))}
          <h3>Latest product updates</h3>
          {[...products]
            .sort((a, b) => b.updated.localeCompare(a.updated))
            .slice(0, 5)
            .map((x) => (
              <button
                key={x.id}
                className="entry"
                onClick={() => {
                  go("Products");
                  editor(x);
                }}
              >
                {x.name}
                <p>{date(x.updated)}</p>
              </button>
            ))}
        </div>
        <div className="box">
          <h3>Recent price changes</h3>
          {logs(log.filter((l) => l.action === "Price / stock").slice(0, 5))}
        </div>
      </div>
    </>
  );
  function table() {
    const allChecked =
      list.length > 0 && list.every((x) => selected.includes(x.id));
    return (
      <>
        <div className="toolbar">
          <input
            placeholder="Search…"
            value={search}
            onChange={(e) => Q(e.target.value)}
          />
          {catalog && (
            <>
              {selectFilter(cat, C, "All categories", get("Categories"))}
              {selectFilter(brand, B, "All brands", get("Brands"))}
            </>
          )}
          {(catalog || enquiries || media) &&
            selectFilter(
              filter,
              F,
              "All filters",
              enquiries
                ? options.status
                : media
                  ? Array.from(new Set(listTypes()))
                  : [...options.availability, "Published", "Hidden"],
            )}
          {enquiries && (
            <input
              type="date"
              value={day}
              onChange={(e) => D(e.target.value)}
            />
          )}
          {selectFilter(
            sort,
            S,
            "Display order",
            catalog ? ["Name", "Latest", "Price"] : ["Name", "Latest"],
          )}
          {(pricing || enquiries) && (
            <button
              className="outline"
              onClick={() =>
                download(
                  list,
                  pricing
                    ? csvKeys
                    : [
                        "received",
                        "name",
                        "type",
                        "product",
                        "model",
                        "mobile",
                        "email",
                        "subject",
                        "message",
                        "rating",
                        "suggestions",
                        "preferredTime",
                        "status",
                        "notes",
                        "followUp",
                      ],
                  tab,
                )
              }
            >
              Export CSV
            </button>
          )}
          {pricing && (
            <label className="outline">
              <Upload size={16} />
              Import CSV
              <input
                type="file"
                hidden
                accept=".csv"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) importFile(f);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
        {pricing && (
          <>
            <p>
              Enter new values directly. Offers use Indian time. Discounts apply
              to MRP or, when blank, the selling price. Scroll right for
              scheduling and stock.
            </p>
            <div className="toolbar">
              <span>{selected.length} selected</span>
              <select
                aria-label="Bulk field"
                value={bulk}
                onChange={(e) => K(e.target.value)}
              >
                {[
                  "sellingPrice",
                  "mrp",
                  "stock",
                  "discountPercent",
                  "promotionalPrice",
                ].map((k) => (
                  <option value={k} key={k}>
                    {label(k)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder="New value"
                min={0}
                value={amount}
                onChange={(e) => V(e.target.value)}
              />
              <button
                disabled={!selected.length}
                className="outline"
                onClick={() =>
                  stage(
                    products
                      .filter((x) => selected.includes(x.id))
                      .map((x) => ({ ...(drafts[x.id] || x), [bulk]: amount })),
                  )
                }
              >
                Apply to selected
              </button>
              {changed.length > 0 && (
                <button
                  onClick={() => {
                    if (confirm("Discard staged price changes?")) draft({});
                  }}
                >
                  Discard
                </button>
              )}
              <button
                className="primary"
                disabled={!changed.length || busy}
                onClick={() => commit(changed)}
              >
                Save changes ({changed.length})
              </button>
            </div>
          </>
        )}
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {pricing && (
                  <th>
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={allChecked}
                      onChange={() =>
                        select(allChecked ? [] : list.map((x) => x.id))
                      }
                    />
                  </th>
                )}
                <th>{enquiries ? "Customer" : "Name"}</th>
                {pricing ? (
                  <>
                    <th>Current price</th>
                    {prices.map((k) => (
                      <th key={k}>{labels[k] || label(k)}</th>
                    ))}
                  </>
                ) : (
                  <>
                    <th>Details</th>
                    <th>Status</th>
                  </>
                )}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((x, i) => {
                const r = drafts[x.id] || x;
                return (
                  <tr key={x.id} className={drafts[x.id] ? "dirty" : ""}>
                    {pricing && (
                      <td>
                        <input
                          type="checkbox"
                          aria-label={"Select " + x.name}
                          checked={selected.includes(x.id)}
                          onChange={() =>
                            select(
                              selected.includes(x.id)
                                ? selected.filter((id) => id !== x.id)
                                : [...selected, x.id],
                            )
                          }
                        />
                      </td>
                    )}
                    <td>
                      <button className="cell" onClick={() => editor(r)}>
                        {x.image && <img src={x.image} alt="" />}
                        <span>
                          {x.name}
                          <small>
                            {catalog
                              ? [by(x.brand)?.name, x.model].join(" · ")
                              : enquiries
                                ? x.mobile
                                : media
                                  ? x.info
                                  : ""}
                          </small>
                        </span>
                      </button>
                    </td>
                    {pricing ? (
                      <>
                        <td>
                          {money(price(x))}
                          <small>{availability(x)}</small>
                          {drafts[x.id] && (
                            <strong>New: {money(price(r))}</strong>
                          )}
                          <small>{x.variants ? "Variant overrides" : ""}</small>
                        </td>
                        {prices.map((k) => (
                          <td key={k}>{field(k, r, true)}</td>
                        ))}
                      </>
                    ) : (
                      <>
                        <td>
                          {catalog
                            ? money(price(x))
                            : enquiries
                              ? [
                                  x.type,
                                  x.product,
                                  date(x.received),
                                  x.followUp ? "Follow up: " + x.followUp : "",
                                ]
                                  .filter(Boolean)
                                  .join(" · ")
                              : x.group ||
                                x.designation ||
                                x.section ||
                                by(x.parent)?.name ||
                                "—"}
                        </td>
                        <td>
                          {enquiries
                            ? x.status
                            : media
                              ? x.type
                              : x.hidden
                                ? "Hidden"
                                : "Published"}
                        </td>
                      </>
                    )}
                    <td>
                      <div className="row">
                        {pricing && drafts[x.id] && (
                          <button
                            onClick={() => {
                              if (changed.length > 1) {
                                notify("Save all staged changes together.");
                                return;
                              }
                              commit([r]);
                            }}
                          >
                            Save
                          </button>
                        )}
                        <button onClick={() => editor(r)}>
                          {pricing ? "Variants / edit" : "Edit"}
                        </button>
                        {tab === "Products" && (
                          <button
                            title="Duplicate"
                            onClick={() =>
                              editor({
                                ...x,
                                id: "",
                                version: 0,
                                name: x.name + " copy",
                                sku: "",
                                hidden: true,
                              })
                            }
                          >
                            <Copy size={16} />
                          </button>
                        )}
                        {!enquiries &&
                          !pricing &&
                          !media &&
                          !sort &&
                          !search &&
                          [i > 0 && -1, i < list.length - 1 && 1].map(
                            (d) =>
                              d && (
                                <button
                                  key={d}
                                  title="Move"
                                  onClick={() => {
                                    const other = list[i + Number(d)];
                                    if (x.order === other.order) {
                                      const sorted = [...list];
                                      sorted[i] = other;
                                      sorted[i + Number(d)] = x;
                                      commit(
                                        sorted.map((a, j) => ({
                                          ...a,
                                          order: j + 1,
                                        })),
                                      );
                                    } else
                                      commit([
                                        { ...x, order: other.order },
                                        { ...other, order: x.order },
                                      ]);
                                  }}
                                >
                                  {Number(d) > 0 ? (
                                    <ArrowDown size={16} />
                                  ) : (
                                    <ArrowUp size={16} />
                                  )}
                                </button>
                              ),
                          )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!list.length && <p className="center">No records to display.</p>}
        </div>
      </>
    );
  }
  function listTypes() {
    return get("Media")
      .flatMap((x) => [x.type, x.group])
      .filter(Boolean);
  }
  return (
    <div className="admin">
      <aside className={drawer ? "open" : ""}>
        <h3>
          <Store />
          Store admin{" "}
          <button onClick={() => toggle(false)}>
            <X />
          </button>
        </h3>
        {[
          "Dashboard",
          "Products",
          "Pricing",
          "Price history",
          "Enquiries",
          "Categories",
          "Brands",
          "Offers",
          "Homepage",
          "Banners",
          "Media",
          "Gallery",
          "Team",
          "Testimonials",
          "FAQs",
          "Business",
          "Settings",
          "Audit log",
        ].map((t) => (
          <button
            key={t}
            className={tab === t ? "current" : ""}
            onClick={() => navigate(t)}
          >
            {t}
            {tab === t && <ChevronRight size={15} />}
          </button>
        ))}
        <button onClick={() => setMode("change")}>Change password</button>
        <button
          onClick={() =>
            run(async () => {
              await account("logout");
              location.reload();
            })
          }
        >
          Sign out <LogOut size={16} />
        </button>
      </aside>
      <main>
        <div className="bar">
          <button onClick={() => toggle(true)}>
            <Menu />
          </button>
          <strong>{biz?.name}</strong>
          <a href="/" target="_blank">
            View store
            <ExternalLink size={15} />
          </a>
        </div>
        <div className="workspace">
          <div className="heading">
            <h2>
              {edit && !settings
                ? (edit.id ? "Edit " : "Add ") + edit.kind
                : tab}
            </h2>
            {!edit && Object.hasOwn(fields, tab) && !settings && !enquiries && (
              <button
                className="primary"
                onClick={() =>
                  editor({
                    ...blank(tab),
                    order:
                      Math.max(0, ...get(tab).map((x) => +x.order || 0)) + 1,
                  })
                }
              >
                <Plus size={16} />
                Add {tab}
              </button>
            )}
          </div>
          {message}
          {busy && <p>Working…</p>}
          {biz &&
            (edit ? (
              editForm(edit)
            ) : tab === "Dashboard" ? (
              dashboard
            ) : history ? (
              <div className="box">
                {logs(
                  log.filter(
                    (l) => tab === "Audit log" || l.action === "Price / stock",
                  ),
                )}
              </div>
            ) : (
              table()
            ))}
        </div>
      </main>
    </div>
  );
}
