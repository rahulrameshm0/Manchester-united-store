import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useCurrency } from "../context/CurrencyContext";
import { useStore } from "../context/StoreContext";

export const QuickView = ({ product, onClose }) => {
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const { formatPrice } = useCurrency();
  const [size, setSize] = useState(
    product.sizes.length === 1 ? product.sizes[0] : "",
  );
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const closeButtonRef = useRef(null);

  const saved = wishlist.includes(product.id);
  const discount = product.oldPrice
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const handleAdd = () => {
    if (!size) {
      setError("Please select a size");
      return;
    }
    addToCart(product, size, quantity);
    setError("");
  };

  return createPortal(
    <div
      className="quick-view-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`quick-view-title-${product.id}`}
    >
      <button
        type="button"
        className="quick-view-scrim"
        aria-label="Close quick view"
        onClick={onClose}
      />
      <div className="quick-view-panel">
        <button
          ref={closeButtonRef}
          type="button"
          className="quick-view-close"
          aria-label="Close quick view"
          onClick={onClose}
        >
          <ion-icon name="close-outline"></ion-icon>
        </button>

        <div className="quick-view-media">
          <img src={product.image} alt={product.name} />
          <div className="product-badges">
            {discount > 0 ? (
              <span className="badge-pill badge-pill--sale">-{discount}%</span>
            ) : (
              product.badge && (
                <span className="badge-pill">{product.badge}</span>
              )
            )}
          </div>
        </div>

        <div className="quick-view-body">
          <p className="eyebrow">{product.category}</p>
          <h2 id={`quick-view-title-${product.id}`}>{product.name}</h2>

          <div className="product-rating">
            <span className="stars" aria-hidden="true">
              {"★".repeat(Math.round(product.rating))}
            </span>
            <span>
              {product.rating.toFixed(1)} · {product.reviews} reviews
            </span>
          </div>

          <div className="product-price quick-view-price">
            <span className={product.oldPrice ? "price price--sale" : "price"}>
              {formatPrice(product.price)}
            </span>
            {product.oldPrice && (
              <span className="price-old">{formatPrice(product.oldPrice)}</span>
            )}
          </div>

          <p className="quick-view-desc">{product.description}</p>

          {product.sizes.length > 1 ? (
            <div className="size-block">
              <div className="size-block-head">
                <span className="field-label">Size</span>
              </div>
              <div className="size-options">
                {product.sizes.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`size-option ${size === option ? "is-selected" : ""}`}
                    onClick={() => {
                      setSize(option);
                      setError("");
                    }}
                    aria-pressed={size === option}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {error && <p className="field-error">{error}</p>}
            </div>
          ) : (
            <p className="one-size">One size</p>
          )}

          <div className="quick-view-actions">
            <div className="qty-stepper" aria-label="Quantity">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.min(9, value + 1))}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
            <button
              type="button"
              className="btn-utd quick-view-add"
              onClick={handleAdd}
            >
              Add to bag
              <ion-icon name="bag-outline"></ion-icon>
            </button>
            <button
              type="button"
              className={`wish-btn wish-btn--inline ${saved ? "is-saved" : ""}`}
              onClick={() => toggleWishlist(product)}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              aria-pressed={saved}
            >
              <ion-icon name={saved ? "heart" : "heart-outline"}></ion-icon>
            </button>
          </div>

          <Link
            to={`/product/${product.id}`}
            className="text-link quick-view-link"
            onClick={onClose}
          >
            View full details
            <ion-icon name="arrow-forward-outline"></ion-icon>
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
};
