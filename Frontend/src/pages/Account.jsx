import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useStore } from "../context/StoreContext";
import { extractErrorMessage, paymentsApi } from "../lib/api";

const formatOrderDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatOrderItems = (order) => {
  const items = order.items || [];
  if (!items.length) return "No items";
  return items
    .map((item) => {
      const size =
        item.size && item.size !== "One Size" ? ` · Size ${item.size}` : "";
      const qty = item.quantity > 1 ? ` ×${item.quantity}` : "";
      return `${item.name}${size}${qty}`;
    })
    .join(", ");
};

const statusLabel = (status) => {
  switch (status) {
    case "paid":
      return "Paid";
    case "cancelled":
      return "Cancelled";
    default:
      return "Pending";
  }
};

const safeRedirect = (value) => {
  if (!value) return "";
  if (!value.startsWith("/") || value.startsWith("//")) return "";
  return value;
};

const emptySignIn = { email: "", password: "" };
const emptyRegister = {
  name: "",
  email: "",
  password: "",
  passwordConfirm: "",
};

export const Account = () => {
  const { wishlistCount, notify } = useStore();
  const { user, initializing, login, register, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const redirect = safeRedirect(searchParams.get("redirect"));
  const modeFromUrl =
    searchParams.get("mode") === "register" ? "register" : "signin";
  const [modeOverride, setModeOverride] = useState(null);
  const mode = modeOverride ?? modeFromUrl;
  const [signInForm, setSignInForm] = useState(emptySignIn);
  const [registerForm, setRegisterForm] = useState(emptyRegister);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");

  const [orders, setOrders] = useState([]);
  const [ordersError, setOrdersError] = useState("");
  const [ordersLoadedFor, setOrdersLoadedFor] = useState(null);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    const load = async () => {
      try {
        const data = await paymentsApi.listOrders();
        if (!active) return;
        setOrders(Array.isArray(data) ? data : []);
        setOrdersError("");
      } catch (error) {
        if (!active) return;
        setOrders([]);
        setOrdersError(
          extractErrorMessage(error, "Unable to load your orders right now."),
        );
      } finally {
        if (active) setOrdersLoadedFor(user.id);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [user]);

  const ordersLoading = Boolean(user) && ordersLoadedFor !== user.id;
  const visibleOrdersError = ordersLoadedFor === user?.id ? ordersError : "";

  const savedCards = useMemo(() => {
    const seen = new Set();
    const cards = [];
    for (const order of orders) {
      const payment = order.payment;
      if (!payment || !payment.card_last4) continue;
      const key = `${payment.card_brand}-${payment.card_last4}`;
      if (seen.has(key)) continue;
      seen.add(key);
      cards.push({
        key,
        brand: payment.card_brand || "Card",
        last4: payment.card_last4,
      });
    }
    return cards;
  }, [orders]);

  const afterAuth = (welcomeUser) => {
    const firstName = (
      welcomeUser.first_name ||
      welcomeUser.full_name ||
      "there"
    ).split(" ")[0];
    notify(`Welcome${mode === "register" ? "" : " back"}, ${firstName}!`);
    if (redirect) {
      navigate(redirect, { replace: true });
    }
  };

  const updateSignIn = (event) => {
    const { name, value } = event.target;
    setSignInForm((current) => ({ ...current, [name]: value }));
  };

  const updateRegister = (event) => {
    const { name, value } = event.target;
    setRegisterForm((current) => ({ ...current, [name]: value }));
  };

  const handleSignIn = async (event) => {
    event.preventDefault();
    setAuthError("");
    setSubmitting(true);
    try {
      const signedIn = await login(
        signInForm.email.trim(),
        signInForm.password,
        remember,
      );
      setSignInForm(emptySignIn);
      afterAuth(signedIn);
    } catch (error) {
      setAuthError(
        extractErrorMessage(
          error,
          "We couldn't sign you in. Please try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setAuthError("");
    if (registerForm.password !== registerForm.passwordConfirm) {
      setAuthError("Those passwords don't match. Please check and try again.");
      return;
    }
    const parts = registerForm.name.trim().split(/\s+/);
    const firstName = parts.shift() || "";
    const lastName = parts.join(" ");
    setSubmitting(true);
    try {
      const created = await register({
        firstName,
        lastName,
        email: registerForm.email.trim(),
        password: registerForm.password,
        passwordConfirm: registerForm.passwordConfirm,
      });
      setRegisterForm(emptyRegister);
      afterAuth(created);
    } catch (error) {
      setAuthError(
        extractErrorMessage(
          error,
          "We couldn't create your account. Please try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const signOut = async () => {
    await logout();
    notify("You've been signed out");
  };

  if (initializing) {
    return (
      <div className="account-page">
        <div className="empty-state">
          <span
            className="payment-spinner payment-spinner--large"
            aria-hidden="true"
          />
          <h2>Checking your session…</h2>
        </div>
      </div>
    );
  }

  if (user) {
    const displayName = user.full_name || user.email.split("@")[0];
    const firstName = displayName.split(" ")[0];
    return (
      <div className="account-page">
        <header className="shop-header shop-header--left">
          <p className="eyebrow">My account</p>
          <h1 className="page-title">Hello, {firstName}</h1>
          <p className="page-subtitle">
            Manage your details, orders and saved items.
          </p>
        </header>

        <div className="account-grid">
          <div className="account-card account-card--wide">
            <div className="account-card-head">
              <h2>Recent orders</h2>
              {ordersLoading && (
                <span className="payment-spinner" aria-hidden="true" />
              )}
            </div>
            {visibleOrdersError && (
              <div className="payment-error" role="alert">
                <ion-icon name="alert-circle-outline"></ion-icon>
                <span>{visibleOrdersError}</span>
              </div>
            )}
            {!visibleOrdersError && !ordersLoading && orders.length === 0 && (
              <p className="account-empty">
                You haven&apos;t placed any orders yet.{" "}
                <Link to="/jerseys" className="text-link text-link--small">
                  Start shopping
                </Link>
              </p>
            )}
            {orders.length > 0 && (
              <div className="orders-table">
                {orders.map((order) => (
                  <div key={order.order_number} className="order-row">
                    <div>
                      <strong>{order.order_number}</strong>
                      <p>{formatOrderItems(order)}</p>
                    </div>
                    <span>{formatOrderDate(order.created_at)}</span>
                    <span>£{Number(order.total).toFixed(2)}</span>
                    <span
                      className={`status-pill status-pill--${order.status}`}
                    >
                      {statusLabel(order.status)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="account-card">
            <h2>Account details</h2>
            <dl className="account-details">
              <div>
                <dt>Name</dt>
                <dd>{displayName}</dd>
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
            <h2>Payment methods</h2>
            {savedCards.length > 0 ? (
              <ul className="saved-cards">
                {savedCards.map((card) => (
                  <li key={card.key}>
                    <span className="saved-card-brand">
                      <ion-icon name="card-outline"></ion-icon>
                      {card.brand}
                    </span>
                    <span>•••• {card.last4}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="account-empty">
                No saved cards yet. Cards used at checkout are shown here as
                brand and last four digits only.
              </p>
            )}
            <p className="account-security-note">
              <ion-icon name="shield-checkmark-outline"></ion-icon>
              For your security, full card numbers and CVC codes are never
              stored.
            </p>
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
                  Delivery &amp; returns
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
              Secure token-protected checkout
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
              onClick={() => {
                setModeOverride("signin");
                setAuthError("");
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === "register" ? "is-active" : ""}
              onClick={() => {
                setModeOverride("register");
                setAuthError("");
              }}
            >
              Create account
            </button>
          </div>

          {mode === "signin" ? (
            <form className="auth-form" onSubmit={handleSignIn}>
              <label>
                <span className="field-label">Email address</span>
                <input
                  type="email"
                  name="email"
                  value={signInForm.email}
                  onChange={updateSignIn}
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={254}
                  required
                />
              </label>
              <label>
                <span className="field-label">Password</span>
                <input
                  type="password"
                  name="password"
                  value={signInForm.password}
                  onChange={updateSignIn}
                  placeholder="••••••••••"
                  autoComplete="current-password"
                  maxLength={128}
                  required
                />
              </label>

              <div className="auth-row">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                  />{" "}
                  Remember me
                </label>
                <button
                  type="button"
                  className="text-link text-link--small"
                  onClick={() =>
                    notify(
                      "Contact support to reset your password in this demo.",
                    )
                  }
                >
                  Forgot password?
                </button>
              </div>

              {authError && (
                <div className="payment-error" role="alert">
                  <ion-icon name="alert-circle-outline"></ion-icon>
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn-utd btn-utd--wide"
                disabled={submitting}
              >
                {submitting ? "Signing in…" : "Sign in"}
              </button>
              <p className="auth-note">
                <ion-icon name="lock-closed-outline"></ion-icon>
                Protected by encrypted, token-based authentication.
              </p>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleRegister}>
              <label>
                <span className="field-label">Full name</span>
                <input
                  type="text"
                  name="name"
                  value={registerForm.name}
                  onChange={updateRegister}
                  placeholder="Ryan Giggs"
                  autoComplete="name"
                  maxLength={150}
                  required
                />
              </label>
              <label>
                <span className="field-label">Email address</span>
                <input
                  type="email"
                  name="email"
                  value={registerForm.email}
                  onChange={updateRegister}
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={254}
                  required
                />
              </label>
              <label>
                <span className="field-label">Password</span>
                <input
                  type="password"
                  name="password"
                  value={registerForm.password}
                  onChange={updateRegister}
                  placeholder="At least 10 characters"
                  autoComplete="new-password"
                  minLength={10}
                  maxLength={128}
                  required
                />
              </label>
              <label>
                <span className="field-label">Confirm password</span>
                <input
                  type="password"
                  name="passwordConfirm"
                  value={registerForm.passwordConfirm}
                  onChange={updateRegister}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  minLength={10}
                  maxLength={128}
                  required
                />
              </label>

              {authError && (
                <div className="payment-error" role="alert">
                  <ion-icon name="alert-circle-outline"></ion-icon>
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn-utd btn-utd--wide"
                disabled={submitting}
              >
                {submitting ? "Creating account…" : "Create account"}
              </button>
              <p className="auth-note">
                <ion-icon name="lock-closed-outline"></ion-icon>
                Use 10+ characters with a mix of letters, numbers and symbols.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
