import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useStore } from "../context/StoreContext";
import { extractErrorMessage, paymentsApi } from "../lib/api";

const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: String(index + 1).padStart(2, "0"),
}));
const EXPIRY_YEARS = Array.from({ length: 16 }, (_, index) =>
  String(new Date().getFullYear() + index),
);

const emptyCardForm = {
  cardholderName: "",
  cardNumber: "",
  expMonth: "",
  expYear: "",
  cvc: "",
  label: "",
  makeDefault: false,
};
const emptyPaypalForm = {
  paypalEmail: "",
  label: "",
  makeDefault: false,
};

const savedMethodTitle = (method) =>
  method.method_type === "paypal"
    ? "PayPal"
    : `${method.card_brand || "Card"} •••• ${method.card_last4}`;

const savedMethodMeta = (method) => {
  if (method.method_type === "paypal") {
    return method.paypal_email;
  }
  const expiry =
    method.exp_month && method.exp_year
      ? `Expires ${String(method.exp_month).padStart(2, "0")}/${method.exp_year}`
      : "";
  return expiry;
};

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
    case "confirmed":
      return "Pay on delivery";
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

  const [savedMethods, setSavedMethods] = useState([]);
  const [methodsError, setMethodsError] = useState("");
  const [methodsLoadedFor, setMethodsLoadedFor] = useState(null);
  const [methodsRefreshKey, setMethodsRefreshKey] = useState(0);
  const [newMethodType, setNewMethodType] = useState("card");
  const [cardForm, setCardForm] = useState(emptyCardForm);
  const [paypalForm, setPaypalForm] = useState(emptyPaypalForm);
  const [savingMethod, setSavingMethod] = useState(false);
  const [methodFormError, setMethodFormError] = useState("");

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
  const methodsLoading = Boolean(user) && methodsLoadedFor !== user.id;

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    const load = async () => {
      try {
        const data = await paymentsApi.savedMethods();
        if (!active) return;
        setSavedMethods(Array.isArray(data) ? data : []);
        setMethodsError("");
      } catch (error) {
        if (!active) return;
        setSavedMethods([]);
        setMethodsError(
          extractErrorMessage(
            error,
            "Unable to load your saved payment methods right now.",
          ),
        );
      } finally {
        if (active) setMethodsLoadedFor(user.id);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [user, methodsRefreshKey]);

  const refreshSavedMethods = useCallback(() => {
    setMethodsError("");
    setMethodsLoadedFor(null);
    setMethodsRefreshKey((key) => key + 1);
  }, []);

  const updateCardForm = (event) => {
    const { name, value, type, checked } = event.target;
    setCardForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const updatePaypalForm = (event) => {
    const { name, value, type, checked } = event.target;
    setPaypalForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSavedCardNumber = (event) => {
    const digits = event.target.value.replace(/\D/g, "").slice(0, 19);
    setCardForm((current) => ({
      ...current,
      cardNumber: digits.replace(/(.{4})/g, "$1 ").trim(),
    }));
  };

  const handleSavedCvc = (event) => {
    setCardForm((current) => ({
      ...current,
      cvc: event.target.value.replace(/\D/g, "").slice(0, 4),
    }));
  };

  const fillDemoSavedCard = () => {
    setCardForm({
      cardholderName: user?.full_name || "Demo Fan",
      cardNumber: "4242 4242 4242 4242",
      expMonth: "12",
      expYear: String(new Date().getFullYear() + 5),
      cvc: "123",
      label: "",
      makeDefault: false,
    });
    setMethodFormError("");
  };

  const handleSaveMethod = async (event) => {
    event.preventDefault();
    setMethodFormError("");
    setSavingMethod(true);
    try {
      let saved;
      if (newMethodType === "card") {
        saved = await paymentsApi.addSavedMethod({
          method_type: "card",
          label: cardForm.label.trim(),
          make_default: cardForm.makeDefault,
          cardholder_name:
            cardForm.cardholderName.trim() ||
            user?.full_name?.trim() ||
            "United supporter",
          card_number: cardForm.cardNumber,
          exp_month: Number(cardForm.expMonth),
          exp_year: Number(cardForm.expYear),
          cvc: cardForm.cvc,
        });
        setCardForm(emptyCardForm);
      } else {
        saved = await paymentsApi.addSavedMethod({
          method_type: "paypal",
          label: paypalForm.label.trim(),
          make_default: paypalForm.makeDefault,
          paypal_email:
            paypalForm.paypalEmail.trim() || user?.email || "",
        });
        setPaypalForm(emptyPaypalForm);
      }
      notify(`${savedMethodTitle(saved)} saved for faster checkout`);
      refreshSavedMethods();
    } catch (error) {
      setMethodFormError(
        extractErrorMessage(
          error,
          "We couldn't save that payment method. Please check the details and try again.",
        ),
      );
    } finally {
      setSavingMethod(false);
    }
  };

  const handleMakeDefault = async (method) => {
    try {
      await paymentsApi.setDefaultSavedMethod(method.id);
      notify(`${savedMethodTitle(method)} is now your default payment method`);
      refreshSavedMethods();
    } catch (error) {
      notify(
        extractErrorMessage(
          error,
          "We couldn't update your default payment method.",
        ),
      );
    }
  };

  const handleRemoveMethod = async (method) => {
    try {
      await paymentsApi.deleteSavedMethod(method.id);
      notify(`${savedMethodTitle(method)} removed`);
      refreshSavedMethods();
    } catch (error) {
      notify(
        extractErrorMessage(error, "We couldn't remove that payment method."),
      );
    }
  };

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

          <div className="account-card account-card--methods">
            <div className="account-card-head">
              <h2>Payment methods</h2>
              {methodsLoading && (
                <span className="payment-spinner" aria-hidden="true" />
              )}
            </div>

            {methodsLoadedFor === user.id && methodsError && (
              <div className="payment-error" role="alert">
                <ion-icon name="alert-circle-outline"></ion-icon>
                <span>{methodsError}</span>
              </div>
            )}

            {methodsLoadedFor === user.id && savedMethods.length > 0 ? (
              <ul className="saved-cards">
                {savedMethods.map((method) => (
                  <li key={method.id} className="saved-method-row">
                    <span className="saved-card-brand">
                      <ion-icon
                        name={
                          method.method_type === "paypal"
                            ? "logo-paypal"
                            : "card-outline"
                        }
                      ></ion-icon>
                      {savedMethodTitle(method)}
                    </span>
                    <span className="saved-method-meta">
                      {[savedMethodMeta(method), method.label]
                        .filter(Boolean)
                        .join(" · ") || "Saved for faster checkout"}
                    </span>
                    <span className="saved-method-actions">
                      {method.is_default ? (
                        <span className="saved-method-default">
                          <ion-icon name="checkmark-circle-outline"></ion-icon>
                          Default
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="text-link text-link--small"
                          onClick={() => handleMakeDefault(method)}
                        >
                          Make default
                        </button>
                      )}
                      <button
                        type="button"
                        className="text-link text-link--small saved-method-remove"
                        onClick={() => handleRemoveMethod(method)}
                        aria-label={`Remove ${savedMethodTitle(method)}`}
                      >
                        Remove
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              !methodsLoading && (
                <p className="account-empty">
                  No saved payment methods yet. Save a card or PayPal account
                  below to check out faster next time.
                </p>
              )
            )}

            <form className="saved-method-form" onSubmit={handleSaveMethod}>
              <h3>Add a payment method</h3>
              <div
                className="saved-method-type-toggle"
                role="radiogroup"
                aria-label="Payment method type"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={newMethodType === "card"}
                  className={newMethodType === "card" ? "is-active" : ""}
                  onClick={() => {
                    setNewMethodType("card");
                    setMethodFormError("");
                  }}
                >
                  <ion-icon name="card-outline"></ion-icon>
                  Card
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={newMethodType === "paypal"}
                  className={newMethodType === "paypal" ? "is-active" : ""}
                  onClick={() => {
                    setNewMethodType("paypal");
                    setMethodFormError("");
                  }}
                >
                  <ion-icon name="logo-paypal"></ion-icon>
                  PayPal
                </button>
              </div>

              {newMethodType === "card" ? (
                <div className="payment-field-grid">
                  <label className="payment-field payment-field--full">
                    <span className="field-label">Name on card</span>
                    <input
                      type="text"
                      name="cardholderName"
                      value={cardForm.cardholderName}
                      onChange={updateCardForm}
                      autoComplete="cc-name"
                      placeholder={user.full_name || "Name as it appears on card"}
                      required
                      minLength={2}
                      maxLength={150}
                    />
                  </label>
                  <label className="payment-field payment-field--full">
                    <span className="field-label">Card number</span>
                    <div className="payment-input-icon">
                      <ion-icon name="card-outline"></ion-icon>
                      <input
                        type="text"
                        name="cardNumber"
                        value={cardForm.cardNumber}
                        onChange={handleSavedCardNumber}
                        inputMode="numeric"
                        autoComplete="cc-number"
                        placeholder="1234 5678 9012 3456"
                        required
                        maxLength={23}
                      />
                    </div>
                  </label>
                  <label className="payment-field">
                    <span className="field-label">Expiry month</span>
                    <select
                      name="expMonth"
                      value={cardForm.expMonth}
                      onChange={updateCardForm}
                      autoComplete="cc-exp-month"
                      required
                    >
                      <option value="" disabled>
                        MM
                      </option>
                      {MONTHS.map((month) => (
                        <option key={month.value} value={month.value}>
                          {month.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="payment-field">
                    <span className="field-label">Expiry year</span>
                    <select
                      name="expYear"
                      value={cardForm.expYear}
                      onChange={updateCardForm}
                      autoComplete="cc-exp-year"
                      required
                    >
                      <option value="" disabled>
                        YYYY
                      </option>
                      {EXPIRY_YEARS.map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="payment-field">
                    <span className="field-label">CVC</span>
                    <input
                      type="text"
                      name="cvc"
                      value={cardForm.cvc}
                      onChange={handleSavedCvc}
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      placeholder="123"
                      required
                      minLength={3}
                      maxLength={4}
                    />
                  </label>
                  <label className="payment-field">
                    <span className="field-label">
                      Nickname <em>Optional</em>
                    </span>
                    <input
                      type="text"
                      name="label"
                      value={cardForm.label}
                      onChange={updateCardForm}
                      placeholder="Matchday card"
                      maxLength={60}
                    />
                  </label>
                </div>
              ) : (
                <div className="payment-field-grid">
                  <label className="payment-field payment-field--full">
                    <span className="field-label">PayPal email</span>
                    <input
                      type="email"
                      name="paypalEmail"
                      value={paypalForm.paypalEmail}
                      onChange={updatePaypalForm}
                      autoComplete="email"
                      placeholder={user.email || "you@example.com"}
                      maxLength={254}
                      required
                    />
                  </label>
                  <label className="payment-field payment-field--full">
                    <span className="field-label">
                      Nickname <em>Optional</em>
                    </span>
                    <input
                      type="text"
                      name="label"
                      value={paypalForm.label}
                      onChange={updatePaypalForm}
                      placeholder="Personal PayPal"
                      maxLength={60}
                    />
                  </label>
                </div>
              )}

              <div className="saved-method-form-row">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    name="makeDefault"
                    checked={
                      newMethodType === "card"
                        ? cardForm.makeDefault
                        : paypalForm.makeDefault
                    }
                    onChange={
                      newMethodType === "card"
                        ? updateCardForm
                        : updatePaypalForm
                    }
                  />
                  Make this my default
                </label>
                {newMethodType === "card" && (
                  <button
                    type="button"
                    className="payment-demo-fill"
                    onClick={fillDemoSavedCard}
                  >
                    Use demo card
                  </button>
                )}
              </div>

              {methodFormError && (
                <div className="payment-error" role="alert">
                  <ion-icon name="alert-circle-outline"></ion-icon>
                  <span>{methodFormError}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn-utd"
                disabled={savingMethod}
              >
                {savingMethod ? (
                  <>
                    <span className="payment-spinner" aria-hidden="true" />
                    Saving…
                  </>
                ) : (
                  <>
                    <ion-icon name="bookmark-outline"></ion-icon>
                    Save payment method
                  </>
                )}
              </button>
            </form>

            <p className="account-security-note">
              <ion-icon name="shield-checkmark-outline"></ion-icon>
              For your security, full card numbers and CVC codes are never
              stored. Only the card brand, last four digits and expiry are kept.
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
