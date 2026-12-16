import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";

const ORDERS = [
  {
    number: "UTD-482913",
    date: "12 Nov 2026",
    total: 85,
    status: "Delivered",
    items: "25/26 Home Shirt · Size M",
  },
  {
    number: "UTD-471206",
    date: "28 Oct 2026",
    total: 63,
    status: "Delivered",
    items: "Training Polo · Crest Mug",
  },
  {
    number: "UTD-465571",
    date: "03 Oct 2026",
    total: 90,
    status: "Delivered",
    items: "1998–99 Home Shirt · Size L",
  },
];

const readUser = () => {
  try {
    const stored = window.localStorage.getItem("utd-user");
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

export const Account = () => {
  const { wishlistCount, notify } = useStore();
  const [user, setUser] = useState(readUser);
  const [mode, setMode] = useState("signin");
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const signIn = (event) => {
    event.preventDefault();
    const name =
      form.name.trim() ||
      form.email
        .split("@")[0]
        .replace(/[._-]/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
    const account = { name, email: form.email };
    setUser(account);
    window.localStorage.setItem("utd-user", JSON.stringify(account));
    notify(`Welcome back, ${name.split(" ")[0]}!`);
  };

  const signOut = () => {
    setUser(null);
    window.localStorage.removeItem("utd-user");
    notify("You've been signed out");
  };

  if (user) {
    return (
      <div className="account-page">
        <header className="shop-header shop-header--left">
          <p className="eyebrow">My account</p>
          <h1 className="page-title">Hello, {user.name.split(" ")[0]}</h1>
          <p className="page-subtitle">
            Manage your details, orders and saved items.
          </p>
        </header>

        <div className="account-grid">
          <div className="account-card account-card--wide">
            <h2>Recent orders</h2>
            <div className="orders-table">
              {ORDERS.map((order) => (
                <div key={order.number} className="order-row">
                  <div>
                    <strong>{order.number}</strong>
                    <p>{order.items}</p>
                  </div>
                  <span>{order.date}</span>
                  <span>£{order.total}</span>
                  <span className="status-pill">{order.status}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="account-card">
            <h2>Account details</h2>
            <dl className="account-details">
              <div>
                <dt>Name</dt>
                <dd>{user.name}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt>Membership</dt>
                <dd>Red Devil · Member</dd>
              </div>
            </dl>
            <button type="button" className="btn-outline" onClick={signOut}>
              Sign out
            </button>
          </div>

          <div className="account-card">
            <h2>Quick links</h2>
            <ul className="account-links">
              <li>
                <Link to="/wishlist">
                  Wishlist
                  <span>{wishlistCount}</span>
                </Link>
              </li>
              <li>
                <Link to="/cart">
                  Shopping bag
                  <ion-icon name="chevron-forward-outline"></ion-icon>
                </Link>
              </li>
              <li>
                <Link to="/help/delivery">
                  Delivery & returns
                  <ion-icon name="chevron-forward-outline"></ion-icon>
                </Link>
              </li>
              <li>
                <Link to="/help/contact">
                  Contact us
                  <ion-icon name="chevron-forward-outline"></ion-icon>
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="account-page">
      <div className="auth-layout">
        <div className="auth-intro">
          <p className="eyebrow">United account</p>
          <h1 className="page-title">One account. All things red.</h1>
          <p>
            Faster checkout, order tracking, saved sizes and early access to
            drops — create an account or sign in to get started.
          </p>
          <ul>
            <li>
              <ion-icon name="checkmark-outline"></ion-icon>
              Track every order
            </li>
            <li>
              <ion-icon name="checkmark-outline"></ion-icon>
              Save your wishlist across devices
            </li>
            <li>
              <ion-icon name="checkmark-outline"></ion-icon>
              Early access to new kits
            </li>
          </ul>
        </div>

        <div className="auth-card">
          <div className="auth-tabs">
            <button
              type="button"
              className={mode === "signin" ? "is-active" : ""}
              onClick={() => setMode("signin")}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === "register" ? "is-active" : ""}
              onClick={() => setMode("register")}
            >
              Create account
            </button>
          </div>

          <form className="auth-form" onSubmit={signIn}>
            {mode === "register" && (
              <label>
                <span className="field-label">Full name</span>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  placeholder="Ryan Giggs"
                  required
                />
              </label>
            )}
            <label>
              <span className="field-label">Email address</span>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={updateField}
                placeholder="you@example.com"
                required
              />
            </label>
            <label>
              <span className="field-label">Password</span>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={updateField}
                placeholder="••••••••"
                minLength={6}
                required
              />
            </label>

            {mode === "signin" && (
              <div className="auth-row">
                <label className="checkbox-row">
                  <input type="checkbox" /> Remember me
                </label>
                <button type="button" className="text-link text-link--small">
                  Forgot password?
                </button>
              </div>
            )}

            <button type="submit" className="btn-utd btn-utd--wide">
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
            <p className="auth-note">
              Demo account — details stay in your browser only.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};
