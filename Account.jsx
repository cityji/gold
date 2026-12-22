import React, { useEffect, useState } from "react";
import "./Account.css";

async function account(path = "", body) {
  const response = await fetch(
    "/api/account" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Unable to load your account.");
  return result;
}

export default function Account({ money, navigate }) {
  const [profile, setProfile] = useState(null);
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let live = true;
    const load = () =>
      account()
        .then((value) => {
          if (live) setProfile(value);
        })
        .catch(() => {
          if (live) setError("Unable to load your account. Please try again.");
        });
    load();
    window.addEventListener("orvella:order", load);
    return () => {
      live = false;
      window.removeEventListener("orvella:order", load);
    };
  }, [reload]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const logout = Boolean(profile.email);
    const body = logout
      ? {}
      : Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setBusy(true);
    try {
      setProfile(
        await account(
          logout ? "/logout" : register ? "/register" : "/login",
          body,
        ),
      );
      setRegister(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="oa-account">
      <h1>
        {profile?.email
          ? "My account"
          : register
            ? "Create account"
            : "Sign in"}
      </h1>
      {error && <p role="alert">{error}</p>}
      {!profile ? (
        error ? (
          <button
            onClick={() => {
              setError("");
              setReload((v) => v + 1);
            }}
          >
            Try again
          </button>
        ) : (
          <p>Loading…</p>
        )
      ) : !profile.email ? (
        <form onSubmit={submit}>
          <p>
            {register
              ? "Save future order requests in one place."
              : "View your order requests and their latest status."}
          </p>
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="username"
              maxLength={254}
              required
            />
          </label>
          <label>
            Password
            <input
              key={String(register)}
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              minLength={12}
              maxLength={128}
              required
            />
          </label>
          {register && <small>Use at least 12 characters.</small>}
          <button className="oa-primary" type="submit" disabled={busy}>
            {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setRegister(!register);
              setError("");
            }}
          >
            {register ? "Already registered? Sign in" : "Create an account"}
          </button>
        </form>
      ) : (
        <>
          <p>
            {profile.email} ·{" "}
            <button disabled={busy} onClick={submit}>
              Sign out
            </button>
          </p>
          <h2>Order requests</h2>
          {!profile.orders.length && (
            <p>Orders you request while signed in will appear here.</p>
          )}
          {profile.orders.map((order) => (
            <article key={order.number}>
              <header>
                <strong>{order.number}</strong>
                <span>{order.status}</span>
              </header>
              <time dateTime={order.createdAt}>
                {new Date(order.createdAt).toLocaleDateString("en-IN", {
                  dateStyle: "long",
                })}
              </time>
              {order.items.map((item, index) => (
                <div key={index}>
                  <span>
                    {item.name}
                    {item.option && " · " + item.option} × {item.quantity}
                  </span>
                  <span>
                    {item.price == null
                      ? "On request"
                      : money(item.price * item.quantity)}
                  </span>
                </div>
              ))}
              <div>
                <strong>Subtotal</strong>
                <strong>
                  {order.total == null ? "To be confirmed" : money(order.total)}
                </strong>
              </div>
            </article>
          ))}
          <button className="oa-primary" onClick={() => navigate("/shop")}>
            Shop jewellery
          </button>
        </>
      )}
      <p className="oa-track">
        <button onClick={() => navigate("/track-order")}>
          Track a guest order
        </button>
      </p>
    </section>
  );
}
