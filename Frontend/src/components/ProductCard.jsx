import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCurrency } from "../context/CurrencyContext";
import { useStore } from "../context/StoreContext";
import { QuickView } from "./QuickView";

export const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const { formatPrice } = useCurrency();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const closeQuickView = useCallback(() => setQuickViewOpen(false), []);
  const saved = wishlist.includes(product.id);
  const discount = product.oldPrice
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;
  const singleSize = product.sizes.length === 1;

  const handleQuickAdd = () => {
    if (singleSize) {
      addToCart(product, product.sizes[0], 1);
    } else {
      navigate(`/product/${product.id}`);
    }
  };

  return (
    <>
      <article className="product-card">
        <div className="product-media">
          <Link
            to={`/product/${product.id}`}
            className="product-media-link"
            aria-label={product.name}
          >
            <img src={product.image} alt={product.name} loading="lazy" />
          </Link>
          <div className="product-badges">
            {discount > 0 ? (
              <span className="badge-pill badge-pill--sale">-{discount}%</span>
            ) : (
              product.badge && (
                <span className="badge-pill">{product.badge}</span>
              )
            )}
            {product.isNew && discount === 0 && (
              <span className="badge-pill badge-pill--new">New</span>
            )}
            {product.isNew && discount > 0 && (
              <span className="badge-pill badge-pill--new">New</span>
            )}
          </div>
          <button
            type="button"
            className="quick-view-btn"
            onClick={() => setQuickViewOpen(true)}
            aria-label={`Quick view: ${product.name}`}
          >
            <ion-icon name="eye-outline"></ion-icon>
            <span>Quick view</span>
          </button>
          <button
            type="button"
            className={`wish-btn ${saved ? "is-saved" : ""}`}
            aria-label={
              saved
                ? `Remove ${product.name} from wishlist`
                : `Save ${product.name}`
            }
            aria-pressed={saved}
            onClick={() => toggleWishlist(product)}
          >
            <ion-icon name={saved ? "heart" : "heart-outline"}></ion-icon>
          </button>
          <button type="button" className="quick-add" onClick={handleQuickAdd}>
            {singleSize ? "Add to bag" : "Select size"}
          </button>
        </div>

        <div className="product-info">
          <div className="product-price-row">
            <div className="product-price">
              {product.oldPrice && (
                <span className="price-old">
                  {formatPrice(product.oldPrice)}
                </span>
              )}
              <span
                className={product.oldPrice ? "price price--sale" : "price"}
              >
                {formatPrice(product.price)}
              </span>
            </div>
            <div
              className="product-rating"
              aria-label={`${product.rating} out of 5 stars`}
            >
              <span className="stars" aria-hidden="true">
                ★
              </span>
              <span>{product.rating.toFixed(1)}</span>
            </div>
          </div>
          <h3 className="product-name">
            <Link to={`/product/${product.id}`}>{product.name}</Link>
          </h3>
          <p className="product-cat">{product.category}</p>
          {product.colours?.length > 0 && (
            <div
              className="product-colours"
              aria-label={`Colours: ${product.colours.join(", ")}`}
            >
              {product.colours.slice(0, 4).map((colour) => (
                <span
                  key={colour}
                  className={`colour-dot colour-dot--${colour.toLowerCase()}`}
                  title={colour}
                />
              ))}
            </div>
          )}
        </div>
      </article>

      {quickViewOpen && (
        <QuickView product={product} onClose={closeQuickView} />
      )}
    </>
  );
};
