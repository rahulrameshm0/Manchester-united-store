import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCurrency } from "../context/CurrencyContext";
import {
  ApiError,
  extractErrorMessage,
  paymentsApi,
  storesApi,
} from "../lib/api";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
let razorpayScriptPromise = null;

const loadRazorpayScript = () => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay Checkout is unavailable."));
  }
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const fail = () => {
        razorpayScriptPromise = null;
        reject(
          new Error(
            "Unable to load Razorpay Checkout. Check your connection and try again.",
          ),
        );
      };
      const succeed = () => {
        if (window.Razorpay) resolve(window.Razorpay);
        else fail();
      };
      const existing = document.querySelector(
        `script[src="${RAZORPAY_SCRIPT_URL}"]`,
      );
      if (existing) {
        if (existing.dataset.loaded === "true") {
          succeed();
          return;
        }
        existing.addEventListener("load", succeed, { once: true });
        existing.addEventListener("error", fail, { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
      script.dataset.loaded = "false";
      script.addEventListener(
        "load",
        () => {
          script.dataset.loaded = "true";
          succeed();
        },
        { once: true },
      );
      script.addEventListener("error", fail, { once: true });
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
};

const runRazorpayCheckout = async (options) => {
  const Razorpay = await loadRazorpayScript();
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      callback(value);
    };
    const instance = new Razorpay({
      ...options,
      handler: (response) => finish(resolve, response),
      modal: {
        ondismiss: () =>
          finish(
            reject,
            new Error("Razorpay checkout was closed before payment completed."),
          ),
        escape: true,
        backdropclose: false,
      },
    });
    instance.on("payment.failed", (response) => {
      finish(
        reject,
        new Error(
          response?.error?.description ||
            "Razorpay payment failed. Please try again.",
        ),
      );
    });
    instance.open();
  });
};

const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: String(index + 1).padStart(2, "0"),
}));

const makeIdempotencyKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? `utd-${crypto.randomUUID()}`
    : `utd-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const savedMethodTitle = (method) =>
  method.method_type === "paypal"
    ? "PayPal"
    : `${method.card_brand || "Card"} •••• ${method.card_last4}`;

const savedMethodMeta = (method) => {
  if (method.method_type === "paypal") {
    return method.label || method.paypal_email;
  }
  const expiry =
    method.exp_month && method.exp_year
      ? `Expires ${String(method.exp_month).padStart(2, "0")}/${method.exp_year}`
      : "";
  return [method.label, expiry].filter(Boolean).join(" · ");
};

export const PaymentSection = ({
  items,
  subtotal,
  discount,
  shipping,
  total,
  promoApplied,
  onBack,
  onSuccess,
}) => {
  const { user, initializing } = useAuth();
  const { currency, formatPrice } = useCurrency();
  const [shippingForm, setShippingForm] = useState({
    fullName: null,
    email: null,
    addressLine1: "",
    addressLine2: "",
    city: "",
    postcode: "",
    country: "United Kingdom",
  });
  const [fulfilment, setFulfilment] = useState("delivery");
  const [stores, setStores] = useState([]);
  const [storesLoading, setStoresLoading] = useState(false);
  const [storesError, setStoresError] = useState("");
  const [pickupStoreId, setPickupStoreId] = useState("");
  const [savedMethods, setSavedMethods] = useState([]);
  const [paymentMethodsMeta, setPaymentMethodsMeta] = useState([]);
  const [razorpayInfo, setRazorpayInfo] = useState({
    configured: false,
    demoMode: true,
  });
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupError, setSetupError] = useState("");
  const [paymentChoice, setPaymentChoice] = useState("new");
  const [cardholderName, setCardholderName] = useState(null);
  const [cardNumber, setCardNumber] = useState("");
  const [expMonth, setExpMonth] = useState("");
  const [expYear, setExpYear] = useState("");
  const [cvc, setCvc] = useState("");
  const [pendingOrder, setPendingOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const idempotencyKey = useRef(makeIdempotencyKey());

  const years = useMemo(() => {
    const start = new Date().getFullYear();
    return Array.from({ length: 16 }, (_, index) => String(start + index));
  }, []);

  const loadPickupStores = useCallback(async () => {
    await Promise.resolve();
    setStoresLoading(true);
    setStoresError("");
    try {
      const data = await storesApi.list({ pickup: 1 });
      setStores(Array.isArray(data) ? data : []);
    } catch (err) {
      setStores([]);
      setStoresError(
        extractErrorMessage(
          err,
          "We couldn't load collection stores. Please try again.",
        ),
      );
    } finally {
      setStoresLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    const loadPickupOptions = async () => {
      await Promise.resolve();
      if (!active) return;
      setStoresLoading(true);
      setStoresError("");
      try {
        const data = await storesApi.list({ pickup: 1 });
        if (!active) return;
        setStores(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!active) return;
        setStores([]);
        setStoresError(
          extractErrorMessage(
            err,
            "We couldn't load collection stores. Please try again.",
          ),
        );
      } finally {
        if (active) setStoresLoading(false);
      }
    };
    loadPickupOptions();
    const loadSetup = async () => {
      await Promise.resolve();
      if (!active) return;
      setSetupLoading(true);
      setSetupError("");
      try {
        const [saved, meta] = await Promise.all([
          paymentsApi.savedMethods(),
          paymentsApi.methods(),
        ]);
        if (!active) return;
        const savedList = Array.isArray(saved) ? saved : [];
        const methods = Array.isArray(meta?.methods) ? meta.methods : [];
        setSavedMethods(savedList);
        setPaymentMethodsMeta(methods);
        setRazorpayInfo({
          configured: Boolean(meta?.razorpay?.configured),
          demoMode: meta?.razorpay?.demo_mode ?? true,
        });
        const paypalEnabled = methods.some(
          (method) => method.id === "paypal" && method.enabled,
        );
        const preferred =
          savedList.find((method) => method.is_default) || savedList[0];
        if (
          preferred &&
          (preferred.method_type !== "paypal" || paypalEnabled)
        ) {
          setPaymentChoice(`saved:${preferred.id}`);
        } else {
          setPaymentChoice("new");
        }
      } catch (err) {
        if (!active) return;
        setSetupError(
          extractErrorMessage(
            err,
            "Saved payment methods couldn't be loaded. You can still pay with a new card.",
          ),
        );
      } finally {
        if (active) setSetupLoading(false);
      }
    };
    loadSetup();
    return () => {
      active = false;
    };
  }, [user, loadPickupStores]);

  const shippingValues = {
    fullName: shippingForm.fullName ?? user?.full_name ?? "",
    email: shippingForm.email ?? user?.email ?? "",
    addressLine1: shippingForm.addressLine1,
    addressLine2: shippingForm.addressLine2,
    city: shippingForm.city,
    postcode: shippingForm.postcode,
    country: shippingForm.country,
  };
  const effectiveCardholder = cardholderName ?? user?.full_name ?? "";
  const isPickup = fulfilment === "pickup";
  const effectiveShipping = isPickup ? 0 : shipping;
  const effectiveTotal = Math.max(0, total - shipping + effectiveShipping);
  const selectedStore = stores.find(
    (store) => String(store.id) === String(pickupStoreId),
  );
  const paypalEnabled = paymentMethodsMeta.some(
    (method) => method.id === "paypal" && method.enabled,
  );
  const codEnabled = paymentMethodsMeta.some(
    (method) => method.id === "cod" && method.enabled,
  );
  const razorpayEnabled = paymentMethodsMeta.some(
    (method) => method.id === "razorpay" && method.enabled,
  );
  const selectedSaved =
    savedMethods.find((method) => paymentChoice === `saved:${method.id}`) ||
    null;
  const payingWithPaypal =
    !selectedSaved && paymentChoice === "paypal" && paypalEnabled;
  const payingWithCod =
    !selectedSaved && paymentChoice === "cod" && codEnabled && !isPickup;
  const payingWithRazorpay =
    !selectedSaved && paymentChoice === "razorpay" && razorpayEnabled;
  const payingWithNewCard =
    !selectedSaved &&
    !payingWithPaypal &&
    !payingWithCod &&
    !payingWithRazorpay;

  const resetPendingOrder = () => {
    if (pendingOrder) setPendingOrder(null);
    idempotencyKey.current = makeIdempotencyKey();
  };

  const updateShipping = (event) => {
    const { name, value } = event.target;
    setShippingForm((current) => ({ ...current, [name]: value }));
    resetPendingOrder();
  };

  const chooseFulfilment = (next) => {
    if (next === fulfilment) return;
    setFulfilment(next);
    if (next === "pickup" && paymentChoice === "cod") {
      setPaymentChoice("new");
    }
    setError("");
    resetPendingOrder();
  };

  const choosePickupStore = (event) => {
    setPickupStoreId(event.target.value);
    setError("");
    resetPendingOrder();
  };

  const choosePayment = (event) => {
    setPaymentChoice(event.target.value);
    setError("");
  };

  const handleCardNumber = (event) => {
    const digits = event.target.value.replace(/\D/g, "").slice(0, 19);
    setCardNumber(digits.replace(/(.{4})/g, "$1 ").trim());
  };

  const handleCvc = (event) => {
    setCvc(event.target.value.replace(/\D/g, "").slice(0, 4));
  };

  const fillDemoCard = () => {
    setPaymentChoice("new");
    setCardholderName(effectiveCardholder || "Demo Fan");
    setCardNumber("4242 4242 4242 4242");
    setExpMonth("12");
    setExpYear(String(new Date().getFullYear() + 5));
    setCvc("123");
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!user) return;
    setError("");
    if (isPickup && !pickupStoreId) {
      setError("Choose a store for Click & Collect before paying.");
      return;
    }
    setSubmitting(true);
    try {
      let order = pendingOrder?.currency === currency ? pendingOrder : null;
      if (pendingOrder && !order) {
        idempotencyKey.current = makeIdempotencyKey();
      }
      if (!order) {
        const itemsPayload = items.map(({ product, size, quantity }) => ({
          product_id: product.id,
          size,
          quantity,
        }));
        const shippingPayload = isPickup
          ? {
              full_name: shippingValues.fullName.trim(),
              email: shippingValues.email.trim(),
            }
          : {
              full_name: shippingValues.fullName.trim(),
              email: shippingValues.email.trim(),
              address_line1: shippingValues.addressLine1.trim(),
              address_line2: shippingValues.addressLine2.trim(),
              city: shippingValues.city.trim(),
              postcode: shippingValues.postcode.trim(),
              country: shippingValues.country.trim() || "United Kingdom",
            };
        const orderPayload = {
          items: itemsPayload,
          shipping: shippingPayload,
          promo_code: promoApplied ? "UNITED10" : "",
          fulfilment,
          currency,
        };
        if (isPickup) orderPayload.pickup_store_id = Number(pickupStoreId);

        const created = await paymentsApi.createOrder(
          orderPayload,
          idempotencyKey.current,
        );
        order = {
          orderNumber: created.order_number,
          total: created.total,
          currency: created.currency || currency,
        };
        setPendingOrder(order);
      }

      let paymentPayload;
      if (selectedSaved) {
        paymentPayload = { saved_method_id: selectedSaved.id };
      } else if (payingWithPaypal) {
        paymentPayload = { method: "paypal" };
      } else if (payingWithRazorpay) {
        const init = await paymentsApi.createRazorpayOrder(order.orderNumber);
        if (init?.demo_mode || !init?.key_id) {
          throw new ApiError(
            "Razorpay is not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to Backend/.env and restart the server.",
            0,
          );
        }
        const checkout = await runRazorpayCheckout({
          key: init.key_id,
          amount: init.amount,
          currency: init.currency,
          name: init.name || "United Store",
          description: init.description || `Order ${order.orderNumber}`,
          order_id: init.razorpay_order_id,
          prefill: init.prefill,
          notes: init.notes,
          theme: { color: "#da291c" },
        });
        paymentPayload = {
          method: "razorpay",
          razorpay_order_id:
            checkout?.razorpay_order_id || init.razorpay_order_id,
          razorpay_payment_id: checkout?.razorpay_payment_id,
          razorpay_signature: checkout?.razorpay_signature,
        };
      } else if (payingWithCod) {
        paymentPayload = { method: "cod" };
      } else {
        paymentPayload = {
          cardholder_name: effectiveCardholder.trim(),
          card_number: cardNumber,
          exp_month: Number(expMonth),
          exp_year: Number(expYear),
          cvc: cvc.trim(),
        };
      }

      const paid = await paymentsApi.payOrder(
        order.orderNumber,
        paymentPayload,
      );
      const expectedStatus = payingWithCod ? "confirmed" : "paid";
      if (paid?.status !== expectedStatus) {
        throw new ApiError(
          payingWithCod
            ? "We couldn't confirm your Cash on Delivery order. Please try again."
            : "Your payment was not completed. Please try again.",
          0,
        );
      }
      setCardNumber("");
      setCvc("");
      onSuccess(paid);
    } catch (err) {
      if (err instanceof ApiError && err.data?.order?.order_number) {
        setPendingOrder({
          orderNumber: err.data.order.order_number,
          total: err.data.order.total,
          currency: err.data.order.currency || currency,
        });
      }
      if (err instanceof ApiError && err.status === 401) {
        setError("Your session has expired. Please sign in again.");
      } else {
        setError(
          extractErrorMessage(
            err,
            "We couldn't complete your payment. Please try again.",
          ),
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (initializing) {
    return (
      <section className="payment-section" aria-label="Secure payment">
        <div className="payment-gate">
          <span
            className="payment-spinner payment-spinner--large"
            aria-hidden="true"
          />
          <p className="payment-loading-text">Checking your secure session…</p>
        </div>
      </section>
    );
  }

  if (!user) {
    const redirect = encodeURIComponent("/cart?checkout=1");
    return (
      <section className="payment-section" aria-label="Secure payment">
        <div className="payment-gate">
          <div className="payment-gate-icon">
            <ion-icon name="lock-closed-outline"></ion-icon>
          </div>
          <p className="eyebrow">Secure payment</p>
          <h2>Sign in to complete your order</h2>
          <p>
            Orders and payment receipts are protected by your United account.
            Sign in or create one in seconds — we&apos;ll take you straight back
            to checkout.
          </p>
          <div className="payment-gate-actions">
            <Link to={`/account?redirect=${redirect}`} className="btn-utd">
              Sign in
              <ion-icon name="arrow-forward-outline"></ion-icon>
            </Link>
            <Link
              to={`/account?mode=register&redirect=${redirect}`}
              className="btn-outline"
            >
              Create account
            </Link>
          </div>
          <div className="payment-gate-perks">
            <span>
              <ion-icon name="shield-checkmark-outline"></ion-icon>
              Protected by JWT authentication
            </span>
            <span>
              <ion-icon name="eye-off-outline"></ion-icon>
              Card details never stored
            </span>
            <span>
              <ion-icon name="storefront-outline"></ion-icon>
              Free Click &amp; Collect available
            </span>
          </div>
          <button type="button" className="text-link" onClick={onBack}>
            <ion-icon name="arrow-back-outline"></ion-icon>
            Back to bag
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="payment-section" aria-label="Secure payment">
      <div className="payment-layout">
        <form className="payment-form" onSubmit={handleSubmit}>
          <div className="payment-card">
            <div className="payment-card-head">
              <div>
                <p className="eyebrow">Step 01</p>
                <h2>Delivery details</h2>
              </div>
              <button
                type="button"
                className="text-link text-link--small"
                onClick={onBack}
              >
                <ion-icon name="arrow-back-outline"></ion-icon>
                Back to bag
              </button>
            </div>

            <div
              className="fulfilment-toggle"
              role="radiogroup"
              aria-label="Delivery method"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!isPickup}
                className={`fulfilment-option ${!isPickup ? "is-active" : ""}`}
                onClick={() => chooseFulfilment("delivery")}
              >
                <ion-icon name="cube-outline"></ion-icon>
                <span>
                  <strong>Delivery</strong>
                  <small>
                    Free over {formatPrice(50)} · 2–4 working days
                  </small>
                </span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={isPickup}
                className={`fulfilment-option ${isPickup ? "is-active" : ""}`}
                onClick={() => chooseFulfilment("pickup")}
              >
                <ion-icon name="storefront-outline"></ion-icon>
                <span>
                  <strong>Click &amp; Collect</strong>
                  <small>Free · usually ready in 2 hours</small>
                </span>
              </button>
            </div>

            {isPickup && (
              <div className="pickup-panel">
                {storesLoading && (
                  <p className="pickup-status">
                    <span className="payment-spinner" aria-hidden="true" />
                    Loading collection stores…
                  </p>
                )}
                {!storesLoading && storesError && (
                  <div className="pickup-error" role="alert">
                    <span>{storesError}</span>
                    <button
                      type="button"
                      className="payment-demo-fill"
                      onClick={loadPickupStores}
                    >
                      Retry
                    </button>
                  </div>
                )}
                {!storesLoading && !storesError && (
                  <label className="payment-field payment-field--full">
                    <span className="field-label">Collection store</span>
                    <select
                      name="pickupStore"
                      value={pickupStoreId}
                      onChange={choosePickupStore}
                      required
                    >
                      <option value="" disabled>
                        Choose a Click &amp; Collect store
                      </option>
                      {stores.map((store) => (
                        <option key={store.id} value={store.id}>
                          {store.name} — {store.city} ({store.postcode})
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {selectedStore && (
                  <div className="pickup-store-preview">
                    <ion-icon name="location-outline"></ion-icon>
                    <div>
                      <strong>{selectedStore.name}</strong>
                      <p>{selectedStore.full_address}</p>
                      {selectedStore.phone && (
                        <p>
                          <a
                            href={`tel:${selectedStore.phone.replace(/\s+/g, "")}`}
                          >
                            {selectedStore.phone}
                          </a>
                        </p>
                      )}
                    </div>
                  </div>
                )}
                <p className="pickup-note">
                  <ion-icon name="information-circle-outline"></ion-icon>
                  We&apos;ll email you when your order is ready. Collection is
                  free on every order — bring your order number and photo ID.
                </p>
              </div>
            )}

            <div className="payment-field-grid">
              <label className="payment-field">
                <span className="field-label">Full name</span>
                <input
                  type="text"
                  name="fullName"
                  value={shippingValues.fullName}
                  onChange={updateShipping}
                  autoComplete="name"
                  placeholder="Ryan Giggs"
                  required
                  minLength={2}
                  maxLength={150}
                />
              </label>
              <label className="payment-field">
                <span className="field-label">Email address</span>
                <input
                  type="email"
                  name="email"
                  value={shippingValues.email}
                  onChange={updateShipping}
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  maxLength={254}
                />
              </label>

              {!isPickup && (
                <>
                  <label className="payment-field payment-field--full">
                    <span className="field-label">Address line 1</span>
                    <input
                      type="text"
                      name="addressLine1"
                      value={shippingValues.addressLine1}
                      onChange={updateShipping}
                      autoComplete="address-line1"
                      placeholder="1 Sir Matt Busby Way"
                      required
                      minLength={4}
                      maxLength={200}
                    />
                  </label>
                  <label className="payment-field payment-field--full">
                    <span className="field-label">
                      Address line 2 <em>Optional</em>
                    </span>
                    <input
                      type="text"
                      name="addressLine2"
                      value={shippingValues.addressLine2}
                      onChange={updateShipping}
                      autoComplete="address-line2"
                      placeholder="Old Trafford"
                      maxLength={200}
                    />
                  </label>
                  <label className="payment-field">
                    <span className="field-label">Town / City</span>
                    <input
                      type="text"
                      name="city"
                      value={shippingValues.city}
                      onChange={updateShipping}
                      autoComplete="address-level2"
                      placeholder="Manchester"
                      required
                      minLength={2}
                      maxLength={100}
                    />
                  </label>
                  <label className="payment-field">
                    <span className="field-label">Postcode</span>
                    <input
                      type="text"
                      name="postcode"
                      value={shippingValues.postcode}
                      onChange={updateShipping}
                      autoComplete="postal-code"
                      placeholder="M16 0RA"
                      required
                      minLength={3}
                      maxLength={20}
                    />
                  </label>
                  <label className="payment-field payment-field--full">
                    <span className="field-label">Country</span>
                    <input
                      type="text"
                      name="country"
                      value={shippingValues.country}
                      onChange={updateShipping}
                      autoComplete="country-name"
                      required
                      maxLength={60}
                    />
                  </label>
                </>
              )}
            </div>
          </div>

          <div className="payment-card payment-card--method">
            <div className="payment-card-head">
              <div>
                <p className="eyebrow">Step 02</p>
                <h2>Payment details</h2>
              </div>
              <span className="payment-secure-badge">
                <ion-icon name="shield-checkmark-outline"></ion-icon>
                Protected
              </span>
            </div>

            {setupLoading && (
              <p className="payment-loading-inline">
                <span className="payment-spinner" aria-hidden="true" />
                Loading your saved payment methods…
              </p>
            )}
            {setupError && (
              <div className="payment-demo-note payment-demo-note--warning">
                <ion-icon name="alert-circle-outline"></ion-icon>
                <p>{setupError}</p>
              </div>
            )}

            <div
              className="payment-choice-list"
              role="radiogroup"
              aria-label="Payment method"
            >
              {savedMethods
                .filter(
                  (method) => method.method_type !== "paypal" || paypalEnabled,
                )
                .map((method) => (
                  <label
                    key={method.id}
                    className={`payment-choice ${
                      paymentChoice === `saved:${method.id}` ? "is-active" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentChoice"
                      value={`saved:${method.id}`}
                      checked={paymentChoice === `saved:${method.id}`}
                      onChange={choosePayment}
                    />
                    <ion-icon
                      name={
                        method.method_type === "paypal"
                          ? "logo-paypal"
                          : "card-outline"
                      }
                    ></ion-icon>
                    <span className="payment-choice-copy">
                      <strong>{savedMethodTitle(method)}</strong>
                      <small>{savedMethodMeta(method)}</small>
                    </span>
                    {method.is_default && (
                      <span className="payment-choice-badge">Default</span>
                    )}
                  </label>
                ))}

              <label
                className={`payment-choice ${
                  paymentChoice === "new" ? "is-active" : ""
                }`}
              >
                <input
                  type="radio"
                  name="paymentChoice"
                  value="new"
                  checked={paymentChoice === "new"}
                  onChange={choosePayment}
                />
                <ion-icon name="card-outline"></ion-icon>
                <span className="payment-choice-copy">
                  <strong>New card</strong>
                  <small>Visa, Mastercard, American Express or Discover</small>
                </span>
              </label>

              {paypalEnabled && (
                <label
                  className={`payment-choice ${
                    paymentChoice === "paypal" ? "is-active" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentChoice"
                    value="paypal"
                    checked={paymentChoice === "paypal"}
                    onChange={choosePayment}
                  />
                  <ion-icon name="logo-paypal"></ion-icon>
                  <span className="payment-choice-copy">
                    <strong>PayPal</strong>
                    <small>Pay with your PayPal account (demo)</small>
                  </span>
                </label>
              )}

              {razorpayEnabled && (
                <label
                  className={`payment-choice ${
                    paymentChoice === "razorpay" ? "is-active" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentChoice"
                    value="razorpay"
                    checked={paymentChoice === "razorpay"}
                    onChange={choosePayment}
                  />
                  <ion-icon name="wallet-outline"></ion-icon>
                  <span className="payment-choice-copy">
                    <strong>Razorpay</strong>
                    <small>
                      UPI, cards, netbanking &amp; wallets
                      {razorpayInfo.demoMode ? " · Setup required" : ""}
                    </small>
                  </span>
                </label>
              )}

              {codEnabled && !isPickup && (
                <label
                  className={`payment-choice ${
                    paymentChoice === "cod" ? "is-active" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentChoice"
                    value="cod"
                    checked={paymentChoice === "cod"}
                    onChange={choosePayment}
                  />
                  <ion-icon name="cash-outline"></ion-icon>
                  <span className="payment-choice-copy">
                    <strong>Cash on Delivery</strong>
                    <small>Pay with cash when your order arrives</small>
                  </span>
                </label>
              )}
            </div>

            {selectedSaved && (
              <div className="saved-method-panel">
                <ion-icon
                  name={
                    selectedSaved.method_type === "paypal"
                      ? "logo-paypal"
                      : "card-outline"
                  }
                ></ion-icon>
                <div>
                  <strong>{savedMethodTitle(selectedSaved)}</strong>
                  <p>
                    {selectedSaved.method_type === "paypal"
                      ? `We'll complete this demo payment with ${selectedSaved.paypal_email}.`
                      : `Saved on your account${savedMethodMeta(selectedSaved) ? ` · ${savedMethodMeta(selectedSaved)}` : ""}. Full card details are never stored.`}
                  </p>
                </div>
              </div>
            )}

            {!selectedSaved && paymentChoice === "paypal" && (
              <div className="saved-method-panel">
                <ion-icon name="logo-paypal"></ion-icon>
                <div>
                  <strong>Pay with PayPal</strong>
                  <p>
                    You&apos;ll approve this payment with PayPal (demo: approved
                    instantly). No real money moves.
                  </p>
                </div>
              </div>
            )}

            {payingWithRazorpay && (
              <div className="saved-method-panel">
                <ion-icon name="wallet-outline"></ion-icon>
                <div>
                  <strong>Pay with Razorpay</strong>
                  {razorpayInfo.demoMode ? (
                    <p>
                      Razorpay keys are not configured on the server yet. Add{" "}
                      <strong>RAZORPAY_KEY_ID</strong> and{" "}
                      <strong>RAZORPAY_KEY_SECRET</strong> to{" "}
                      <code>Backend/.env</code> and restart the server to open
                      the live Razorpay Checkout window.
                    </p>
                  ) : (
                    <p>
                      You&apos;ll complete your{" "}
                      {formatPrice(effectiveTotal)} payment in the secure
                      Razorpay Checkout window using UPI, cards, netbanking or
                      wallets. Your card details never touch our servers.
                    </p>
                  )}
                </div>
              </div>
            )}

            {payingWithCod && (
              <div className="saved-method-panel">
                <ion-icon name="cash-outline"></ion-icon>
                <div>
                  <strong>Cash on Delivery</strong>
                  <p>
                    Pay {formatPrice(effectiveTotal)} in cash to the courier
                    when your order is delivered. No payment is taken online.
                    Cash on Delivery is only available for delivery orders.
                  </p>
                </div>
              </div>
            )}

            {payingWithNewCard && (
              <>
                <div className="payment-method-row">
                  <span className="payment-method is-active">
                    <ion-icon name="card-outline"></ion-icon>
                    Credit / debit card
                  </span>
                  <button
                    type="button"
                    className="payment-demo-fill"
                    onClick={fillDemoCard}
                  >
                    Use demo card
                  </button>
                </div>

                <div className="payment-demo-note">
                  <ion-icon name="information-circle-outline"></ion-icon>
                  <p>
                    Demo payments only — no real charge is made. Use{" "}
                    <strong>4242 4242 4242 4242</strong> to succeed or{" "}
                    <strong>4000 0000 0000 0002</strong> to test a decline. Card
                    numbers and CVCs are never stored.
                  </p>
                </div>

                <div className="payment-field-grid">
                  <label className="payment-field payment-field--full">
                    <span className="field-label">Name on card</span>
                    <input
                      type="text"
                      name="cardholderName"
                      value={effectiveCardholder}
                      onChange={(event) =>
                        setCardholderName(event.target.value)
                      }
                      autoComplete="cc-name"
                      placeholder="Name as it appears on your card"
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
                        value={cardNumber}
                        onChange={handleCardNumber}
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
                      value={expMonth}
                      onChange={(event) => setExpMonth(event.target.value)}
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
                      value={expYear}
                      onChange={(event) => setExpYear(event.target.value)}
                      autoComplete="cc-exp-year"
                      required
                    >
                      <option value="" disabled>
                        YYYY
                      </option>
                      {years.map((year) => (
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
                      value={cvc}
                      onChange={handleCvc}
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      placeholder="123"
                      required
                      minLength={3}
                      maxLength={4}
                    />
                  </label>
                </div>
              </>
            )}

            {savedMethods.length === 0 && !setupLoading && !setupError && (
              <p className="payment-setup-hint">
                <ion-icon name="bookmark-outline"></ion-icon>
                Want faster checkout next time?{" "}
                <Link to="/account">Save a card or PayPal in your account</Link>
                .
              </p>
            )}

            {error && (
              <div className="payment-error" role="alert">
                <ion-icon name="alert-circle-outline"></ion-icon>
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn-utd btn-utd--wide payment-submit"
              disabled={submitting || setupLoading}
            >
              {submitting ? (
                <>
                  <span className="payment-spinner" aria-hidden="true" />
                  {payingWithCod
                    ? "Placing order…"
                    : payingWithRazorpay
                      ? "Opening Razorpay…"
                      : "Processing payment…"}
                </>
              ) : payingWithCod ? (
                <>
                  <ion-icon name="cash-outline"></ion-icon>
                  Place order · Pay {formatPrice(effectiveTotal)} on delivery
                </>
              ) : payingWithRazorpay ? (
                <>
                  <ion-icon name="wallet-outline"></ion-icon>
                  Pay {formatPrice(effectiveTotal)} with Razorpay
                </>
              ) : (
                <>
                  <ion-icon name="lock-closed-outline"></ion-icon>
                  Pay {formatPrice(effectiveTotal)} securely
                </>
              )}
            </button>
          </div>
        </form>

        <aside className="payment-summary">
          <h2>Order summary</h2>
          <ul className="payment-items">
            {items.map((line) => (
              <li key={line.key} className="payment-item">
                <div className="payment-item-img">
                  <img src={line.product.image} alt="" />
                </div>
                <div className="payment-item-info">
                  <strong>{line.product.name}</strong>
                  <span>
                    Size {line.size} · Qty {line.quantity}
                  </span>
                </div>
                <span className="payment-item-price">
                  {formatPrice(line.product.price * line.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="payment-totals">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {promoApplied && (
              <div className="summary-row summary-row--discount">
                <span>Discount (UNITED10)</span>
                <span>−{formatPrice(discount)}</span>
              </div>
            )}
            <div className="summary-row">
              <span>{isPickup ? "Click & Collect" : "Delivery"}</span>
              <span>
                {effectiveShipping === 0
                  ? "Free"
                  : formatPrice(effectiveShipping)}
              </span>
            </div>
            {isPickup && selectedStore && (
              <p className="payment-pickup-summary">
                <ion-icon name="storefront-outline"></ion-icon>
                Collect from {selectedStore.name}, {selectedStore.postcode}
              </p>
            )}
            <div className="summary-total">
              <span>Total</span>
              <strong>{formatPrice(effectiveTotal)}</strong>
            </div>
          </div>

          <ul className="payment-assurances">
            <li>
              <ion-icon name="lock-closed-outline"></ion-icon>
              Secure token-authenticated checkout
            </li>
            <li>
              <ion-icon name="shield-checkmark-outline"></ion-icon>
              Server-verified prices &amp; totals
            </li>
            <li>
              <ion-icon name="eye-off-outline"></ion-icon>
              Card details never stored
            </li>
            {isPickup && (
              <li>
                <ion-icon name="storefront-outline"></ion-icon>
                Click &amp; Collect is always free
              </li>
            )}
          </ul>
        </aside>
      </div>

    </section>
  );
};
