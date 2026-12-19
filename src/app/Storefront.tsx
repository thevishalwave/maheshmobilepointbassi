"use client";
import { useState, useEffect, useRef, FormEvent } from "react";
import {
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Search,
  Heart,
  Phone,
  MapPin,
  Menu,
  X,
  MessageCircle,
  Mail,
  Store,
  UserRound,
  SlidersHorizontal,
  Grid2X2,
  CheckCircle2,
  Sparkles,
  Headphones,
  Send,
  Navigation,
  Tag,
  ArrowUpRight,
} from "lucide-react";
import {
  active,
  Item,
  money,
  price,
  pathFor,
  availability,
  label,
  variantList,
} from "@/store";
import { send } from "./actions";
const num = (n: string) => (n.length === 10 ? "+91" + n : n);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
function Picture({ p, load = false }: { p: Item; load?: boolean }) {
  return p.image ? (
    <img
      loading={load ? "eager" : "lazy"}
      src={p.image}
      alt={p.alt || p.name}
    />
  ) : (
    <Grid2X2 size={38} color="#91a4bc" />
  );
}
function ContactForm({ p, initial }: { p?: Item; initial: string }) {
  const [type, set] = useState(initial),
    [status, msg] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    msg("Sending…");
    try {
      const r = await send({ ...d, type });
      msg(r.ok ? "Sent" : r.error);
    } catch {
      msg("Unable to send. Please try again.");
    }
  }
  if (status === "Sent")
    return (
      <div className="center">
        <CheckCircle2 size={42} color="green" />
        <h2>Thank you!</h2>Your {type === "Feedback" ? "feedback" : "enquiry"}{" "}
        has been received.
      </div>
    );
  const feedback = type === "Feedback",
    callback = type === "Callback";
  return (
    <>
      <div className="tabs">
        {[p ? "Product enquiry" : "Contact", "Callback", "Feedback"].map(
          (t) => (
            <button
              key={t}
              className={type === t ? "selected" : ""}
              onClick={() => {
                set(t);
                msg("");
              }}
            >
              {t}
            </button>
          ),
        )}
      </div>
      <form key={type} onSubmit={submit} className="form">
        <input name="website" tabIndex={-1} hidden autoComplete="off" />
        <label>
          Your name
          <input required minLength={2} name="name" autoComplete="name" />
        </label>
        {!feedback && (
          <label>
            Mobile number
            <input
              name="mobile"
              type="tel"
              placeholder="10-digit number"
              pattern="(\+91)?[6-9][0-9]{9}"
              required
            />
          </label>
        )}
        {type === "Contact" && (
          <>
            <label>
              Email (optional)
              <input type="email" name="email" />
            </label>
            <label>
              Subject
              <input name="subject" />
            </label>
          </>
        )}
        {(callback || type === "Product enquiry") && (
          <label>
            Product interest
            <input name="product" defaultValue={p?.name} />
          </label>
        )}
        {type === "Product enquiry" && (
          <label>
            Model
            <input name="model" defaultValue={p?.model} />
          </label>
        )}
        {callback && (
          <label>
            Preferred calling time
            <input
              name="preferredTime"
              placeholder="e.g. Tomorrow after 2 PM"
            />
          </label>
        )}
        {feedback && (
          <label>
            Rating
            <select required name="rating">
              <option value="">Choose a rating</option>
              {[5, 4, 3, 2, 1].map((i) => (
                <option key={i} value={i}>
                  {i} / 5
                </option>
              ))}
            </select>
          </label>
        )}
        {!callback && (
          <label>
            {feedback ? "Feedback" : "Message"}
            <textarea
              name="message"
              required={feedback || type === "Contact"}
              defaultValue={
                type === "Product enquiry"
                  ? "Please share the price and availability."
                  : ""
              }
            />
          </label>
        )}
        {feedback && (
          <label>
            Suggestions
            <input name="suggestions" />
          </label>
        )}
        <button className="primary" disabled={status === "Sending…"}>
          <Send size={16} /> Send{" "}
          {feedback ? "Feedback" : callback ? "Request" : "Enquiry"}
        </button>
        <span role="status">{status}</span>
      </form>
    </>
  );
}
export default function Storefront({
  rows,
  detail,
}: {
  rows: Item[];
  detail?: string;
}) {
  const get = (kind: string) => rows.filter((x) => x.kind === kind),
    by = (id: string) => rows.find((x) => x.id === id),
    biz = get("Business")[0],
    s = get("Settings")[0],
    prods = get("Products"),
    cats = get("Categories"),
    brands = get("Brands"),
    banners = get("Banners"),
    p = by(detail || "");
  const [menu, toggle] = useState(""),
    [modal, open] = useState(""),
    [query, q] = useState(""),
    [index, slide] = useState(0),
    [saved, update] = useState<string[]>([]),
    [current, choose] = useState<Item>(),
    [photo, image] = useState(""),
    [variant, pick] = useState(0),
    [now, tick] = useState(0),
    [paused, pause] = useState(false);
  const [cat, C] = useState(""),
    [brand, B] = useState(""),
    [max, M] = useState(""),
    [stock, A] = useState(""),
    [sort, S] = useState(""),
    [title, T] = useState("");
  const header = useRef<HTMLElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const hero = banners[index] || banners[0],
    maps =
      biz.maps ||
      "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(biz.name + " " + biz.address);
  useEffect(() => {
    try {
      update(JSON.parse(localStorage.getItem("saved") || "[]"));
    } catch {}
    tick(Date.now());
    const t = setInterval(() => tick(Date.now()), 30000);
    const out = (e: MouseEvent) => {
      if (!header.current?.contains(e.target as Node)) toggle("");
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggle("");
    };
    document.addEventListener("click", out);
    document.addEventListener("keydown", key);
    return () => {
      clearInterval(t);
      document.removeEventListener("click", out);
      document.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (paused || p || title || modal || banners.length < 2) return;
    const t = setTimeout(() => slide((index + 1) % banners.length), 13000);
    return () => clearTimeout(t);
  }, [index, paused, p, title, modal, banners.length]);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
      document.body.style.overflow = "hidden";
    } else {
      dialog.current?.close();
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [modal]);
  function show(t: string, item?: Item) {
    toggle("");
    choose(item);
    open(t);
  }
  function browse(t = "All Products", c = "", b = "", search = "") {
    T(t);
    C(c);
    B(b);
    q(search);
    M("");
    A("");
    S("");
    toggle("");
    open("");
    window.scrollTo(0, 0);
  }
  function toggleSave(id: string) {
    const next = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [...saved, id];
    update(next);
    localStorage.setItem("saved", JSON.stringify(next));
  }
  const heart = (r: Item) => (
    <button
      className={"heart " + (saved.includes(r.id) ? "liked" : "")}
      aria-label={
        saved.includes(r.id) ? "Remove from wishlist" : "Add to wishlist"
      }
      onClick={() => toggleSave(r.id)}
    >
      <Heart size={20} fill={saved.includes(r.id) ? "currentColor" : "none"} />
    </button>
  );
  const val = (r: Item) => price(r, now || undefined);
  function cost(r: Item, n = val(r)) {
    return (
      <div className="cost">
        {money(n)}
        {n > 0 && +r.mrp > n && (
          <>
            <del>{money(+r.mrp)}</del>
            <small>{Math.round(100 * (1 - n / r.mrp))}% off</small>
          </>
        )}
      </div>
    );
  }
  function cards(items: Item[]) {
    return (
      <div className="products">
        {items.map((r) => (
          <article key={r.id}>
            {heart(r)}
            <a href={pathFor(r)}>
              <div className="productPic">
                <Picture p={r} />
              </div>
              <small>{by(r.brand)?.name}</small>
              <h3>{r.name}</h3>
              {cost(r)}
              <p>{availability(r)}</p>
            </a>
            <button className="outline" onClick={() => show("Enquire Now", r)}>
              <MessageCircle size={17} />
              Enquire Now
            </button>
          </article>
        ))}
      </div>
    );
  }
  function groups(list: Item[], isBrand = false) {
    return (
      <div className={isBrand ? "brands" : "categories"}>
        {list.map((r) => (
          <button
            key={r.id}
            onClick={() =>
              browse("All Products", isBrand ? "" : r.id, isBrand ? r.id : "")
            }
          >
            {(!isBrand || r.image) && (
              <div>
                <Picture p={r} load={!isBrand} />
              </div>
            )}
            {!isBrand || !r.image ? <span>{r.name}</span> : null}
          </button>
        ))}
      </div>
    );
  }
  const matches = prods.filter((r) =>
    query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((word) =>
        norm(
          [
            r.name,
            r.tags,
            r.model,
            by(r.brand)?.name,
            by(r.category)?.name,
            by(r.subcategory)?.name,
          ].join(" "),
        ).includes(norm(word)),
      ),
  );
  const filtered = matches
    .filter(
      (r) =>
        (!cat || [r.category, r.subcategory].includes(cat)) &&
        (!brand || r.brand === brand) &&
        (!max || (val(r) > 0 && val(r) <= +max)) &&
        (!stock || availability(r) === stock) &&
        (title !== "Wishlist" || saved.includes(r.id)) &&
        (title !== "Featured" || r.featured),
    )
    .sort((a, b) =>
      sort === "Latest"
        ? b.updated.localeCompare(a.updated)
        : sort
          ? (val(a) || Infinity) - (val(b) || Infinity)
          : 0,
    );
  if (sort === "High to low") filtered.sort((a, b) => val(b) - val(a));
  const location = (
    <>
      <p>{biz.address}</p>
      <p>
        Open from {biz.opening} · Closes {biz.closing}
      </p>
      <a className="primary" target="_blank" href={maps}>
        <Navigation size={17} />
        Get Directions
      </a>
    </>
  );
  function contacts(item?: Item) {
    return (
      <div className="links">
        {[biz.phone, biz.secondPhone].filter(Boolean).map((n) => (
          <a key={n} href={"tel:" + num(n)}>
            <Phone size={17} />
            {n}
          </a>
        ))}
        {biz.whatsapp && (
          <a
            target="_blank"
            href={
              "https://wa.me/" +
              num(biz.whatsapp).replace("+", "") +
              "?text=" +
              encodeURIComponent(
                "Hello, I would like to enquire about " +
                  (item?.name || "your products"),
              )
            }
          >
            <MessageCircle size={17} />
            WhatsApp
          </a>
        )}
        <a
          href={
            "mailto:" +
            biz.email +
            "?subject=" +
            encodeURIComponent(item?.name || "Enquiry")
          }
        >
          <Mail size={17} />
          {biz.email}
        </a>
      </div>
    );
  }
  const identity = (
    <a className="identity" href="/">
      {s.logo ? (
        <img src={s.logo} alt={biz.name} />
      ) : (
        <>
          <svg viewBox="0 0 52 48" width="49" fill="currentColor" aria-hidden>
            <path d="M1 39 11 8q1-4 5-4h6l6 17L39 4h9q3 0 3 4l-6 35H34l4-21-11 16h-5l-6-16-5 21H4q-4 0-3-4" />
          </svg>
          <span>
            {biz.name.split(" ")[0]}
            <b>{biz.name.split(" ").slice(1).join(" ")}</b>
          </span>
        </>
      )}
    </a>
  );
  const navCats = cats.filter((r) => !r.parent);
  const sub = (id: string) => cats.filter((c) => c.parent === id);
  function menuList(key: string, list: Item[]) {
    return (
      menu === key && (
        <div className="popover list">
          {list.map((r) => (
            <button
              key={r.id}
              onClick={() =>
                r.kind === "Brands"
                  ? browse("All Products", "", r.id)
                  : browse("All Products", r.id)
              }
            >
              {r.name}
              <ChevronRight size={14} />
            </button>
          ))}
          <button onClick={() => browse()}>
            View all products <ArrowRight size={15} />
          </button>
        </div>
      )
    );
  }
  function drop(key: string, text: React.ReactNode, list: Item[]) {
    return (
      <div className="relative" key={key}>
        <button
          onClick={() => toggle(menu === key ? "" : key)}
          aria-expanded={menu === key}
        >
          {text}
          <ChevronDown size={15} />
        </button>
        {menuList(key, list)}
      </div>
    );
  }
  function heading(name: string, action?: () => void) {
    return (
      <div className="heading">
        <h2>{name}</h2>
        {action && (
          <button onClick={action}>
            View All <ArrowRight size={17} />
          </button>
        )}
      </div>
    );
  }
  function bannerAction(h: Item) {
    return h.destination ? (
      <a className="primary" href={h.destination}>
        {h.button || "Explore Now"}
        <ArrowRight size={18} />
      </a>
    ) : by(h.product) ? (
      <a className="primary" href={pathFor(by(h.product)!)}>
        {h.button || "Explore Now"}
        <ArrowRight size={18} />
      </a>
    ) : (
      <button className="primary" onClick={() => browse()}>
        {h.button || "Explore Now"}
        <ArrowRight size={18} />
      </button>
    );
  }
  function section(r: Item) {
    const k = r.section,
      items = get(k),
      list =
        k === "Featured"
          ? prods.filter((x) => x.featured)
          : k === "Latest arrivals"
            ? prods.filter((x) => x.newArrival)
            : k === "Best sellers"
              ? prods.filter((x) => x.bestSeller)
              : [];
    let body, action;
    if (k === "Categories") {
      body = groups(navCats.slice(0, 8));
      action = () => browse("Categories");
    } else if (k === "Brands") {
      body = groups(brands.slice(0, 6), true);
      action = () => browse("Brands");
    } else if (list.length) {
      body = cards(list.slice(0, 4));
      action = () => browse(k === "Featured" ? "Featured" : "All Products");
    } else if (k === "About") {
      body = (
        <div className="box">
          {biz.description}
          <p>{biz.about}</p>
          {biz.journey && (
            <>
              <h3>Our Business Journey</h3>
              <p>{biz.journey}</p>
            </>
          )}
          {biz.storeInfo}
          {location}
        </div>
      );
    } else if (k === "Custom") {
      body = (
        <div className="box">
          {r.image && <Picture p={r} />}
          <p>{r.summary}</p>
          {r.destination && bannerAction(r)}
        </div>
      );
    } else if (items.length) {
      body =
        k === "FAQs" ? (
          items.map((x) => (
            <details className="box" key={x.id}>
              <summary>{x.name}</summary>
              <p>{x.answer}</p>
            </details>
          ))
        ) : (
          <div className="tiles">
            {items.map((x) => (
              <div className="box" key={x.id}>
                {x.image ? (
                  <Picture p={x} />
                ) : k === "Team" ? (
                  <UserRound size={35} />
                ) : null}
                <h3>{x.name}</h3>
                {x.videoUrl && <a href={x.videoUrl}>Watch video ↗</a>}
                <p>
                  {x.designation ||
                    x.discountInfo ||
                    (x.rating && x.rating + "/5")}
                </p>
                {x.biography} {x.experience} {x.feedback} {x.summary}
                {k === "Offers" && <div>{bannerAction(x)}</div>}
              </div>
            ))}
          </div>
        );
    } else return null;
    return (
      <section key={r.id}>
        {heading(r.name, action)}
        {body}
      </section>
    );
  }
  const variants = p ? variantList(p) : [],
    v = variants[variant] || [],
    shown = p
      ? {
          ...p,
          name: p.name + (v[0] ? " · " + v[0] : ""),
          stock: v[2] || p.stock,
        }
      : undefined;
  return (
    <div style={{ "--blue": s.accent || "#1255df" } as React.CSSProperties}>
      <header ref={header}>
        <div className="wrap top">
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => toggle(menu === "mobile" ? "" : "mobile")}
          >
            <Menu />
          </button>
          {identity}
          <button className="loc" onClick={() => show("Store Location")}>
            <MapPin size={21} />
            <span>
              Our Location<strong>{biz.location}</strong>
            </span>
          </button>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              browse("Search results", "", "", query);
            }}
          >
            <input
              aria-label="Search products"
              placeholder="Search smartphones, laptops, accessories..."
              value={query}
              onFocus={() => toggle("search")}
              onChange={(e) => {
                q(e.target.value);
                toggle("search");
              }}
            />
            <button aria-label="Search">
              <Search size={23} />
            </button>
            {menu === "search" && query && (
              <div className="popover">
                {matches.slice(0, 5).map((r) => (
                  <a key={r.id} href={pathFor(r)}>
                    <Picture p={r} />
                    {r.name}
                  </a>
                ))}
                <button>
                  {matches.length
                    ? "See all results"
                    : "No results · Search catalogue"}
                </button>
              </div>
            )}
          </form>
          <button
            className="wish"
            aria-label="Wishlist"
            onClick={() => browse("Wishlist")}
          >
            <Heart />
            <span>Wishlist{saved.length ? " (" + saved.length + ")" : ""}</span>
          </button>
          <button
            className="call"
            aria-label="Call Us"
            onClick={() => show("Call Us")}
          >
            <Phone size={19} />
            <span>Call Us</span>
          </button>
        </div>
        <nav className={menu === "mobile" ? "mobileOpen" : ""}>
          <div className="wrap">
            {drop(
              "categories",
              <>
                <Grid2X2 size={19} />
                All Categories
              </>,
              cats,
            )}
            {navCats
              .filter((x) => ["c0", "c1", "c2", "c9", "c15"].includes(x.id))
              .sort(
                (a, b) =>
                  ["c0", "c1", "c2", "c9", "c15"].indexOf(a.id) -
                  ["c0", "c1", "c2", "c9", "c15"].indexOf(b.id),
              )
              .map((r) =>
                sub(r.id).length ? (
                  drop(r.id, r.name, [r, ...sub(r.id)])
                ) : (
                  <button
                    key={r.id}
                    onClick={() => browse("All Products", r.id)}
                  >
                    {r.name}
                  </button>
                ),
              )}
            {drop("brands", "Brands", brands)}
            <button className="contact" onClick={() => show("Contact Us")}>
              <Headphones size={19} />
              Contact Us
            </button>
          </div>
        </nav>
        {menu === "mobile" && (
          <div className="popover mobileList">
            {["Categories", "Brands", "Wishlist"].map((a) => (
              <button key={a} onClick={() => browse(a)}>
                {a}
              </button>
            ))}
            {["Store Location", "Contact Us"].map((a) => (
              <button key={a} onClick={() => show(a)}>
                {a}
              </button>
            ))}
          </div>
        )}
      </header>
      <main className="wrap">
        {title ? (
          <>
            <button className="back" onClick={() => browse("")}>
              <ChevronLeft size={18} /> Back
            </button>
            <h1>{by(cat)?.name || by(brand)?.name || title}</h1>
            {title === "Categories" ? (
              groups(cats)
            ) : title === "Brands" ? (
              groups(brands, true)
            ) : (
              <>
                <div className="filters">
                  <SlidersHorizontal size={20} />
                  <select
                    aria-label="Category"
                    value={cat}
                    onChange={(e) => C(e.target.value)}
                  >
                    <option value="">All categories</option>
                    {cats.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Brand"
                    value={brand}
                    onChange={(e) => B(e.target.value)}
                  >
                    <option value="">All brands</option>
                    {brands.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    placeholder="Max ₹"
                    value={max}
                    onChange={(e) => M(e.target.value)}
                  />
                  <select
                    aria-label="Availability"
                    value={stock}
                    onChange={(e) => A(e.target.value)}
                  >
                    <option value="">Availability</option>
                    {Array.from(new Set(prods.map(availability))).map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort"
                    value={sort}
                    onChange={(e) => S(e.target.value)}
                  >
                    <option value="">Sort by</option>
                    <option>Latest</option>
                    <option>Low to high</option>
                    <option>High to low</option>
                  </select>
                  <button onClick={() => browse()}>Reset</button>
                </div>
                {filtered.length ? (
                  cards(filtered)
                ) : (
                  <div className="box center">
                    <h3>
                      {title === "Wishlist"
                        ? "No saved products here"
                        : "No matching products"}
                    </h3>
                    <p>Contact us for product availability and pricing.</p>
                    <button
                      className="primary"
                      onClick={() =>
                        show("Enquire Now", {
                          name: by(cat)?.name || by(brand)?.name || query,
                          id: "",
                          version: 0,
                          kind: "Interest",
                        })
                      }
                    >
                      Enquire Now
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        ) : p && shown ? (
          <>
            <a className="back" href="/">
              <ChevronLeft size={18} />
              Home
            </a>
            <div className="detail box">
              <div className="relative">
                {heart(p)}
                <div className="large">
                  <Picture p={{ ...p, image: photo || p.image }} load />
                </div>
                <div className="tabs">
                  {[p.image, ...(p.gallery || "").split("\n")]
                    .filter(Boolean)
                    .map((a, i) => (
                      <button key={i} onClick={() => image(a)}>
                        <img src={a} alt={"View " + (i + 1)} />
                      </button>
                    ))}
                </div>
              </div>
              <div>
                <small>
                  {by(p.brand)?.name} / {by(p.category)?.name}
                </small>
                <h1>{p.name}</h1>
                <p>{p.summary}</p>
                {cost(p, Number(v[1]) || val(p))}
                <p>{availability(shown)}</p>
                <div className="tabs">
                  {variants.map(([name], i) => (
                    <button
                      key={i}
                      className={variant === i ? "selected" : ""}
                      onClick={() => pick(i)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <button
                  className="primary"
                  onClick={() => show("Enquire Now", shown)}
                >
                  <MessageCircle size={18} />
                  Enquire Now
                </button>
                {contacts(shown)}
                <p>{p.description}</p>
                {"model colors ram storage display processor camera battery capacity energyRating tonnage resolution graphics operatingSystem warranty specifications"
                  .split(" ")
                  .map(
                    (k) =>
                      p[k] && (
                        <p key={k}>
                          <b>{label(k)}: </b>
                          {p[k]}
                        </p>
                      ),
                  )}
              </div>
            </div>
            {heading("Related Products")}
            {cards(
              prods
                .filter((x) => x.id !== p.id && x.category === p.category)
                .slice(0, 4),
            )}
          </>
        ) : (
          <>
            {hero && (
              <div
                className={
                  "hero " + (hero.image?.startsWith("/2-") ? "split" : "")
                }
                onMouseEnter={() => pause(true)}
                onMouseLeave={() => pause(false)}
              >
                {hero.image && <Picture p={hero} load />}
                <div className="copy" key={hero.id}>
                  <div className="eyebrow">{hero.eyebrow}</div>
                  <h1>{hero.name}</h1>
                  <div className="sub">
                    {hero.summary}
                    {hero.id === "hero" && (
                      <Sparkles fill="white" strokeWidth={1} size={23} />
                    )}
                  </div>
                  <div className="actions">
                    {bannerAction(hero)}
                    <button
                      className="outline"
                      onClick={() => show("Enquire Now", by(hero.product))}
                    >
                      <MessageCircle size={18} />
                      Enquire Now
                    </button>
                  </div>
                </div>
                {banners.length > 1 && (
                  <>
                    <button
                      className="prev"
                      aria-label="Previous banner"
                      onClick={() =>
                        slide((index + banners.length - 1) % banners.length)
                      }
                    >
                      <ChevronLeft />
                    </button>
                    <button
                      className="next"
                      aria-label="Next banner"
                      onClick={() => slide((index + 1) % banners.length)}
                    >
                      <ChevronRight />
                    </button>
                    <div className="dots">
                      {banners.map((r, i) => (
                        <button
                          key={i}
                          aria-label={"Banner " + (i + 1)}
                          className={i === index ? "on" : ""}
                          onClick={() => slide(i)}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
            {get("Homepage").map(section)}
          </>
        )}
      </main>
      <footer>
        <div className="wrap columns">
          <div>
            <h3>{biz.name}</h3>
            {location}
          </div>
          <div>
            <h3>Get in touch</h3>
            {contacts()}
            <button onClick={() => show("Contact Us")}>
              Contact Us <ArrowUpRight size={17} />
            </button>
          </div>
          <div>
            <h3>Quick links</h3>
            {["Categories", "Brands", "Wishlist"].map((t) => (
              <button key={t} onClick={() => browse(t)}>
                {t}
              </button>
            ))}
            {["privacy", "terms"].map(
              (k) =>
                s[k] && (
                  <button key={k} onClick={() => show(k)}>
                    {label(k)}
                  </button>
                ),
            )}
            {["instagram", "youtube", "facebook", "social"].map(
              (k) =>
                biz[k] && (
                  <a key={k} href={biz[k]}>
                    {label(k)}
                  </a>
                ),
            )}
            <a href="/admin">Admin</a>
          </div>
        </div>
        <div className="wrap">{s.footer || "© " + biz.name}</div>
      </footer>
      <dialog
        ref={dialog}
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === dialog.current) open("");
        }}
      >
        <div className="dialog">
          <button className="close" aria-label="Close" onClick={() => open("")}>
            <X />
          </button>
          <h2>{modal && modal[0].toUpperCase() + modal.slice(1)}</h2>
          {modal === "Store Location" ? (
            location
          ) : modal === "Call Us" ? (
            contacts()
          ) : modal === "privacy" || modal === "terms" ? (
            <p>{s[modal]}</p>
          ) : (
            modal && (
              <>
                {contacts(current)}
                <ContactForm
                  key={modal}
                  p={current}
                  initial={
                    current
                      ? "Product enquiry"
                      : modal === "Callback"
                        ? "Callback"
                        : "Contact"
                  }
                />
              </>
            )
          )}
          {modal === "Call Us" && (
            <button className="primary" onClick={() => show("Callback")}>
              Request a callback
            </button>
          )}
        </div>
      </dialog>
    </div>
  );
}
