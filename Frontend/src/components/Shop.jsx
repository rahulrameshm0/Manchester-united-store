import { useMemo, useState } from "react";
import { PRODUCTS } from "../data/products";
import { useCurrency } from "../context/CurrencyContext";
import { ProductCard } from "./ProductCard";

const PRICE_RANGES = [
  { id: "all", min: 0, max: Infinity },
  { id: "under-25", min: 0, max: 25 },
  { id: "25-50", min: 25, max: 50 },
  { id: "50-100", min: 50, max: 100 },
  { id: "over-100", min: 100, max: Infinity },
];

const priceRangeLabel = (range, formatPrice) => {
  if (range.id === "all") return "All prices";
  if (range.id === "under-25") return `Under ${formatPrice(range.max)}`;
  if (range.id === "over-100") return `${formatPrice(range.min)}+`;
  return `${formatPrice(range.min)} – ${formatPrice(range.max)}`;
};

const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "discount", label: "Biggest discount" },
  { id: "reviews", label: "Most reviewed" },
  { id: "rating", label: "Top rated" },
  { id: "newest", label: "Newest" },
];

const discountPercent = (product) =>
  product.oldPrice
    ? 1 - product.price / product.oldPrice
    : 0;

export const Shop = ({
  eyebrow = "Official Store",
  title,
  subtitle,
  category,
  searchQuery = "",
  saleOnly = false,
  newOnly = false,
}) => {
  const { formatPrice } = useCurrency();
  const [priceRange, setPriceRange] = useState("all");
  const [size, setSize] = useState("all");
  const [colour, setColour] = useState("all");
  const [onSale, setOnSale] = useState(saleOnly);
  const [sort, setSort] = useState("featured");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const catalogue = useMemo(() => {
    let items = PRODUCTS.filter((product) => product.category !== "Auctions");
    if (category) {
      items = items.filter((product) => product.category === category);
    }
    if (saleOnly) {
      items = items.filter((product) => product.oldPrice);
    }
    if (newOnly) {
      items = items.filter((product) => product.isNew);
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      items = items.filter((product) =>
        `${product.name} ${product.category} ${product.description}`
          .toLowerCase()
          .includes(query),
      );
    }
    return items;
  }, [category, searchQuery, saleOnly, newOnly]);

  const availableSizes = useMemo(
    () => [...new Set(catalogue.flatMap((product) => product.sizes))],
    [catalogue],
  );

  const availableColours = useMemo(
    () => [...new Set(catalogue.flatMap((product) => product.colours || []))],
    [catalogue],
  );

  const products = useMemo(() => {
    const range = PRICE_RANGES.find((item) => item.id === priceRange);
    let items = catalogue.filter((product) => {
      const inRange =
        !range ||
        range.id === "all" ||
        (product.price >= range.min && product.price < range.max);
      const matchesSize = size === "all" || product.sizes.includes(size);
      const matchesColour =
        colour === "all" || (product.colours || []).includes(colour);
      const matchesSale = !onSale || Boolean(product.oldPrice);
      return inRange && matchesSize && matchesColour && matchesSale;
    });

    switch (sort) {
      case "price-asc":
        items = [...items].sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        items = [...items].sort((a, b) => b.price - a.price);
        break;
      case "discount":
        items = [...items].sort(
          (a, b) => discountPercent(b) - discountPercent(a),
        );
        break;
      case "reviews":
        items = [...items].sort((a, b) => b.reviews - a.reviews);
        break;
      case "rating":
        items = [...items].sort((a, b) => b.rating - a.rating);
        break;
      case "newest":
        items = [...items].sort(
          (a, b) => Number(b.isNew || 0) - Number(a.isNew || 0),
        );
        break;
      default:
        break;
    }
    return items;
  }, [catalogue, priceRange, size, colour, onSale, sort]);

  const activeFilterCount = [
    priceRange !== "all",
    size !== "all",
    colour !== "all",
    onSale && !saleOnly,
  ].filter(Boolean).length;

  const hasFilters = activeFilterCount > 0;

  const resetFilters = () => {
    setPriceRange("all");
    setSize("all");
    setColour("all");
    setOnSale(false);
  };

  return (
    <section className="shop-section">
      <header className="shop-header">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </header>

      <div className="shop-toolbar">
        <p className="result-count">
          <strong>{products.length}</strong>{" "}
          {products.length === 1 ? "product" : "products"}
        </p>
        <div className="toolbar-actions">
          <button
            type="button"
            className="filter-toggle"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
          >
            <ion-icon name="options-outline"></ion-icon>
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>
          <label className="sort-control">
            <span>Sort</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              {SORTS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="shop-layout">
        <aside className={`filter-panel ${filtersOpen ? "is-open" : ""}`}>
          <div className="filter-panel-head">
            <h2>Filters</h2>
            <button
              type="button"
              className="filter-close"
              onClick={() => setFiltersOpen(false)}
              aria-label="Close filters"
            >
              <ion-icon name="close-outline"></ion-icon>
            </button>
          </div>

          <fieldset className="filter-group">
            <legend>Price</legend>
            {PRICE_RANGES.map((range) => (
              <label key={range.id} className="filter-option">
                <input
                  type="radio"
                  name="price"
                  value={range.id}
                  checked={priceRange === range.id}
                  onChange={() => setPriceRange(range.id)}
                />
                <span>{priceRangeLabel(range, formatPrice)}</span>
              </label>
            ))}
          </fieldset>

          <fieldset className="filter-group">
            <legend>Size</legend>
            <div className="size-chips">
              <button
                type="button"
                className={`size-chip ${size === "all" ? "is-active" : ""}`}
                onClick={() => setSize("all")}
              >
                All
              </button>
              {availableSizes.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`size-chip ${size === option ? "is-active" : ""}`}
                  onClick={() => setSize(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          </fieldset>

          {availableColours.length > 1 && (
            <fieldset className="filter-group">
              <legend>Colour</legend>
              <div className="size-chips">
                <button
                  type="button"
                  className={`size-chip ${colour === "all" ? "is-active" : ""}`}
                  onClick={() => setColour("all")}
                >
                  All
                </button>
                {availableColours.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`size-chip colour-chip ${
                      colour === option ? "is-active" : ""
                    }`}
                    onClick={() => setColour(option)}
                    aria-pressed={colour === option}
                  >
                    <span
                      className={`colour-dot colour-dot--${option.toLowerCase()}`}
                      aria-hidden="true"
                    />
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {!saleOnly && (
            <fieldset className="filter-group">
              <legend>Offers</legend>
              <label className="filter-option">
                <input
                  type="checkbox"
                  checked={onSale}
                  onChange={(event) => setOnSale(event.target.checked)}
                />
                <span>On sale only</span>
              </label>
            </fieldset>
          )}

          {hasFilters && (
            <button type="button" className="reset-filters" onClick={resetFilters}>
              Clear filters
            </button>
          )}
        </aside>

        {filtersOpen && (
          <button
            type="button"
            className="filter-scrim"
            aria-label="Close filters"
            onClick={() => setFiltersOpen(false)}
          />
        )}

        <div className="shop-results">
          {products.length > 0 ? (
            <div className="product-grid">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <ion-icon name="search-outline"></ion-icon>
              <h2>No products found</h2>
              <p>
                Try adjusting your filters
                {searchQuery ? ` or searching for something else` : ""}.
              </p>
              <button type="button" className="btn-utd" onClick={resetFilters}>
                Reset filters
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
