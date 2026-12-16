import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import banner from "../assets/utd-img/utd-icon.png";
import { PRODUCTS, formatPrice } from "../data/products";
import { useStore } from "../context/StoreContext";

const NAV_LINKS = [
  { label: "Jerseys", to: "/jerseys" },
  { label: "Trainingwear", to: "/trainingwear" },
  { label: "New Fashion", to: "/new-fashion" },
  { label: "Retro", to: "/retro" },
  { label: "Accessories", to: "/accessories" },
  { label: "Gifts", to: "/gifts" },
  { label: "Auctions", to: "/auctions" },
  { label: "Sale", to: "/sale", highlight: true },
];

export const Navbar = () => {
  const { cartCount, wishlistCount } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchInput = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (searchOpen) {
      searchInput.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return PRODUCTS.slice(0, 3);
    return PRODUCTS.filter((product) =>
      `${product.name} ${product.category}`.toLowerCase().includes(term),
    ).slice(0, 6);
  }, [query]);

  const submitSearch = (event) => {
    event.preventDefault();
    const term = query.trim();
    setSearchOpen(false);
    navigate(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
    setQuery("");
  };

  return (
    <>
      <div className="announce-bar">
        <p>
          <span>Free UK delivery on orders over £50</span>
          <span className="announce-divider" aria-hidden="true">
            •
          </span>
          <span>Official Manchester United merchandise</span>
        </p>
      </div>

      <header className="site-header">
        <div className="header-inner">
          <button
            type="button"
            className="icon-btn menu-btn"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            <ion-icon name={menuOpen ? "close-outline" : "menu-outline"}></ion-icon>
          </button>

          <Link to="/" className="brand" aria-label="United Store home" onClick={() => setMenuOpen(false)}>
            <span>United</span>
            <img src={banner} alt="" />
            <span>Store</span>
          </Link>

          <nav className="main-nav" aria-label="Main">
            <ul>
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    className={({ isActive }) =>
                      `main-nav-link ${link.highlight ? "is-highlight" : ""} ${
                        isActive ? "is-active" : ""
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              aria-label="Search"
              onClick={() => setSearchOpen(true)}
            >
              <ion-icon name="search-outline"></ion-icon>
            </button>
            <Link to="/account" className="icon-btn" aria-label="Your account">
              <ion-icon name="person-outline"></ion-icon>
            </Link>
            <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
              <ion-icon name="heart-outline"></ion-icon>
              {wishlistCount > 0 && (
                <span className="count-badge">{wishlistCount}</span>
              )}
            </Link>
            <Link to="/cart" className="icon-btn" aria-label="Shopping bag">
              <ion-icon name="bag-outline"></ion-icon>
              {cartCount > 0 && <span className="count-badge">{cartCount}</span>}
            </Link>
          </div>
        </div>

        {menuOpen && (
          <nav className="mobile-nav" aria-label="Mobile">
            <ul>
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `mobile-nav-link ${
                        link.highlight ? "is-highlight" : ""
                      } ${isActive ? "is-active" : ""}`
                    }
                  >
                    {link.label}
                    <ion-icon name="chevron-forward-outline"></ion-icon>
                  </NavLink>
                </li>
              ))}
              <li>
                <NavLink
                  to="/account"
                  className="mobile-nav-link"
                  onClick={() => setMenuOpen(false)}
                >
                  My Account
                  <ion-icon name="chevron-forward-outline"></ion-icon>
                </NavLink>
              </li>
            </ul>
          </nav>
        )}
      </header>

      {searchOpen && (
        <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Search products">
          <button
            type="button"
            className="search-scrim"
            aria-label="Close search"
            onClick={() => setSearchOpen(false)}
          />
          <div className="search-panel">
            <form className="search-form" onSubmit={submitSearch}>
              <ion-icon name="search-outline"></ion-icon>
              <input
                ref={searchInput}
                type="search"
                value={query}
                placeholder="Search shirts, trainingwear, gifts…"
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search products"
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
              >
                <ion-icon name="close-outline"></ion-icon>
              </button>
            </form>

            <div className="search-results">
              <p className="search-label">
                {query.trim() ? "Results" : "Popular right now"}
              </p>
              {results.length > 0 ? (
                results.map((product) => (
                  <Link
                    key={product.id}
                    to={`/product/${product.id}`}
                    className="search-result"
                    onClick={() => setSearchOpen(false)}
                  >
                    <img src={product.image} alt="" />
                    <span>
                      <strong>{product.name}</strong>
                      <small>{product.category}</small>
                    </span>
                    <span className="search-price">
                      {formatPrice(product.price)}
                    </span>
                  </Link>
                ))
              ) : (
                <p className="search-empty">
                  No products match “{query.trim()}”. Try “shirt” or “retro”.
                </p>
              )}
              {query.trim() && (
                <button type="button" className="search-all" onClick={submitSearch}>
                  View all results
                  <ion-icon name="arrow-forward-outline"></ion-icon>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
