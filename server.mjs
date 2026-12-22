import { priceFor } from "./price.mjs";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, timingSafeEqual, createHash, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { readFileSync, mkdirSync, createReadStream, statSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const dist = resolve(root, "dist");
const galleryOrigins = new Map();
const archive = JSON.parse(readFileSync(join(root, "earrings.json"), "utf8"));
for (const [slug, groups] of Object.entries(archive)) {
  Object.values(groups).forEach((set, j) =>
    set.forEach((url, k) => {
      if (!url.startsWith("https://cdn.shopify.com/s/files/1/0610/9472/3750/"))
        throw Error("Unexpected gallery source");
      galleryOrigins.set("/gallery/" + slug + "-" + j + "-" + k, url);
    }),
  );
}
const products = JSON.parse(readFileSync(join(root, "catalog.json"), "utf8"));
const dir = process.env.DATA_DIR || "/data";
mkdirSync(dir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(join(dir, "orvella.sqlite"));
db.exec(`
  PRAGMA journal_mode=WAL;
  PRAGMA busy_timeout=3000;
  CREATE TABLE IF NOT EXISTS orders(
    number TEXT PRIMARY KEY, email TEXT NOT NULL, customer TEXT NOT NULL,
    details TEXT NOT NULL, status TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS inventory(
    slug TEXT PRIMARY KEY, price REAL, available INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS accounts(
    id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt BLOB NOT NULL, verifier BLOB NOT NULL);
  CREATE TABLE IF NOT EXISTS customer_sessions(
    token BLOB PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL);
`);
if (
  !db
    .prepare("PRAGMA table_info(orders)")
    .all()
    .some((col) => col.name === "account_id")
) {
  db.exec(
    "ALTER TABLE orders ADD COLUMN account_id INTEGER REFERENCES accounts(id)",
  );
}
db.exec("CREATE INDEX IF NOT EXISTS orders_owner ON orders(account_id)");
const statuses = [
  "Requested",
  "Confirmed",
  "Preparing",
  "Shipped",
  "Delivered",
  "Cancelled",
];
const password = process.env.ADMIN_PASSWORD || "";
const secure =
  process.env.NODE_ENV === "production" || process.env.SECURE_COOKIE === "true";
const sessions = new Map();
const limits = new Map();
setInterval(() => {
  for (const [key, v] of limits) if (Date.now() >= v.end) limits.delete(key);
  for (const [key, end] of sessions)
    if (Date.now() >= end) sessions.delete(key);
}, 60000).unref();

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}
function check(value, message) {
  if (!value) fail(400, message);
}
function limit(req, path, max) {
  const ip =
    process.env.TRUST_PROXY === "true"
      ? req.headers["x-forwarded-for"]?.split(",").at(-1).trim() ||
        req.socket.remoteAddress
      : req.socket.remoteAddress;
  const key = path + ip;
  let record = limits.get(key);
  if (!record || Date.now() >= record.end) {
    record = { count: 0, end: Date.now() + 600000 };
    limits.set(key, record);
  }
  if (++record.count > max)
    fail(429, "Too many attempts. Try again in 10 minutes.");
}
function catalog() {
  const overrides = new Map(
    db
      .prepare("SELECT * FROM inventory")
      .all()
      .map((row) => [row.slug, row]),
  );
  return products.map((p) => {
    const row = overrides.get(p.slug);
    return {
      ...p,
      price: row ? row.price : p.price,
      available: row ? !!row.available : p.available !== false,
    };
  });
}
function field(body, key, max) {
  const val = body[key];
  check(
    typeof val === "string" && val.trim() && val.length <= max,
    "Check your " + key + ".",
  );
  return val.trim();
}
function emailOf(body) {
  const email = field(body, "email", 254).toLowerCase();
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Enter a valid email.");
  return email;
}
function requestOrder(body, owner) {
  const email = emailOf(body);
  const customer = {
    name: field(body, "name", 120),
    phone: field(body, "phone", 30),
    address: field(body, "address", 500),
    city: field(body, "city", 120),
    state: field(body, "state", 120),
    pincode: field(body, "pincode", 6),
  };
  check(
    /^(?:\+?91)?\d{10}$/.test(customer.phone.replace(/[\s()-]/g, "")),
    "Enter a 10-digit phone number.",
  );
  check(/^\d{6}$/.test(customer.pincode), "Enter a 6-digit PIN code.");
  check(
    Array.isArray(body.items) && body.items.length && body.items.length <= 100,
    "Select 1–100 items.",
  );
  const current = new Map(catalog().map((p) => [p.slug, p]));
  const items = body.items.map((item) => {
    const p = current.get(item?.slug);
    if (!p?.available || item.price !== priceFor(p, item.option))
      fail(
        409,
        "Price or availability changed. Refresh your bag and try again.",
      );
    const quantity = item.quantity,
      option = item.option ?? "";
    check(
      Number.isInteger(quantity) && quantity > 0 && quantity <= 20,
      "Choose 1–20 per item.",
    );
    check(
      p.options?.length ? p.options.includes(option) : option === "",
      "Check your selection for " + p.name + ".",
    );
    return {
      slug: p.slug,
      name: p.name,
      option,
      quantity,
      price: priceFor(p, option),
    };
  });
  const total = items.some((i) => i.price == null)
    ? null
    : items.reduce((n, i) => n + Math.round(i.price * 100) * i.quantity, 0) /
      100;
  const number = "ORV-" + randomBytes(8).toString("hex").toUpperCase();
  const details = { number, createdAt: new Date().toISOString(), items, total };
  db.prepare(
    "INSERT INTO orders(number,email,customer,details,status,account_id) VALUES(?,?,?,?,?,?)",
  ).run(
    number,
    email,
    JSON.stringify(customer),
    JSON.stringify(details),
    statuses[0],
    owner?.id ?? null,
  );
  return { ...details, status: statuses[0] };
}
async function readBody(req) {
  if (req.headers["content-type"]?.split(";")[0].trim() !== "application/json")
    fail(415, "Expected JSON.");
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    if ((length += chunk.length) > 65536) fail(413, "Request too large.");
    chunks.push(chunk);
  }
  let data;
  try {
    data = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    fail(400, "Invalid JSON.");
  }
  check(
    data && typeof data === "object" && !Array.isArray(data),
    "Invalid request.",
  );
  return data;
}
const digest = (value) => createHash("sha256").update(value).digest();
const derive = promisify(scrypt);
let activeDerivations = 0;
function ownerOf(key) {
  if (!key) return null;
  return db
    .prepare(
      `SELECT accounts.id,accounts.email FROM customer_sessions
    JOIN accounts ON account_id=accounts.id WHERE token=? AND expires>?`,
    )
    .get(digest(key), Date.now());
}
function history(owner) {
  if (!owner) return { email: null, orders: [] };
  const orders = db
    .prepare(
      "SELECT details,status FROM orders WHERE account_id=? ORDER BY rowid DESC",
    )
    .all(owner.id)
    .map((row) => ({ ...JSON.parse(row.details), status: row.status }));
  return { email: owner.email, orders };
}
async function customerAuth(req, res, path, body, key) {
  const cookie = (value, age) =>
    res.setHeader(
      "Set-Cookie",
      "orv_customer=" +
        value +
        "; Path=/api; HttpOnly; SameSite=Strict; Max-Age=" +
        age +
        (secure ? "; Secure" : ""),
    );
  const revoke = () => {
    if (key)
      db.prepare("DELETE FROM customer_sessions WHERE token=?").run(
        digest(key),
      );
  };
  if (path === "/api/account/logout") {
    revoke();
    cookie("", 0);
    return history(null);
  }
  const register = path === "/api/account/register";
  if (!register && path !== "/api/account/login") fail(404, "Unknown route.");
  limit(req, path, 20);
  const email = emailOf(body);
  limit(req, path + ":" + digest(email).toString("hex"), 8);
  check(
    typeof body.password === "string" &&
      body.password.length >= 12 &&
      body.password.length <= 128,
    "Use a password of 12 to 128 characters.",
  );
  if (activeDerivations >= 2) fail(503, "Please try again in a moment.");
  let owner = db.prepare("SELECT * FROM accounts WHERE email=?").get(email);
  const salt = owner?.salt ?? randomBytes(16);
  let verifier;
  activeDerivations++;
  try {
    verifier = await derive(body.password, salt, 32, {
      N: 32768,
      r: 8,
      p: 3,
      maxmem: 64 * 1024 * 1024,
    });
  } finally {
    activeDerivations--;
  }
  if (register) {
    const result = db
      .prepare(
        "INSERT OR IGNORE INTO accounts(email,salt,verifier) VALUES(?,?,?)",
      )
      .run(email, salt, verifier);
    if (!result.changes)
      fail(409, "Could not create this account. Try signing in.");
    owner = { id: result.lastInsertRowid, email };
  } else if (!owner || !timingSafeEqual(owner.verifier, verifier)) {
    fail(401, "Check your email and password.");
  }
  revoke();
  db.prepare("DELETE FROM customer_sessions WHERE expires<=?").run(Date.now());
  const token = randomBytes(32).toString("hex");
  const age = 86400;
  db.prepare("INSERT INTO customer_sessions VALUES(?,?,?)").run(
    digest(token),
    owner.id,
    Date.now() + age * 1000,
  );
  cookie(token, age);
  return history(owner);
}
async function api(req, res, path) {
  const post = req.method === "POST";
  if (!post && req.method !== "GET") fail(405, "Method unavailable.");
  if (post && req.headers["sec-fetch-site"] === "cross-site")
    fail(403, "Cross-site request blocked.");
  if (path === "/api/catalog" && !post) return catalog();
  if (path === "/api/health" && !post) return { ok: true };
  const body = post ? await readBody(req) : {};
  const customerKey = req.headers.cookie?.match(
    /(?:^|;\s*)orv_customer=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  if (!post && path === "/api/account") return history(ownerOf(customerKey));
  if (post && path.startsWith("/api/account/"))
    return customerAuth(req, res, path, body, customerKey);
  if (post && path === "/api/orders") {
    limit(req, path, 30);
    return requestOrder(body, ownerOf(customerKey));
  }
  if (post && path === "/api/track") {
    limit(req, path, 90);
    const order = db
      .prepare("SELECT details,status FROM orders WHERE number=? AND email=?")
      .get(field(body, "number", 50).toUpperCase(), emailOf(body));
    if (!order)
      fail(404, "No matching order. Check your order number and email.");
    return { ...JSON.parse(order.details), status: order.status };
  }
  const token = req.headers.cookie?.match(
    /(?:^|;\s*)orv_session=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  const cookie = (value, age) =>
    res.setHeader(
      "Set-Cookie",
      "orv_session=" +
        value +
        "; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=" +
        age +
        (secure ? "; Secure" : ""),
    );
  if (post && path === "/api/admin/login") {
    limit(req, path, 10);
    if (password.trim().length < 12)
      fail(503, "Set ADMIN_PASSWORD to at least 12 characters on the server.");
    if (
      typeof body.password !== "string" ||
      !timingSafeEqual(digest(body.password), digest(password))
    )
      fail(401, "Incorrect password.");
    const key = randomBytes(32).toString("hex");
    sessions.delete(token);
    sessions.set(key, Date.now() + 28800000);
    cookie(key, 28800);
    return { ok: true };
  }
  if (path.startsWith("/api/admin") && !(sessions.get(token) > Date.now()))
    fail(401, "Sign in to continue.");
  if (post && path === "/api/admin/logout") {
    sessions.delete(token);
    cookie("", 0);
    return { ok: true };
  }
  if (!post && path === "/api/admin") {
    const orders = db
      .prepare("SELECT * FROM orders ORDER BY rowid DESC")
      .all()
      .map((row) => ({
        ...JSON.parse(row.details),
        ...JSON.parse(row.customer),
        email: row.email,
        status: row.status,
      }));
    return { orders, statuses, products: catalog() };
  }
  if (post && path === "/api/admin/status") {
    check(statuses.includes(body.status), "Invalid status.");
    check(
      db
        .prepare("UPDATE orders SET status=? WHERE number=?")
        .run(body.status, field(body, "number", 50)).changes,
      "Unknown order.",
    );
    return { ok: true };
  }
  if (post && path === "/api/admin/product") {
    const { slug, price, available } = body;
    check(
      products.some((p) => p.slug === slug) && typeof available === "boolean",
      "Invalid product.",
    );
    check(
      price === null ||
        (Number.isFinite(price) &&
          price > 0 &&
          price <= 1e9 &&
          Math.round(price * 100) / 100 === price),
      "Invalid price.",
    );
    db.prepare("INSERT OR REPLACE INTO inventory VALUES(?,?,?)").run(
      slug,
      price,
      Number(available),
    );
    return { ok: true };
  }
  fail(404, "Unknown route.");
}

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".json": "application/json",
  ".txt": "text/plain",
  ".xml": "application/xml",
  ".webmanifest": "application/manifest+json",
};
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    if (path.startsWith("/api/"))
      return res.end(JSON.stringify(await api(req, res, path)));
    if (!["GET", "HEAD"].includes(req.method)) fail(405, "Method unavailable.");
    if (path.startsWith("/gallery/")) {
      const base = path.replace(/\.(jpg|webp|png)$/, "");
      const origin = galleryOrigins.get(base);
      if (!origin) fail(404, "Image not found");
      const ext = extname(new URL(origin).pathname);
      const full = base + ext;
      if (path !== full && path !== base + ".webp") fail(404, "Unknown format");
      const mediaDir = join(root, "gallery");
      const thumb = join(mediaDir, path.slice(9));
      const local = statSync(thumb, { throwIfNoEntry: false })?.isFile()
        ? thumb
        : join(mediaDir, full.slice(9));
      const stat = statSync(local, { throwIfNoEntry: false });
      if (!stat) {
        res.writeHead(302, { Location: origin });
        return res.end();
      }
      res.writeHead(200, {
        // A few upstream .png paths return original JPEG bytes.
        "Content-Type":
          extname(local) === ".png" &&
          readFileSync(local).readUInt16BE(0) === 0xffd8
            ? "image/jpeg"
            : types[extname(local)],
        "Content-Length": stat.size,
        "Cache-Control": "public, max-age=86400",
      });
      return createReadStream(local)
        .on("error", () => res.destroy())
        .pipe(res);
    }
    let file = resolve(dist, "." + decodeURIComponent(path));
    if (file !== dist && !file.startsWith(dist + "/")) fail(404, "Not found.");
    if (path === "/admin" || path === "/admin/") {
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'none'; connect-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      );
      file = join(root, "admin.html");
    } else if (!statSync(file, { throwIfNoEntry: false })?.isFile()) {
      if (extname(file)) fail(404, "Not found.");
      file = join(dist, "index.html");
    } else res.setHeader("Cache-Control", "public, max-age=300");
    const stat = statSync(file);
    res.setHeader(
      "Content-Type",
      types[extname(file).toLowerCase()] || "application/octet-stream",
    );
    res.setHeader("Content-Length", stat.size);
    createReadStream(file)
      .on("error", () => res.destroy())
      .pipe(res);
  } catch (err) {
    res.statusCode = err.status || 500;
    if (!err.status) console.error(err.code || err.name);
    res.end(
      JSON.stringify({
        error: err.status ? err.message : "Server error. Please try again.",
      }),
    );
  }
}).listen(Number(process.env.PORT || 3000), process.env.HOST || "0.0.0.0");
