import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { PRODUCTS } from "../data/products";
import { useStore } from "../context/StoreContext";
import { useCurrency } from "../context/CurrencyContext";
import { CurrencyMenu } from "./CurrencyMenu";

const NAV_LINKS = [
  { label: "New In", to: "/new-in" },
  { label: "Jerseys", to: "/jerseys" },
  { label: "Trainingwear", to: "/trainingwear" },
  { label: "Fashion", to: "/new-fashion", badge: "New" },
  { label: "Retro", to: "/retro" },
  { label: "Accessories", to: "/accessories" },
  { label: "Gifts", to: "/gifts" },
  { label: "Auctions", to: "/auctions" },
  { label: "Sale", to: "/sale" },
];

const PROMOS = [
  {
    text: "The perfect gift for every Red. Up to 40% off Christmas.",
    cta: "SHOP NOW",
    to: "/sale",
  },
  {
    text: "New In – United Topps Trading team set.",
    cta: "SHOP NOW",
    to: "/accessories",
  },
];

const MEGA_MENUS = {
  "/new-in": {
    heading: "Just landed",
    blurb:
      "The newest arrivals across kits, trainingwear, fashion and fan favourites.",
    links: [
      { label: "New Jerseys", to: "/jerseys" },
      { label: "New Trainingwear", to: "/trainingwear" },
      { label: "New Fashion", to: "/new-fashion" },
      { label: "All New In", to: "/new-in" },
    ],
  },
  "/jerseys": {
    heading: "26/27 Official Kit",
    blurb:
      "The new home, away and third jerseys — engineered for matchday and made for the stands.",
    links: [
      { label: "Home Jersey", to: "/jerseys" },
      { label: "Away & Third", to: "/jerseys" },
      { label: "Women's & Juniors", to: "/jerseys" },
      { label: "Authentic Range", to: "/jerseys" },
      { label: "All Jerseys", to: "/jerseys" },
    ],
  },
  "/trainingwear": {
    heading: "Train like the first team",
    blurb:
      "adidas training tops, tracksuits and jackets as worn at Carrington.",
    links: [
      { label: "Training Tops", to: "/trainingwear" },
      { label: "Tracksuits", to: "/trainingwear" },
      { label: "Jackets", to: "/trainingwear" },
      { label: "All Trainingwear", to: "/trainingwear" },
    ],
  },
  "/new-fashion": {
    heading: "Off-pitch essentials",
    blurb: "Clean polos, lifestyle layers and everyday United style.",
    links: [
      { label: "New In", to: "/new-fashion" },
      { label: "Polos", to: "/new-fashion" },
      { label: "Jackets", to: "/new-fashion" },
      { label: "All Fashion", to: "/new-fashion" },
    ],
  },
  "/retro": {
    heading: "Icons of the past",
    blurb: "Faithful reproductions of the shirts that made United history.",
    links: [
      { label: "Classic Jerseys", to: "/retro" },
      { label: "90s Archive", to: "/retro" },
      { label: "Limited Reissues", to: "/retro" },
      { label: "All Retro", to: "/retro" },
    ],
  },
  "/accessories": {
    heading: "Everyday red devil",
    blurb: "Mugs, caps and matchday accessories to wear your colours daily.",
    links: [
      { label: "Drinkware", to: "/accessories" },
      { label: "Bags & Caps", to: "/accessories" },
      { label: "Collectibles", to: "/accessories" },
      { label: "All Accessories", to: "/accessories" },
    ],
  },
  "/gifts": {
    heading: "For the red in your life",
    blurb: "Thoughtful gifts and stocking fillers for every United supporter.",
    links: [
      { label: "Gifts Under £25", to: "/gifts" },
      { label: "Gift Sets", to: "/gifts" },
      { label: "Christmas Shop", to: "/gifts" },
      { label: "All Gifts", to: "/gifts" },
    ],
  },
  "/sale": {
    heading: "Your favourite United offers",
    blurb: "Limited-time savings across kits, trainingwear and gifting.",
    links: [
      { label: "Up to 40% Off", to: "/sale" },
      { label: "Kits", to: "/sale" },
      { label: "Trainingwear", to: "/sale" },
      { label: "All Sale", to: "/sale" },
    ],
  },
};

const megaProductsFor = (to) => {
  if (to === "/new-in") {
    return PRODUCTS.filter((product) => product.isNew).slice(0, 3);
  }
  if (to === "/sale") {
    return PRODUCTS.filter((product) => product.oldPrice).slice(0, 3);
  }
  if (to === "/new-fashion") {
    return PRODUCTS.filter(
      (product) => product.category === "New Fashion",
    ).slice(0, 3);
  }
  const categoryMap = {
    "/jerseys": "Jerseys",
    "/trainingwear": "Trainingwear",
    "/retro": "Retro",
    "/accessories": "Accessories",
    "/gifts": "Gifts",
  };
  const category = categoryMap[to];
  return category
    ? PRODUCTS.filter((product) => product.category === category).slice(0, 3)
    : [];
};

export const Navbar = () => {
  const { cartCount, wishlistCount } = useStore();
  const { formatPrice } = useCurrency();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [hoveredMenu, setHoveredMenu] = useState(null);
  const [promoIndex, setPromoIndex] = useState(0);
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
        setHoveredMenu(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setPromoIndex((index) => (index + 1) % PROMOS.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen || searchOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen, searchOpen]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return PRODUCTS.slice(0, 3);
    return PRODUCTS.filter((product) =>
      `${product.name} ${product.category} ${product.description} ${(
        product.colours || []
      ).join(" ")}`
        .toLowerCase()
        .includes(term),
    ).slice(0, 6);
  }, [query]);

  const submitSearch = (event) => {
    event.preventDefault();
    const term = query.trim();
    setSearchOpen(false);
    navigate(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
    setQuery("");
  };

  const activeMega = hoveredMenu ? MEGA_MENUS[hoveredMenu] : null;
  const megaProducts = hoveredMenu ? megaProductsFor(hoveredMenu) : [];
  const promo = PROMOS[promoIndex];

  return (
    <>
      <div className="utility-bar">
        <a
          href="https://www.manutd.com/"
          className="utility-link utility-link--manutd"
          target="_blank"
          rel="noopener noreferrer"
        >
          <ion-icon name="globe-outline"></ion-icon>
          manutd.com
        </a>
        <p className="utility-promo" key={promoIndex}>
          <Link to={promo.to}>
            {promo.text} <strong>{promo.cta}</strong>
          </Link>
        </p>
        <div className="utility-right">
          <CurrencyMenu />
          <Link to="/stores">Store locator</Link>
          <Link to="/help">Help</Link>
          <Link to="/help/delivery">Orders &amp; Returns</Link>
        </div>
      </div>

      <header className="site-header" onMouseLeave={() => setHoveredMenu(null)}>
        <div className="header-inner">
          <div className="header-mobile-tools">
            <button
              type="button"
              className="icon-btn menu-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <ion-icon name="menu-outline"></ion-icon>
            </button>
          </div>

          <Link
            to="/"
            className="brand"
            aria-label="Manchester United Online Store"
            onClick={() => {
              setMenuOpen(false);
              setHoveredMenu(null);
            }}
          >
            <img
              className="brand-logo"
              src="/img/logo.svg"
              alt="Manchester United"
            />
            <img
              className="brand-trident"
              src="/img/logo-trident.svg"
              alt="Manchester United"
            />
          </Link>

          <nav className="main-nav" aria-label="Main">
            <ul>
              {NAV_LINKS.map((link) => (
                <li
                  key={link.to}
                  onMouseEnter={() =>
                    setHoveredMenu(MEGA_MENUS[link.to] ? link.to : null)
                  }
                >
                  <NavLink
                    to={link.to}
                    onFocus={() => setHoveredMenu(null)}
                    className={({ isActive }) =>
                      `main-nav-link ${link.highlight ? "is-highlight" : ""} ${
                        isActive ? "is-active" : ""
                      }`
                    }
                  >
                    <span className="main-nav-label">
                      {link.badge && (
                        <span className="nav-badge">{link.badge}</span>
                      )}
                      {link.label}
                    </span>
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
              onClick={() => {
                setSearchOpen(true);
                setHoveredMenu(null);
              }}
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
              {cartCount > 0 && (
                <span className="count-badge">{cartCount}</span>
              )}
            </Link>
          </div>
        </div>

        {activeMega && (
          <div
            className="mega-menu"
            onMouseEnter={() => setHoveredMenu(hoveredMenu)}
          >
            <div className="mega-menu-inner">
              <div className="mega-menu-copy">
                <h3>{activeMega.heading}</h3>
                <p>{activeMega.blurb}</p>
                <Link
                  to={hoveredMenu}
                  className="text-link"
                  onClick={() => setHoveredMenu(null)}
                >
                  Shop all
                  <ion-icon name="arrow-forward-outline"></ion-icon>
                </Link>
              </div>
              <ul className="mega-menu-links">
                {activeMega.links.map((item) => (
                  <li key={item.label}>
                    <Link to={item.to} onClick={() => setHoveredMenu(null)}>
                      {item.label}
                      <ion-icon name="chevron-forward-outline"></ion-icon>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mega-menu-products">
                {megaProducts.map((product) => (
                  <Link
                    key={product.id}
                    to={`/product/${product.id}`}
                    className="mega-product"
                    onClick={() => setHoveredMenu(null)}
                  >
                    <img src={product.image} alt="" loading="lazy" />
                    <span>{product.name}</span>
                    <strong>{formatPrice(product.price)}</strong>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {menuOpen && (
        <div className="mobile-drawer-root">
          <button
            type="button"
            className="drawer-scrim"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="mobile-drawer" aria-label="Mobile navigation">
            <div className="drawer-head">
              <Link
                to="/"
                className="drawer-brand"
                onClick={() => setMenuOpen(false)}
              >
                <img src="/img/logo-trident.svg" alt="Manchester United" />
              </Link>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
              >
                <ion-icon name="close-outline"></ion-icon>
              </button>
            </div>
            <nav aria-label="Mobile">
              <ul className="drawer-nav">
                {NAV_LINKS.map((link) => (
                  <li key={link.to}>
                    <NavLink
                      to={link.to}
                      onClick={() => setMenuOpen(false)}
                      className={({ isActive }) =>
                        `drawer-nav-link ${isActive ? "is-active" : ""}`
                      }
                    >
                      <span>
                        {link.label}
                        {link.badge && (
                          <span className="drawer-badge">{link.badge}</span>
                        )}
                      </span>
                      <ion-icon name="chevron-forward-outline"></ion-icon>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="drawer-footer">
              <CurrencyMenu variant="drawer" />
              <Link to="/account" onClick={() => setMenuOpen(false)}>
                <ion-icon name="person-outline"></ion-icon>
                My Account
              </Link>
              <Link to="/wishlist" onClick={() => setMenuOpen(false)}>
                <ion-icon name="heart-outline"></ion-icon>
                Wishlist
              </Link>
              <Link to="/stores" onClick={() => setMenuOpen(false)}>
                <ion-icon name="storefront-outline"></ion-icon>
                Store locator
              </Link>
              <Link to="/help" onClick={() => setMenuOpen(false)}>
                <ion-icon name="help-circle-outline"></ion-icon>
                Help
              </Link>
            </div>
          </aside>
        </div>
      )}

      {searchOpen && (
        <div
          className="search-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Search products"
        >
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
                placeholder="Search jerseys, trainingwear, gifts…"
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
                  No products match “{query.trim()}”. Try “jersey” or “retro”.
                </p>
              )}
              {query.trim() && (
                <button
                  type="button"
                  className="search-all"
                  onClick={submitSearch}
                >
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
