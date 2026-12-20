import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ProductCard } from "./ProductCard";

export const ProductRail = ({
  title,
  link,
  linkLabel = "View all",
  products,
  tabs,
  activeTab,
  onTabChange,
  center = false,
  children,
}) => {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateArrows = () => {
    const track = trackRef.current;
    if (!track) return;
    setCanScrollLeft(track.scrollLeft > 4);
    setCanScrollRight(
      track.scrollLeft + track.clientWidth < track.scrollWidth - 4,
    );
  };

  useEffect(() => {
    updateArrows();
    const track = trackRef.current;
    if (!track) return undefined;
    track.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", updateArrows);
    return () => {
      track.removeEventListener("scroll", updateArrows);
      window.removeEventListener("resize", updateArrows);
    };
  }, [products]);

  const scrollByCard = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector(".product-card");
    const amount = card
      ? card.getBoundingClientRect().width + 16
      : track.clientWidth * 0.8;
    track.scrollBy({ left: amount * direction, behavior: "smooth" });
  };

  return (
    <section
      className={`section product-rail-section ${
        center ? "product-rail-section--center" : ""
      }`}
    >
      <div className="rail-head">
        <div className="rail-head-copy">
          <h2 className="section-title">{title}</h2>
          {children}
        </div>
        <div className="rail-head-actions">
          <div className="rail-arrows">
            <button
              type="button"
              className="rail-arrow"
              onClick={() => scrollByCard(-1)}
              disabled={!canScrollLeft}
              aria-label="Previous products"
            >
              <ion-icon name="chevron-back-outline"></ion-icon>
            </button>
            <button
              type="button"
              className="rail-arrow"
              onClick={() => scrollByCard(1)}
              disabled={!canScrollRight}
              aria-label="Next products"
            >
              <ion-icon name="chevron-forward-outline"></ion-icon>
            </button>
          </div>
          {link && (
            <Link to={link} className="text-link">
              {linkLabel}
              <ion-icon name="arrow-forward-outline"></ion-icon>
            </Link>
          )}
        </div>
      </div>

      {tabs && (
        <div className="rail-tabs" role="tablist" aria-label={title}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`rail-tab ${activeTab === tab.id ? "is-active" : ""}`}
              onClick={() => onTabChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className="product-rail-track" ref={trackRef}>
        {products.map((product) => (
          <div className="product-rail-item" key={product.id}>
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
};
