import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError, extractErrorMessage, paymentsApi } from "../lib/api";
import { formatPrice } from "../data/products";

const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: String(index + 1).padStart(2, "0"),
}));

const makeIdempotencyKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? `utd-${crypto.randomUUID()}`
    : `utd-${Date.now()}-${Math.random().toString(16).slice(2)}`;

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
  const [shippingForm, setShippingForm] = useState({
    fullName: null,
    email: null,
    addressLine1: "",
    addressLine2: "",
    city: "",
    postcode: "",
    country: "United Kingdom",
  });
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

  const updateShipping = (event) => {
    const { name, value } = event.target;
    setShippingForm((current) => ({ ...current, [name]: value }));
  };

  const handleCardNumber = (event) => {
    const digits = event.target.value.replace(/\D/g, "").slice(0, 19);
    setCardNumber(digits.replace(/(.{4})/g, "$1 ").trim());
  };

  const handleCvc = (event) => {
    setCvc(event.target.value.replace(/\D/g, "").slice(0, 4));
  };

  const fillDemoCard = () => {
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
    setSubmitting(true);
    try {
      let order = pendingOrder;
      if (!order) {
        const itemsPayload = items.map(({ product, size, quantity }) => ({
          product_id: product.id,
          size,
          quantity,
        }));
        const created = await paymentsApi.createOrder(
          {
            items: itemsPayload,
            shipping: {
              full_name: shippingValues.fullName.trim(),
              email: shippingValues.email.trim(),
              address_line1: shippingValues.addressLine1.trim(),
              address_line2: shippingValues.addressLine2.trim(),
              city: shippingValues.city.trim(),
              postcode: shippingValues.postcode.trim(),
              country: shippingValues.country.trim() || "United Kingdom",
            },
            promo_code: promoApplied ? "UNITED10" : "",
          },
          idempotencyKey.current,
        );
        order = {
          orderNumber: created.order_number,
          total: created.total,
        };
        setPendingOrder(order);
      }

      const paid = await paymentsApi.payOrder(order.orderNumber, {
        cardholder_name: effectiveCardholder.trim(),
        card_number: cardNumber,
        exp_month: Number(expMonth),
        exp_year: Number(expYear),
        cvc: cvc.trim(),
      });

      setCardNumber("");
      setCvc("");
      onSuccess(paid);
    } catch (err) {
      if (err instanceof ApiError && err.data?.order?.order_number) {
        setPendingOrder({
          orderNumber: err.data.order.order_number,
          total: err.data.order.total,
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
          <span className="payment-spinner payment-spinner--large" aria-hidden="true" />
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
                  onChange={(event) => setCardholderName(event.target.value)}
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

            {error && (
              <div className="payment-error" role="alert">
                <ion-icon name="alert-circle-outline"></ion-icon>
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn-utd btn-utd--wide payment-submit"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="payment-spinner" aria-hidden="true" />
                  Processing payment…
                </>
              ) : (
                <>
                  <ion-icon name="lock-closed-outline"></ion-icon>
                  Pay {formatPrice(total)} securely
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
              <span>Delivery</span>
              <span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <strong>{formatPrice(total)}</strong>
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
          </ul>
        </aside>
      </div>
    </section>
  );
};
