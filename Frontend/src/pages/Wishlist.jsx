import { Link } from "react-router-dom";
import { PRODUCTS } from "../data/products";
import { useStore } from "../context/StoreContext";
import { ProductCard } from "../components/ProductCard";

export const Wishlist = () => {
  const { wishlist } = useStore();
  const products = PRODUCTS.filter((product) => wishlist.includes(product.id));

  return (
    <div className="cart-page">
      <header className="shop-header shop-header--left">
        <p className="eyebrow">Saved for later</p>
        <h1 className="page-title">Wishlist</h1>
        <p className="page-subtitle">
          {products.length > 0
            ? `${products.length} ${products.length === 1 ? "item" : "items"} saved`
            : "Nothing saved yet"}
        </p>
      </header>

      {products.length === 0 ? (
        <div className="empty-state">
          <ion-icon name="heart-outline"></ion-icon>
          <h2>Your wishlist is empty</h2>
          <p>Tap the heart on any product to save it for later.</p>
          <Link to="/jerseys" className="btn-utd">
            Explore the store
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
