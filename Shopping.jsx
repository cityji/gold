import { priceFor } from "./price.mjs";
import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
  ZoomIn,
} from "lucide-react";
import "./Shopping.css";

function Modal({ label, close, children, zoom = false, onKeyDown }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      className={zoom ? "ov-light" : "ov-cart"}
      aria-label={label}
      ref={ref}
      onKeyDown={onKeyDown}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="ov-inside">{children}</div>
    </dialog>
  );
}

function DetailPhoto({ src, alt }) {
  const [focus, setFocus] = useState(null);
  function point(e) {
    const box = e.currentTarget.getBoundingClientRect();
    if (!e.detail && e.type === "click") return "50% 50%";
    return (
      ((e.clientX - box.left) / box.width) * 100 +
      "% " +
      ((e.clientY - box.top) / box.height) * 100 +
      "%"
    );
  }
  return (
    <button
      className="ov-detail"
      aria-label={focus ? "Zoom out" : "Zoom in"}
      aria-pressed={!!focus}
      onClick={(e) => setFocus(focus ? null : point(e))}
      onPointerMove={(e) => {
        if (focus) setFocus(point(e));
      }}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        style={{ transformOrigin: focus || "center" }}
      />
    </button>
  );
}

function Gallery({ photos, name }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const move = (step) =>
    setIndex((old) => (old + step + photos.length) % photos.length);
  const touch = useRef(null);
  const thumbs = useRef(null);
  useEffect(() => {
    const track = thumbs.current,
      thumb = track?.children[index];
    if (!thumb) return;
    if (track.scrollWidth > track.clientWidth)
      track.scrollLeft =
        thumb.offsetLeft - (track.clientWidth - thumb.clientWidth) / 2;
    if (track.scrollHeight > track.clientHeight)
      track.scrollTop =
        thumb.offsetTop - (track.clientHeight - thumb.clientHeight) / 2;
  }, [index]);
  const alt = name + ", view " + (index + 1);
  const arrows = photos.length > 1 && (
    <>
      <button
        className="ov-prev"
        aria-label="Previous photo"
        onClick={() => move(-1)}
      >
        <ChevronLeft />
      </button>
      <button
        className="ov-next"
        aria-label="Next photo"
        onClick={() => move(1)}
      >
        <ChevronRight />
      </button>
    </>
  );
  return (
    <div className="ov-gallery">
      <div
        className="ov-stage"
        onTouchStart={(e) => {
          touch.current = e.touches[0];
        }}
        onTouchEnd={(e) => {
          if (!touch.current) return;
          const x = e.changedTouches[0].clientX - touch.current.clientX,
            y = e.changedTouches[0].clientY - touch.current.clientY;
          if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y) * 1.5)
            move(x < 0 ? 1 : -1);
          touch.current = null;
        }}
      >
        <button
          className="ov-enlarge"
          onClick={() => setZoom(true)}
          aria-label={"Enlarge " + alt}
        >
          <img key={index} src={photos[index]} alt={alt} />
          <ZoomIn />
        </button>
        {arrows}
      </div>
      <div ref={thumbs} className="ov-thumbs">
        {photos.map((src, i) => (
          <button
            key={i}
            onClick={() => setIndex(i)}
            aria-pressed={i === index}
          >
            <img src={src} alt={"View " + (i + 1) + " of " + photos.length} />
          </button>
        ))}
      </div>
      {zoom && (
        <Modal
          zoom
          label={name}
          close={() => setZoom(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") move(1);
            if (e.key === "ArrowLeft") move(-1);
          }}
        >
          <button
            className="ov-exit"
            aria-label="Close photo"
            onClick={() => setZoom(false)}
          >
            <X />
          </button>
          <DetailPhoto key={index} src={photos[index]} alt={alt} />
          {arrows}
          <span aria-live="polite">
            {index + 1} / {photos.length}
          </span>
        </Modal>
      )}
    </div>
  );
}

function Quantity({ qty, change }) {
  return (
    <div className="ov-step">
      <button
        aria-label="Decrease quantity"
        disabled={qty <= 1}
        onClick={() => change(qty - 1)}
      >
        <Minus size={15} />
      </button>
      <output aria-label="Quantity">{qty}</output>
      <button
        aria-label="Increase quantity"
        disabled={qty >= 20}
        onClick={() => change(qty + 1)}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}

function Grid({ list, Card }) {
  return (
    <div className="ov-grid">
      {list.map((product) => (
        <Card key={product.slug} product={product} />
      ))}
    </div>
  );
}

export function ProductPage(props) {
  return <Piece key={props.product.slug} {...props} />;
}

function Piece({
  product: p,
  products,
  images,
  money,
  add,
  wishlist,
  toggle,
  navigate,
  Card,
}) {
  const [qty, setQty] = useState(1);
  const [option, setOption] = useState(p.options[0] || "");
  const saved = wishlist.includes(p.slug);
  const related = products
    .filter((x) => x.slug !== p.slug)
    .sort(
      (a, b) =>
        Number(b.category === p.category) - Number(a.category === p.category),
    )
    .slice(0, 4);
  return (
    <div className="ov-wrap">
      <button className="ov-back" onClick={() => navigate("/shop")}>
        <ArrowLeft size={16} /> Shop all
      </button>
      <div className="ov-piece">
        <Gallery key={option} photos={images(p, option)} name={p.name} />
        <div className="ov-info">
          <div className="ov-category">{p.category}</div>
          <h1>{p.name}</h1>
          <div className="ov-price">
            {p.price == null ? "Price on request" : money(priceFor(p, option))}
          </div>
          {p.description && !p.description.includes(" — ") && (
            <p>{p.description}</p>
          )}
          {p.photoSets && p.description.includes(" — ") && (
            <dl className="jewel-specs">
              {p.description.split(" · ").map((row) => {
                const [label, value] = row.split(" — ");
                return (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                );
              })}
            </dl>
          )}
          {p.stylingView && (
            <p className="photo-note">
              Some styling views are digitally generated. Refer to the first
              photo for design details.
            </p>
          )}
          {p.options.length > 0 && (
            <div
              className="ov-options"
              role="group"
              aria-label="Product options"
            >
              {p.options.map((value) => (
                <button
                  key={value}
                  aria-pressed={value === option}
                  onClick={() => setOption(value)}
                >
                  {value}
                </button>
              ))}
            </div>
          )}
          <div className="ov-buy">
            <Quantity qty={qty} change={setQty} />
            <button
              className="ov-primary"
              disabled={!p.available}
              onClick={() => add(p, option, qty)}
            >
              {p.available ? "Add to cart" : "Unavailable"}
            </button>
          </div>
          <button
            className="ov-save"
            aria-pressed={saved}
            onClick={() => toggle(p.slug)}
          >
            <Heart size={19} fill={saved ? "currentColor" : "none"} />
            {saved ? "Saved to wishlist" : "Add to wishlist"}
          </button>
          <details>
            <summary>Ordering & delivery</summary>
            <p>
              Submit your request at checkout. We’ll confirm availability, the
              final price and delivery details before payment.
            </p>
          </details>
          <details>
            <summary>Jewellery care</summary>
            <p>
              Keep your piece away from perfume and moisture. Wipe it gently
              with a soft dry cloth and store it separately to prevent
              scratches.
            </p>
          </details>
        </div>
      </div>
      {related.length > 0 && (
        <>
          <h2 className="ov-title">You may also like</h2>
          <Grid list={related} Card={Card} />
        </>
      )}
    </div>
  );
}

export function WishlistPage({ products, wishlist, navigate, Card }) {
  const list = products.filter((p) => wishlist.includes(p.slug));
  return (
    <div className="ov-wrap">
      <h1 className="ov-title">My wishlist</h1>
      {list.length ? (
        <Grid list={list} Card={Card} />
      ) : (
        <div className="ov-empty">
          <Heart size={35} />
          <p>Tap the heart on a piece to save it here.</p>
          <button className="ov-primary" onClick={() => navigate("/shop")}>
            Explore jewellery
          </button>
        </div>
      )}
    </div>
  );
}

async function request(endpoint, body) {
  let response, data;
  try {
    response = await fetch("/api/" + endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    data = await response.json();
  } catch {
    throw new Error(
      "Could not reach the store. Check your connection and try again.",
    );
  }
  if (!response.ok || !data.number)
    throw new Error(
      data.error || "Could not complete your request. Please try again.",
    );
  return data;
}

function Receipt({ order, money }) {
  return (
    <section className="ov-receipt" aria-live="polite">
      <div className="ov-row">
        <strong>{order.number}</strong>
        <span>{order.status}</span>
      </div>
      <p>
        {new Date(order.createdAt).toLocaleDateString("en-IN", {
          dateStyle: "long",
        })}
      </p>
      {order.items.map((item, i) => (
        <div key={i} className="ov-row">
          <span>
            {item.name}
            {item.option && " • " + item.option} × {item.quantity}
          </span>
          <span>
            {item.price == null
              ? "On request"
              : money(item.price * item.quantity)}
          </span>
        </div>
      ))}
      <div className="ov-row">
        <strong>Subtotal</strong>
        {order.total == null ? "To be confirmed" : money(order.total)}
      </div>
    </section>
  );
}

function Field({ label, name, type = "text", ...props }) {
  return (
    <label>
      {label}
      <input type={type} name={name} required {...props} />
    </label>
  );
}

export function TrackPage({ money }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function track(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setOrder(null);
    try {
      setOrder(
        await request(
          "track",
          Object.fromEntries(new FormData(e.currentTarget)),
        ),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="ov-track">
      <h1 className="ov-title">Track your order</h1>
      <p>Enter your order number and the email address you used at checkout.</p>
      <form className="ov-form" onSubmit={track}>
        <Field label="Order number" name="number" autoComplete="off" />
        <Field
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
        />
        <button className="ov-primary" disabled={busy}>
          {busy ? "Checking…" : "Track order"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {order && <Receipt order={order} money={money} />}
    </div>
  );
}

export function CartDrawer({
  products,
  cart,
  setCart,
  closeCart,
  navigate,
  money,
  images,
}) {
  const [checkout, setCheckout] = useState(false);
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const header = useRef(null);
  useEffect(() => {
    header.current.scrollIntoView({ block: "start" });
    header.current.focus();
  }, [checkout, order]);
  const lines = cart.map((item) => {
    const p = products.find((p) => p.slug === item.slug);
    return { ...item, p: p && { ...p, price: priceFor(p, item.option) } };
  });
  const unavailable = lines.some(({ p }) => !p?.available);
  const total = lines.some(({ p }) => p?.price == null)
    ? null
    : lines.reduce((sum, x) => sum + x.qty * x.p.price, 0);
  function update(i, qty) {
    setCart((old) =>
      qty
        ? old.map((x, j) => (i === j ? { ...x, qty } : x))
        : old.filter((_, j) => i !== j),
    );
  }
  function go(path) {
    closeCart();
    navigate(path);
  }
  async function submit(e) {
    e.preventDefault();
    if (busy || unavailable || !lines.length) return;
    const body = Object.fromEntries(new FormData(e.currentTarget));
    body.items = lines.map(({ slug, option, qty, p }) => ({
      slug,
      option: option || "",
      quantity: qty,
      price: p.price,
    }));
    setBusy(true);
    setError("");
    try {
      setOrder(await request("orders", body));
      window.dispatchEvent(new Event("orvella:order"));
      setCart([]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const heading = order
    ? "Request received"
    : checkout
      ? "Checkout"
      : "Your cart";
  return (
    <Modal
      label={heading}
      close={() => {
        if (!busy) closeCart();
      }}
    >
      <div className="ov-head" ref={header} tabIndex={-1}>
        {checkout && !order && (
          <button
            disabled={busy}
            aria-label="Back to cart"
            onClick={() => {
              setCheckout(false);
              setError("");
            }}
          >
            <ArrowLeft />
          </button>
        )}
        <h2>{heading}</h2>
        <button disabled={busy} aria-label="Close cart" onClick={closeCart}>
          <X />
        </button>
      </div>
      {order ? (
        <div className="ov-success">
          <p>
            Save your order number below. Use it with your checkout email to
            track your request.
          </p>
          <Receipt order={order} money={money} />
          <p>
            We’ll confirm availability, delivery and payment details before
            finalising your order.
          </p>
          <button className="ov-primary" onClick={() => go("/track-order")}>
            Track order
          </button>
        </div>
      ) : !lines.length ? (
        <div className="ov-empty">
          <ShoppingBag size={36} />
          <p>Your cart is empty.</p>
          <button className="ov-primary" onClick={() => go("/shop")}>
            Shop jewellery
          </button>
        </div>
      ) : (
        <>
          <div className="ov-lines">
            {lines.map(({ slug, option, qty, p }, i) => (
              <div className="ov-line" key={JSON.stringify([slug, option])}>
                {p && (
                  <button
                    onClick={() => go("/product/" + slug)}
                    disabled={busy}
                  >
                    <img src={images(p, option)[0]} alt={p.name} />
                  </button>
                )}
                <div>
                  <div className="ov-row">
                    <span>{p?.name || slug}</span>
                    <span>
                      {!p?.available
                        ? "Unavailable"
                        : p.price == null
                          ? "On request"
                          : money(qty * p.price)}
                    </span>
                  </div>
                  <small>
                    {option}
                    {checkout && " × " + qty}
                  </small>
                  {!checkout && (
                    <div className="ov-row">
                      <Quantity qty={qty} change={(n) => update(i, n)} />
                      <button
                        aria-label={"Remove " + (p?.name || slug)}
                        onClick={() => update(i, 0)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="ov-foot">
            <div className="ov-row">
              <strong>Subtotal</strong>
              {total == null ? "To be confirmed" : money(total)}
            </div>
            {unavailable ? (
              <p role="alert">Remove unavailable items to continue.</p>
            ) : (
              <p>
                We’ll confirm pricing and delivery after your request. No
                payment is taken here.
              </p>
            )}
            {!checkout ? (
              <>
                <button
                  className="ov-primary"
                  disabled={unavailable}
                  onClick={() => setCheckout(true)}
                >
                  Checkout
                </button>
                <button className="ov-continue" onClick={closeCart}>
                  Continue shopping
                </button>
              </>
            ) : (
              <form onSubmit={submit} className="ov-form">
                <Field
                  label="Full name"
                  name="name"
                  autoComplete="name"
                  minLength={2}
                />
                <Field
                  label="Email address"
                  type="email"
                  name="email"
                  autoComplete="email"
                />
                <Field
                  label="Phone number"
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                />
                <Field
                  label="Delivery address"
                  name="address"
                  autoComplete="street-address"
                />
                <Field label="City" name="city" autoComplete="address-level2" />
                <div className="ov-fields">
                  <Field
                    label="State"
                    name="state"
                    autoComplete="address-level1"
                  />
                  <Field
                    label="PIN code (India)"
                    name="pincode"
                    inputMode="numeric"
                    pattern="[1-9][0-9]{5}"
                    title="Enter a 6-digit PIN code"
                    autoComplete="postal-code"
                  />
                </div>
                {error && <p role="alert">{error}</p>}
                <button className="ov-primary" disabled={busy || unavailable}>
                  {busy ? "Submitting…" : "Submit order request"}
                </button>
              </form>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
