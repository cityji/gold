import extras from "./silver-photos.json";
import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Menu,
  X,
  Heart,
  UserRound,
  ShoppingBag,
  Search,
  ArrowLeft,
  ArrowRight,
  Gift,
  Truck,
  ShieldCheck,
  PackageCheck,
  ChevronDown,
  ArrowUpRight,
} from "lucide-react";
import "@fontsource/jost/latin-400.css";
import "@fontsource/jost/latin-500.css";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "./style.css";
import { ProductPage, CartDrawer, TrackPage, WishlistPage } from "./Shopping";
import Account from "./Account";
import "./campaign.css";
import featured from "./featured.json";
const classic =
  new URLSearchParams(location.search).get("layout") === "earlier";
if (classic) document.documentElement.classList.add("classic");
import counts from "./views.json";
const cats = [
  "Necklaces",
  "Earrings",
  "Rings",
  "Bracelets",
  "Bangles",
  "Anklets",
  "Pendants",
  "German Silver",
  "Invisible Chain",
  "Peacock Collection",
  "Women’s Earrings",
];
const menu = [
  "Necklaces",
  "Earrings",
  "Rings",
  "Bracelets",
  "New Arrivals",
  "All Collections",
  "German Silver",
  "Invisible Chain",
  "Peacock Collection",
  "Women’s Earrings",
  "Bangles",
  "Anklets",
];
const route = (s) =>
  s === "All Collections"
    ? "/shop"
    : "/shop/" + s.toLowerCase().replaceAll("’", "").replaceAll(" ", "-");
const money = (n) =>
  n == null
    ? "Price on request"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
      }).format(n);
const images = (p, option = p.options[0]) => {
  if (p.photoSets) {
    const idx = Math.max(0, p.options.indexOf(option));
    return p.photoSets[idx].map(
      (ext, k) => "/gallery/" + p.slug + "-" + idx + "-" + k + "." + ext,
    );
  }
  return (
    extras[p.slug] ||
    Array.from(
      { length: counts[p.slug] || 3 },
      (_, i) => "/products/" + p.slug + "-" + i + ".webp",
    )
  );
};
const preview = (p, i = 0) => {
  const imgs = images(p);
  if (p.photoSets)
    return imgs[p.cover ? 1 - i : i].replace(/\.(jpg|png)$/, ".webp");
  return imgs[i && p.stylingView ? p.stylingView : i] || imgs[0];
};
function saved(key) {
  const [v, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {}
  }, [v]);
  return [v, set];
}
function Link({ to, children, ...props }) {
  return (
    <a href={to} {...props}>
      {children}
    </a>
  );
}
const newArrivals = (products) =>
  products.filter((p) => p.photoSets && p.available).slice(0, 24);
const portraits = [
  ["vy-7773230432422", "Pearls in", "bloom", "Nazakat pearl hoops", "#58132a"],
  ["vy-15856115974310", "A touch of", "green", "Meher Taj danglers", "#103d34"],
  ["vy-7465738207398", "Shades of", "blue", "Bagh E Fiza jhumkas", "#142a49"],
];
function Campaign({ products }) {
  const [index, setIndex] = useState(0);
  const slides = portraits
    .map(([slug, ...copy]) => [
      products.find((p) => p.slug === slug && p.available),
      ...copy,
    ])
    .filter(([p]) => p);
  if (!slides.length) return null;
  const current = index % slides.length;
  const [p, title, accent, label, color] = slides[current];
  return (
    <section
      className="campaign"
      aria-label="Featured earrings"
      style={{ backgroundColor: color }}
    >
      <div className="story">
        <small>The earring collection</small>
        <h1 key={p.slug}>
          {title} <i>{accent}</i>
        </h1>
        <Link to={route("New Arrivals")}>Shop new arrivals　↗</Link>
        {slides.length > 1 && (
          <div className="turn">
            <button
              aria-label="Previous portrait"
              onClick={() =>
                setIndex((current + slides.length - 1) % slides.length)
              }
            >
              ←
            </button>
            <span>
              0{current + 1}　/　0{slides.length}
            </span>
            <button
              aria-label="Next portrait"
              onClick={() => setIndex((current + 1) % slides.length)}
            >
              →
            </button>
          </div>
        )}
      </div>
      <Link className="portrait" to={"/product/" + p.slug} aria-live="polite">
        <img
          key={p.slug}
          src={images(p)[1]}
          alt={p.name}
          fetchPriority="high"
        />
        <span>
          {label}　·　{money(p.price).replace(".00", "")}　↗
        </span>
      </Link>
    </section>
  );
}
function Home({ products, Card }) {
  const rail = useRef();
  const look = [
    "Rings",
    "Earrings",
    "Necklaces",
    "Bangles",
    "Bracelets",
    "Anklets",
  ];
  const looks = (
    <section className={classic ? "shell looks reveal" : "looks reveal"}>
      <div>
        <small>How to wear it</small>
        <button
          aria-label="Previous look"
          onClick={() =>
            rail.current.scrollBy({
              left: -rail.current.clientWidth / 2,
              behavior: "smooth",
            })
          }
        >
          <ArrowLeft />
        </button>
        <button
          aria-label="Next look"
          onClick={() =>
            rail.current.scrollBy({
              left: rail.current.clientWidth / 2,
              behavior: "smooth",
            })
          }
        >
          <ArrowRight />
        </button>
      </div>
      <div ref={rail}>
        {look.map((s, i) => (
          <Link key={s} to={route(s)}>
            <img
              loading="lazy"
              src={
                i < 4
                  ? "/images/look" + i + ".webp"
                  : i === 4
                    ? classic
                      ? "/images/hero.webp"
                      : "/products/north-star-bracelet-3.webp"
                    : "/products/night-sky-anklet-0.webp"
              }
              alt=""
            />
            <span>
              {s} <ArrowUpRight size={16} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
  const category = (
    <section className={classic ? "category reveal" : "shell category reveal"}>
      <small>Curated offerings</small>
      <h2>Shop by category</h2>
      <div>
        {menu.map((s) => (
          <Link key={s} to={route(s)}>
            {s}
          </Link>
        ))}
      </div>
    </section>
  );
  return (
    <>
      {classic ? (
        <section className="hero">
          <img
            src="/images/hero.webp"
            alt="Model wearing stacked gold necklaces, gold hoops and a star pendant"
            fetchPriority="high"
          />
          <div>
            <small>The new collection</small>
            <h1>
              Timeless beauty.
              <br />
              <i>Always.</i>
            </h1>
            <Link className="outline" to="/shop">
              Discover collection
            </Link>
          </div>
        </section>
      ) : (
        <Campaign products={products} />
      )}
      <main className="shell">
        {classic ? (
          <>
            {category}
            <section className="centre reveal">
              <small>Current favourites ✦</small>
              <h2>The ORVELLA edit</h2>
              <div className="grid">
                {featured
                  .map((slug) => products.find((p) => p.slug === slug))
                  .filter(Boolean)
                  .map((p) => (
                    <Card key={p.slug} product={p} />
                  ))}
              </div>
              <Link to="/shop" className="outline more">
                See more
              </Link>
            </section>
          </>
        ) : (
          <>
            <section className="fresh">
              <div>
                <h2>New arrivals</h2>
                <Link to={route("New Arrivals")}>View all　↗</Link>
              </div>
              <div className="grid">
                {newArrivals(products)
                  .slice(0, 12)
                  .map((p) => (
                    <Card key={p.slug} product={p} />
                  ))}
              </div>
            </section>
            {looks}
          </>
        )}
        <section className="standard reveal">
          <small>The ORVELLA standard</small>
          <h2>Jewellery for every day</h2>
          <p>
            A ring that rarely leaves your hand. A chain you reach for before
            you leave the house. Our collection is built around the pieces that
            become part of your routine.
          </p>
          <i>Timeless beauty. Always.</i>
        </section>
      </main>
      <a className="boxes reveal" href="/gifts">
        <img
          loading="lazy"
          src="/images/gifts.webp"
          alt="An emerald ring in a velvet box and a gift in hand"
        />
      </a>
      <section className="shell gifting reveal">
        <img
          loading="lazy"
          src="/images/look0.webp"
          alt="A sculpted gold ring with denim"
        />
        <div>
          <small>The art of gifting</small>
          <h2>
            A little gold for <br />
            every occasion
          </h2>
          <p>
            Mark a milestone with a pendant, or pick a pair of earrings just
            because you thought of her.
          </p>
          <Link to="/gifts" className="outline">
            Explore gift guide
          </Link>
        </div>
      </section>
      {classic ? looks : category}
    </>
  );
}
function Shop({ products, path, Card }) {
  const [sort, S] = useState("Featured"),
    [limit, L] = useState(24),
    [max, M] = useState(""),
    [query, Q] = useState("");
  const tag = cats.concat("New Arrivals").find((c) => route(c) === path);
  let a = (tag === "New Arrivals" ? newArrivals(products) : products).filter(
    (p) =>
      (!tag ||
        tag === "New Arrivals" ||
        p.category === tag ||
        (tag === "Earrings" && p.photoSets)) &&
      (!max || p.price <= +max) &&
      (p.name + " " + p.description + " " + p.options.join(" "))
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (sort !== "Featured")
    a.sort((x, y) =>
      sort === "Name"
        ? x.name.localeCompare(y.name)
        : (x.price - y.price) * (sort === "Lowest price" ? 1 : -1),
    );
  return (
    <main className="shell shop">
      <small>ORVELLA Jewellery</small>
      <h1>{tag || "All collections"}</h1>
      <nav>
        {["All Collections", ...cats].map((c) => (
          <Link
            key={c}
            aria-current={route(c) === path ? "page" : undefined}
            to={route(c)}
          >
            {c}
          </Link>
        ))}
      </nav>
      {tag === "Women’s Earrings" && (
        <div className="facets" aria-label="Popular styles">
          {["Jhumka", "Stud", "Hoop", "Pearl", "Dangler", "Chandbali"].map(
            (t) => (
              <button
                key={t}
                aria-pressed={query === t}
                onClick={() => {
                  Q(t === query ? "" : t);
                  L(24);
                }}
              >
                {t}
              </button>
            ),
          )}
        </div>
      )}
      <div className="sort">
        <input
          aria-label="Search products"
          placeholder="Search pieces"
          value={query}
          onChange={(e) => Q(e.target.value)}
        />
        <span>{a.length} pieces</span>
        <select
          aria-label="Price filter"
          value={max}
          onChange={(e) => M(e.target.value)}
        >
          <option value="">All prices</option>
          {[500, 1000, 1500, 2500, 3500, 5000].map((n) => (
            <option key={n} value={n}>
              Up to ₹{n}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort products"
          value={sort}
          onChange={(e) => S(e.target.value)}
        >
          {["Featured", "Lowest price", "Highest price", "Name"].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </div>
      <div className="grid">
        {a.slice(0, limit).map((p) => (
          <Card key={p.slug} product={p} />
        ))}
      </div>
      {!a.length && <p>No pieces match. Try another name or price.</p>}
      {a.length > limit && (
        <button className="outline more" onClick={() => L(limit + 24)}>
          Show more
        </button>
      )}
    </main>
  );
}
const info = {
  "/gifts": [
    "The gift guide",
    [
      "For a new beginning",
      "Choose a pendant with a motif that means something to you both.",
      "Necklaces",
    ],
    [
      "For an everyday favourite",
      "Small hoops and simple studs pair easily with what she already wears.",
      "Earrings",
    ],
    [
      "When you know her size",
      "Pick a ring she can stack with an existing band.",
      "Rings",
    ],
  ],
  "/care": [
    "Jewellery care",
    [
      "Wear",
      "Put jewellery on after perfume and lotion. Remove it before sleeping, bathing, swimming or exercise.",
    ],
    ["Clean", "Wipe gently with a dry, soft cloth. Avoid abrasive cleaners."],
    [
      "Store",
      "Keep pieces dry and separate, with chain clasps fastened to prevent tangles.",
    ],
  ],
  "/help": [
    "Orders & delivery",
    [
      "Ordering",
      "Choose your pieces and send your request at checkout. No payment is collected online. We confirm availability, delivery costs and the final amount before payment.",
    ],
    [
      "Delivery and returns",
      "Shipping timing and return eligibility are confirmed with you before you agree to purchase. Reply to your order confirmation for help with an existing order.",
    ],
    [
      "Tracking",
      "Use your order number and checkout email on the Track order page.",
    ],
  ],
  "/privacy": [
    "Privacy",
    [
      "Order details",
      "Your name, contact information and address are saved on our order server to handle your request, confirm delivery and provide tracking.",
    ],
    [
      "On this device",
      "Your bag and wishlist are stored in this browser. Sign-in uses a session cookie. You can clear local website data in your browser settings.",
    ],
  ],
};
function Info({ path }) {
  let [name, ...rows] = info[path] || [
    "Page not found",
    ["Return home", "The address may have changed.", "All Collections"],
  ];
  return (
    <main className="info shell">
      <h1>{name}</h1>
      {rows.map(([title, desc, cat]) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{desc}</p>
          {cat && (
            <a className="outline" href={route(cat)}>
              Shop {cat}
            </a>
          )}
        </section>
      ))}
    </main>
  );
}
function Footer() {
  return (
    <footer>
      <div className="perks shell">
        {[
          [Gift, "Gift guide", "/gifts"],
          [Truck, "Delivery information", "/help"],
          [PackageCheck, "Track order", "/track-order"],
          [ShieldCheck, "Jewellery care", "/care"],
        ].map(([Icon, label, url]) => (
          <a key={url} href={url}>
            <Icon />
            {label}
          </a>
        ))}
      </div>
      <div className="fbase">
        <div className="shell">
          <div>
            <a href="/">
              <img src="/images/full.png" alt="ORVELLA Jewellery" />
            </a>
            <p>Timeless beauty. Always.</p>
          </div>
          <div>
            <h3>Collections</h3>
            {cats.slice(0, 4).map((c) => (
              <a key={c} href={route(c)}>
                {c}
              </a>
            ))}
            <a href="/shop">Shop all</a>
          </div>
          <div>
            <h3>Client care</h3>
            <a href="/help">Orders & delivery</a>
            <a href="/track-order">Track order</a>
            <a href="/care">Jewellery care</a>
            <a href="/privacy">Privacy</a>
          </div>
          <div>
            <h3>My ORVELLA</h3>
            <a href="/account">My account</a>
            <a href="/wishlist">Wishlist</a>
            <a href="/gifts">Gift guide</a>
            <a href="/shop/new-arrivals">New arrivals</a>
          </div>
        </div>
        <div className="shell copyright">
          © {new Date().getFullYear()} ORVELLA Jewellery{" "}
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            Back to top ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
function App() {
  const [products, P] = useState([]),
    [path, R] = useState(location.pathname),
    [modal, D] = useState(""),
    [q, Q] = useState(""),
    [error, E] = useState(false),
    [cart, setCart] = saved("orv-bag"),
    [wishlist, W] = saved("orv-saved");
  const navigate = (url) => {
    if (location.pathname !== url) history.pushState({}, "", url);
    R(url);
    D("");
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((a) => {
        if (!Array.isArray(a)) throw Error();
        P(a);
      })
      .catch(() => E(true));
    function pop() {
      D("");
      R(location.pathname);
    }
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    const fn = (e) => {
      if (e.key === "Escape" && modal !== "cart") D("");
    };
    window.addEventListener("keydown", fn);
    if (modal && modal !== "cart") document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", fn);
      if (modal !== "cart") document.body.style.overflow = "";
    };
  }, [modal]);
  const product = products.find((p) => "/product/" + p.slug === path);
  useEffect(() => {
    document.title =
      path === "/"
        ? "ORVELLA Jewellery — Timeless Beauty. Always."
        : (product?.name || path.split("/").pop().replaceAll("-", " ")) +
          " | ORVELLA Jewellery";
    const ob = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("seen");
            ob.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px 60px 0px" },
    );
    document.querySelectorAll(".reveal").forEach((el) => ob.observe(el));
    return () => ob.disconnect();
  }, [path, products]);
  const toggle = (slug) =>
    W((a) => (a.includes(slug) ? a.filter((s) => s !== slug) : a.concat(slug)));
  function add(p, option, qty) {
    const match = (x) => x.slug === p.slug && x.option === option;
    setCart((old) =>
      old.some(match)
        ? old.map((x) =>
            match(x) ? { ...x, qty: Math.min(20, x.qty + qty) } : x,
          )
        : old.concat({ slug: p.slug, option, qty }),
    );
    D("cart");
  }
  function Card({ product: p }) {
    let liked = wishlist.includes(p.slug);
    return (
      <article className="item">
        <button
          aria-label={"Save " + p.name}
          aria-pressed={liked}
          onClick={() => toggle(p.slug)}
        >
          <Heart fill={liked ? "currentColor" : "none"} size={16} />
        </button>
        <a href={"/product/" + p.slug}>
          <div>
            <img loading="lazy" src={preview(p)} alt={p.name} />
            <img loading="lazy" src={preview(p, 1)} alt="" />
          </div>
          <section>
            <small>{p.category}</small>
            <strong>{p.name}</strong>
            <span>
              {p.available
                ? (p.optionPrices &&
                  new Set(Object.values(p.optionPrices)).size > 1
                    ? "From "
                    : "") + money(p.price)
                : "Unavailable"}
            </span>
            {p.options.length > 1 &&
              !p.options[0].startsWith("Size") &&
              !p.photoSets && (
                <div className="dots">
                  {[...new Set(p.options.map((v) => v.split(" / ")[0]))]
                    .slice(0, 6)
                    .map((s) => (
                      <i
                        key={s}
                        title={s}
                        style={{
                          background:
                            {
                              gold: "#d6af66",
                              silver: "#ddd",
                              clear: "#fff",
                              green: "#718672",
                              pink: "#f5b7c5",
                              white: "#fff",
                              rose: "#e3b9a2",
                            }[s.toLowerCase()] || s,
                        }}
                      />
                    ))}
                </div>
              )}
          </section>
        </a>
      </article>
    );
  }
  const props = {
    products,
    product,
    cart,
    setCart,
    add,
    toggle,
    wishlist,
    images,
    Card,
    navigate,
    money,
    closeCart: () => D(""),
  };
  const count = cart.reduce((s, x) => s + x.qty, 0);
  return (
    <div
      onClick={(e) => {
        let a = e.target.closest("a");
        if (
          a &&
          a.origin === location.origin &&
          !e.metaKey &&
          !e.ctrlKey &&
          !e.shiftKey &&
          !a.target
        ) {
          e.preventDefault();
          navigate(a.pathname);
        }
      }}
    >
      <div className="notice">
        <a href="/shop/new-arrivals">Discover new arrivals</a>
        <a href="/gifts">Explore the gift guide</a>
      </div>
      <header>
        <div className="shell">
          <button className="hamb" aria-label="Menu" onClick={() => D("menu")}>
            <Menu />
          </button>
          <nav>
            <a href="/">Home</a>
            <a href="/wishlist">
              Wishlist{wishlist.length ? " (" + wishlist.length + ")" : ""}
            </a>
            <a href="/shop/rings">Rings</a>
            <div className="drop">
              <a href="/shop">
                Shop <ChevronDown size={11} />
              </a>
              <section>
                {cats.map((c) => (
                  <a key={c} href={route(c)}>
                    {c}
                  </a>
                ))}
              </section>
            </div>
            <a href="/track-order">Track order</a>
          </nav>
          <a className="brand" href="/">
            <img src="/images/signature.png" alt="ORVELLA Jewellery" />
          </a>
          <div className="actions">
            <button
              aria-label="Search"
              onClick={() => {
                Q("");
                D("search");
              }}
            >
              <Search />
            </button>
            <a href="/account" aria-label="My account">
              <UserRound />
            </a>
            <button aria-label="Bag" onClick={() => D("cart")}>
              <ShoppingBag />
              <b>{count}</b>
            </button>
          </div>
        </div>
      </header>
      {error ? (
        <div className="info">
          <p>Couldn’t load the collection.</p>
          <button className="outline" onClick={() => location.reload()}>
            Retry
          </button>
        </div>
      ) : !products.length ? (
        <div className="loading">
          <img src="/images/seal.png" alt="Loading collection" />
        </div>
      ) : path === "/" ? (
        <Home {...props} />
      ) : path.startsWith("/shop") ? (
        <Shop key={path} path={path} {...props} />
      ) : product ? (
        <ProductPage {...props} />
      ) : path === "/track-order" ? (
        <TrackPage {...props} />
      ) : path === "/account" ? (
        <Account {...props} />
      ) : path === "/wishlist" ? (
        <WishlistPage {...props} />
      ) : (
        <Info path={path} />
      )}
      <Footer />
      {modal === "cart" && <CartDrawer {...props} />}
      {["search", "menu"].includes(modal) && (
        <div
          className="veil"
          onClick={(e) => e.target === e.currentTarget && D("")}
        >
          <aside role="dialog" aria-modal="true" aria-label={modal}>
            <button aria-label="Close" onClick={() => D("")}>
              <X />
            </button>
            {modal === "menu" ? (
              <>
                <img src="/images/signature.png" alt="ORVELLA" />
                <a href="/">Home</a>
                <a href="/shop">Shop all</a>
                {cats.map((c) => (
                  <a href={route(c)} key={c}>
                    {c}
                  </a>
                ))}
                <a href="/wishlist">Wishlist</a>
                <a href="/account">Account</a>
                <a href="/track-order">Track order</a>
              </>
            ) : (
              <>
                <h2>Search collection</h2>
                <input
                  autoFocus
                  type="search"
                  aria-label="Search jewellery"
                  placeholder="Name, category or detail"
                  value={q}
                  onChange={(e) => Q(e.target.value)}
                />
                {products
                  .filter((p) =>
                    (p.name + " " + p.category + " " + p.description)
                      .toLowerCase()
                      .includes(q.trim().toLowerCase()),
                  )
                  .slice(0, 50)
                  .map((p) => (
                    <a
                      className="result"
                      key={p.slug}
                      href={"/product/" + p.slug}
                    >
                      <img src={preview(p)} loading="lazy" alt="" />
                      {p.name}
                      <span>{money(p.price)}</span>
                    </a>
                  ))}
                <p className="empty">No matching pieces</p>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
