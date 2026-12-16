import { Link, useNavigate } from "react-router-dom";
import { formatPrice } from "../data/products";
import { useStore } from "../context/StoreContext";

export const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlist } = useStore();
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
          {product.badge && (
            <span
              className={`badge-pill ${
                discount ? "badge-pill--sale" : ""
              }`}
            >
              {discount ? `-${discount}%` : product.badge}
            </span>
          )}
          {product.isNew && !discount && (
            <span className="badge-pill badge-pill--new">New</span>
          )}
        </div>
        <button
          type="button"
          className={`wish-btn ${saved ? "is-saved" : ""}`}
          aria-label={
            saved ? `Remove ${product.name} from wishlist` : `Save ${product.name}`
          }
          aria-pressed={saved}
          onClick={() => toggleWishlist(product)}
        >
          <ion-icon name={saved ? "heart" : "heart-outline"}></ion-icon>
        </button>
        <button
          type="button"
          className="quick-add"
          onClick={handleQuickAdd}
        >
          {singleSize ? "Add to bag" : "Select size"}
        </button>
      </div>

      <div className="product-info">
        <p className="product-cat">{product.category}</p>
        <h3 className="product-name">
          <Link to={`/product/${product.id}`}>{product.name}</Link>
        </h3>
        <div className="product-rating">
          <span className="stars" aria-hidden="true">
            {"★".repeat(Math.round(product.rating))}
          </span>
          <span>
            {product.rating.toFixed(1)} ({product.reviews})
          </span>
        </div>
        <div className="product-price">
          <span className={product.oldPrice ? "price price--sale" : "price"}>
            {formatPrice(product.price)}
          </span>
          {product.oldPrice && (
            <span className="price-old">{formatPrice(product.oldPrice)}</span>
          )}
        </div>
      </div>
    </article>
  );
};
