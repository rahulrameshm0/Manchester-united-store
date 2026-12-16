import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  findProduct,
  formatPrice,
  getRelatedProducts,
} from "../data/products";
import { useStore } from "../context/StoreContext";
import { ProductCard } from "../components/ProductCard";

export const Product = () => {
  const { id } = useParams();
  const product = findProduct(id);
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const [size, setSize] = useState(product?.sizes.length === 1 ? product.sizes[0] : "");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [openPanel, setOpenPanel] = useState("details");

  if (!product) {
    return (
      <div className="empty-state empty-state--page">
        <ion-icon name="shirt-outline"></ion-icon>
        <h1>Product not found</h1>
        <p>That item may have sold out or moved.</p>
        <Link to="/jerseys" className="btn-utd">
          Continue shopping
        </Link>
      </div>
    );
  }

  const saved = wishlist.includes(product.id);
  const discount = product.oldPrice
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;
  const related = getRelatedProducts(product);

  const handleAdd = () => {
    if (!size) {
      setError("Please select a size");
      return;
    }
    addToCart(product, size, quantity);
    setError("");
  };

  const panels = [
    {
      id: "details",
      title: "Product details",
      content: (
        <ul className="detail-list">
          {product.details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      ),
    },
    {
      id: "delivery",
      title: "Delivery & returns",
      content: (
        <ul className="detail-list">
          <li>Free UK delivery on orders over £50</li>
          <li>Standard delivery in 2–4 working days</li>
          <li>Free returns within 30 days</li>
          <li>International delivery available at checkout</li>
        </ul>
      ),
    },
    {
      id: "care",
      title: "Care guide",
      content: (
        <ul className="detail-list">
          <li>Machine wash at 30°C</li>
          <li>Do not bleach, tumble dry or iron the crest</li>
          <li>Wash inside out with similar colours</li>
        </ul>
      ),
    },
  ];

  return (
    <div className="product-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ion-icon name="chevron-forward-outline"></ion-icon>
        <Link to={`/${product.category.toLowerCase().replace(/\s+/g, "-")}`}>
          {product.category}
        </Link>
        <ion-icon name="chevron-forward-outline"></ion-icon>
        <span>{product.name}</span>
      </nav>

      <div className="product-detail">
        <div className="product-gallery">
          <img src={product.image} alt={product.name} />
          <div className="product-badges">
            {product.badge && (
              <span className="badge-pill">{product.badge}</span>
            )}
            {discount > 0 && (
              <span className="badge-pill badge-pill--sale">-{discount}%</span>
            )}
          </div>
        </div>

        <div className="product-purchase">
          <p className="eyebrow">{product.category}</p>
          <h1>{product.name}</h1>

          <div className="product-rating product-rating--large">
            <span className="stars" aria-hidden="true">
              {"★".repeat(Math.round(product.rating))}
            </span>
            <span>
              {product.rating.toFixed(1)} · {product.reviews} reviews
            </span>
          </div>

          <div className="product-price product-price--large">
            <span className={product.oldPrice ? "price price--sale" : "price"}>
              {formatPrice(product.price)}
            </span>
            {product.oldPrice && (
              <>
                <span className="price-old">{formatPrice(product.oldPrice)}</span>
                <span className="save-tag">Save {formatPrice(product.oldPrice - product.price)}</span>
              </>
            )}
          </div>
          <p className="tax-note">Including VAT</p>

          <p className="product-description">{product.description}</p>

          {product.sizes.length > 1 ? (
            <div className="size-block">
              <div className="size-block-head">
                <span className="field-label">Size</span>
                <Link to="/help/sizes" className="text-link text-link--small">
                  Size guide
                </Link>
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

          <div className="purchase-actions">
            <div className="qty-stepper" aria-label="Quantity">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span aria-live="polite">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.min(9, value + 1))}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
            <button type="button" className="btn-utd btn-utd--wide" onClick={handleAdd}>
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

          <ul className="purchase-perks">
            <li>
              <ion-icon name="cube-outline"></ion-icon>
              Free delivery over £50
            </li>
            <li>
              <ion-icon name="refresh-outline"></ion-icon>
              30-day free returns
            </li>
            <li>
              <ion-icon name="shield-checkmark-outline"></ion-icon>
              Official merchandise
            </li>
          </ul>

          <div className="accordion">
            {panels.map((panel) => (
              <div key={panel.id} className="accordion-item">
                <button
                  type="button"
                  className="accordion-trigger"
                  aria-expanded={openPanel === panel.id}
                  onClick={() =>
                    setOpenPanel((current) =>
                      current === panel.id ? "" : panel.id,
                    )
                  }
                >
                  {panel.title}
                  <ion-icon
                    name={
                      openPanel === panel.id
                        ? "remove-outline"
                        : "add-outline"
                    }
                  ></ion-icon>
                </button>
                {openPanel === panel.id && (
                  <div className="accordion-panel">{panel.content}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section section--tight">
          <div className="section-head">
            <div>
              <p className="eyebrow">Complete the look</p>
              <h2 className="section-title">You may also like</h2>
            </div>
            <Link
              to={`/${product.category.toLowerCase().replace(/\s+/g, "-")}`}
              className="text-link"
            >
              View all
              <ion-icon name="arrow-forward-outline"></ion-icon>
            </Link>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
