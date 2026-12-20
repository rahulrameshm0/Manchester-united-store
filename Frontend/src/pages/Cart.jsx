import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PaymentSection } from "../components/PaymentSection";
import { useCurrency } from "../context/CurrencyContext";
import { useStore } from "../context/StoreContext";

const FREE_SHIPPING_THRESHOLD = 50;
const SHIPPING_COST = 4.99;

export const Cart = () => {
  const {
    cartItems,
    cartCount,
    cartSubtotal,
    updateQuantity,
    removeFromCart,
    clearCart,
    notify,
  } = useStore();
  const { formatPrice, formatMoney } = useCurrency();
  const [searchParams] = useSearchParams();
  const [checkoutOpen, setCheckoutOpen] = useState(
    () => searchParams.get("checkout") === "1",
  );
  const [promo, setPromo] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(null);

  const discount = promoApplied ? cartSubtotal * 0.1 : 0;
  const shipping =
    cartSubtotal === 0 || cartSubtotal - discount >= FREE_SHIPPING_THRESHOLD
      ? 0
      : SHIPPING_COST;
  const discountedSubtotal = Math.max(0, cartSubtotal - discount);
  const total = Math.max(0, cartSubtotal - discount + shipping);
  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - discountedSubtotal,
  );
  const freeShippingProgress = Math.min(
    100,
    Math.round((discountedSubtotal / FREE_SHIPPING_THRESHOLD) * 100),
  );

  const applyPromo = (event) => {
    event.preventDefault();
    if (promo.trim().toUpperCase() === "UNITED10") {
      setPromoApplied(true);
      notify("Promo code applied — 10% off your order");
    } else {
      setPromoApplied(false);
      notify("That promo code isn't valid");
    }
  };

  const openCheckout = () => {
    setCheckoutOpen(true);
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  };

  if (orderPlaced) {
    const payment = orderPlaced.payment;
    const isCashOnDelivery =
      payment?.method === "cod" || orderPlaced.status === "confirmed";
    const paymentLabel = isCashOnDelivery
      ? `Cash on Delivery · ${formatMoney(Number(orderPlaced.total), orderPlaced.currency)} due on delivery`
      : payment
        ? payment.card_last4
          ? `${payment.card_brand} ending ${payment.card_last4}`
          : payment.card_brand
        : "";
    return (
      <div className="empty-state empty-state--page payment-success">
        <ion-icon name="checkmark-circle-outline"></ion-icon>
        <p className="eyebrow">
          {isCashOnDelivery ? "Order confirmed" : "Payment complete"}
        </p>
        <h1>
          {isCashOnDelivery
            ? "Order confirmed — pay cash on delivery"
            : "Payment successful"}
        </h1>
        <p>
          Order <strong>{orderPlaced.order_number}</strong> ·{" "}
          {formatMoney(Number(orderPlaced.total), orderPlaced.currency)}
        </p>
        {payment && (
          <p className="payment-success-card">
            <ion-icon
              name={isCashOnDelivery ? "cash-outline" : "card-outline"}
            ></ion-icon>
            {paymentLabel}
          </p>
        )}
        {orderPlaced.fulfilment === "pickup" && orderPlaced.pickup_store ? (
          <p className="payment-success-pickup">
            <ion-icon name="storefront-outline"></ion-icon>
            <span>
              Ready to collect from <strong>{orderPlaced.pickup_store.name}</strong>
              , {orderPlaced.pickup_store.address_line1},{" "}
              {orderPlaced.pickup_store.city} {orderPlaced.pickup_store.postcode}.
              We&apos;ll email you when your order is ready.
            </span>
          </p>
        ) : (
          <p>
            We&apos;ll deliver your order to{" "}
            {orderPlaced.address_line1}, {orderPlaced.city},{" "}
            {orderPlaced.postcode}.
          </p>
        )}
        <p>
          {isCashOnDelivery
            ? `Your order is confirmed. Please have ${formatMoney(Number(orderPlaced.total), orderPlaced.currency)} in cash ready when your order is delivered. No payment has been taken online.`
            : "Your payment was processed securely. This is a demo storefront, so no real payment has been taken — a confirmation email would normally be on its way."}
        </p>
        <div className="not-found-actions">
          <Link to="/" className="btn-utd">
            Back to the store
          </Link>
          <Link to="/account" className="btn-outline">
            View your orders
          </Link>
        </div>
      </div>
    );
  }

  if (checkoutOpen && cartItems.length > 0) {
    return (
      <div className="cart-page cart-page--checkout">
        <header className="shop-header shop-header--left">
          <p className="eyebrow">Secure checkout</p>
          <h1 className="page-title">Payment</h1>
          <p className="page-subtitle">
            {cartCount} {cartCount === 1 ? "item" : "items"} · Complete your
            delivery and payment details to place your order.
          </p>
        </header>

        <PaymentSection
          items={cartItems}
          subtotal={cartSubtotal}
          discount={discount}
          shipping={shipping}
          total={total}
          promoApplied={promoApplied}
          onBack={() => setCheckoutOpen(false)}
          onSuccess={(paid) => {
            clearCart();
            setOrderPlaced(paid);
            setCheckoutOpen(false);
            notify(
              paid.payment?.method === "cod"
                ? `Order ${paid.order_number} confirmed — pay cash on delivery`
                : `Payment successful — order ${paid.order_number} confirmed`,
            );
          }}
        />
      </div>
    );
  }

  return (
    <div className="cart-page">
      <header className="shop-header shop-header--left">
        <p className="eyebrow">Your bag</p>
        <h1 className="page-title">Shopping bag</h1>
        <p className="page-subtitle">
          {cartCount > 0
            ? `${cartCount} ${cartCount === 1 ? "item" : "items"} ready to go`
            : "Your bag is waiting"}
        </p>
      </header>

      {cartItems.length === 0 ? (
        <div className="empty-state">
          <ion-icon name="bag-outline"></ion-icon>
          <h2>Your bag is empty</h2>
          <p>Fill it with something red — the new home kit is a good start.</p>
          <Link to="/jerseys" className="btn-utd">
            Shop jerseys
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            <div className="shipping-progress" aria-label="Free UK delivery progress">
              <div className="shipping-progress-head">
                <span>
                  <ion-icon
                    name={
                      remainingForFreeShipping > 0
                        ? "cube-outline"
                        : "checkmark-circle-outline"
                    }
                  ></ion-icon>
                  {remainingForFreeShipping > 0
                    ? `You're ${formatPrice(remainingForFreeShipping)} away from free delivery`
                    : "You've unlocked free delivery"}
                </span>
                <span>
                  {formatPrice(Math.min(discountedSubtotal, FREE_SHIPPING_THRESHOLD))} /{" "}
                  {formatPrice(FREE_SHIPPING_THRESHOLD)}
                </span>
              </div>
              <div className="shipping-progress-track">
                <span style={{ width: `${freeShippingProgress}%` }} />
              </div>
            </div>

            {cartItems.map((line) => (
              <article key={line.key} className="cart-line">
                <Link
                  to={`/product/${line.product.id}`}
                  className="cart-line-img"
                >
                  <img src={line.product.image} alt={line.product.name} />
                </Link>
                <div className="cart-line-info">
                  <p className="product-cat">{line.product.category}</p>
                  <h2>
                    <Link to={`/product/${line.product.id}`}>
                      {line.product.name}
                    </Link>
                  </h2>
                  <p className="cart-line-meta">Size: {line.size}</p>
                  <p className="cart-line-unit">
                    {formatPrice(line.product.price)} each
                  </p>
                </div>
                <div className="cart-line-actions">
                  <div className="qty-stepper">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(line.key, line.quantity - 1)
                      }
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span>{line.quantity}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(line.key, line.quantity + 1)
                      }
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                  <strong className="cart-line-total">
                    {formatPrice(line.product.price * line.quantity)}
                  </strong>
                  <button
                    type="button"
                    className="remove-link"
                    onClick={() => removeFromCart(line.key)}
                  >
                    Remove
                  </button>
                </div>
              </article>
            ))}

            <div className="cart-items-footer">
              <Link to="/jerseys" className="text-link">
                <ion-icon name="arrow-back-outline"></ion-icon>
                Continue shopping
              </Link>
              <button
                type="button"
                className="remove-link"
                onClick={() => {
                  clearCart();
                  notify("Bag cleared");
                }}
              >
                Clear bag
              </button>
            </div>
          </div>

          <aside className="cart-summary">
            <h2>Order summary</h2>

            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatPrice(cartSubtotal)}</span>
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

            <form className="promo-form" onSubmit={applyPromo}>
              <label className="field-label" htmlFor="promo">
                Promo code
              </label>
              <div>
                <input
                  id="promo"
                  type="text"
                  value={promo}
                  placeholder="Try UNITED10"
                  onChange={(event) => setPromo(event.target.value)}
                />
                <button type="submit" className="btn-outline">
                  Apply
                </button>
              </div>
              {promoApplied && (
                <p className="promo-success">Code applied — 10% off.</p>
              )}
            </form>

            <div className="summary-total">
              <span>Total</span>
              <strong>{formatPrice(total)}</strong>
            </div>
            <p className="tax-note">
              Including VAT. Shipping calculated at checkout.
            </p>

            <button
              type="button"
              className="btn-utd btn-utd--wide"
              onClick={openCheckout}
            >
              Continue to payment
              <ion-icon name="arrow-forward-outline"></ion-icon>
            </button>

            <div className="summary-payments">
              <span>VISA</span>
              <span>Mastercard</span>
              <span>AMEX</span>
              <span>PayPal</span>
              <span>Razorpay</span>
              <span>Cash on Delivery</span>
            </div>
            <p className="summary-note">
              <ion-icon name="shield-checkmark-outline"></ion-icon>
              Secure checkout · Official merchandise
            </p>
          </aside>
        </div>
      )}
    </div>
  );
};
