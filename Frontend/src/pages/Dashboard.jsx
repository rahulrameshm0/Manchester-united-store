import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import banner from "../assets/utd-img/banner-1.png";
import christmasBanner from "../assets/utd-img/christmas.jpg";
import teamBanner from "../assets/utd-img/image.png";
import homeShirt from "../assets/utd-img/img-1.png";
import retroShirt from "../assets/utd-img/img-3.png";
import { CATEGORIES, PRODUCTS, formatPrice } from "../data/products";
import { ProductCard } from "../components/ProductCard";

const SLIDES = [
  {
    image: banner,
    eyebrow: "25/26 Training Collection",
    title: "Built for the Theatre of Dreams",
    text: "Train like the first team in the new adidas training range.",

    cta: "Shop trainingwear",
    to: "/trainingwear",
  },
  {
    image: christmasBanner,
    eyebrow: "Christmas at United",
    title: "Gifts for the red in your life",
    text: "Scarves, mugs, balls and gift sets — delivered before the big day.",
    cta: "Shop gifts",
    to: "/gifts",
  },
  {
    image: teamBanner,
    eyebrow: "Matchday ready",
    title: "Wear the badge. Back the team.",
    text: "The 25/26 home shirt is here. Get yours before kick-off.",
    cta: "Shop the home kit",
    to: "/jerseys",
  },
];

const TICKER_PHRASES = [
  "Manchester United",
  "Theatre of Dreams",
  "Est. 1878",
  "25/26 Official Kit",
  "Glory Glory Man United",
  "Red Devils",
];

const BENEFITS = [
  {
    icon: "cube-outline",
    title: "Free UK delivery",
    text: "On all orders over £50",
  },
  {
    icon: "shield-checkmark-outline",
    title: "Official merchandise",
    text: "100% authentic, every time",
  },
  {
    icon: "refresh-outline",
    title: "30-day returns",
    text: "Changed your mind? No problem",
  },
  {
    icon: "lock-closed-outline",
    title: "Secure checkout",
    text: "Encrypted payments",
  },
];

const SectionHeader = ({ eyebrow, title, link, linkLabel = "View all" }) => (
  <div className="section-head">
    <div>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="section-title">{title}</h2>
    </div>
    {link && (
      <Link to={link} className="text-link">
        {linkLabel}
        <ion-icon name="arrow-forward-outline"></ion-icon>
      </Link>
    )}
  </div>
);

const PAGE_LOADED_AT = Date.now();
const SALE_ENDS_AT = PAGE_LOADED_AT + 15 * 24 * 60 * 60 * 1000;

const useCountdown = () => {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, SALE_ENDS_AT - PAGE_LOADED_AT),
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setRemaining(Math.max(0, SALE_ENDS_AT - Date.now()));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const totalSeconds = Math.floor(remaining / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
};

export const Dashboard = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const countdown = useCountdown();

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % SLIDES.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(
      () => setCurrentIndex((prev) => (prev + 1) % SLIDES.length),
      6000,
    );
    return () => clearInterval(timer);
  }, [paused]);

  const newArrivals = PRODUCTS.filter(
    (product) => product.isNew && product.category !== "Auctions",
  ).slice(0, 4);
  const favourites = PRODUCTS.filter(
    (product) => product.category !== "Auctions" && !product.isNew,
  )
    .sort((a, b) => b.reviews - a.reviews)
    .slice(0, 4);
  const giftIdeas = PRODUCTS.filter(
    (product) =>
      product.category === "Gifts" || product.category === "Accessories",
  ).slice(0, 3);

  return (
    <div className="home">
      <section
        className="hero"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-label="Featured collections"
      >
        <div className="hero-slide" key={currentIndex}>
          <img src={SLIDES[currentIndex].image} alt="" />
          <div className="hero-overlay" />
          <div className="hero-copy">
            <p className="eyebrow">{SLIDES[currentIndex].eyebrow}</p>
            <h1>{SLIDES[currentIndex].title}</h1>
            <p>{SLIDES[currentIndex].text}</p>
            <Link to={SLIDES[currentIndex].to} className="btn-utd">
              {SLIDES[currentIndex].cta}
              <ion-icon name="arrow-forward-outline"></ion-icon>
            </Link>
          </div>
        </div>

        <button
          type="button"
          onClick={prevSlide}
          className="hero-arrow hero-arrow--prev"
          aria-label="Previous slide"
        >
          <ion-icon name="chevron-back-outline"></ion-icon>
        </button>
        <button
          type="button"
          onClick={nextSlide}
          className="hero-arrow hero-arrow--next"
          aria-label="Next slide"
        >
          <ion-icon name="chevron-forward-outline"></ion-icon>
        </button>

        <div className="hero-dots">
          {SLIDES.map((slide, index) => (
            <button
              key={slide.title}
              type="button"
              className={`hero-dot ${index === currentIndex ? "is-active" : ""}`}
              onClick={() => setCurrentIndex(index)}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === currentIndex}
            />
          ))}
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[0, 1].map((group) => (
            <div className="ticker-group" key={group}>
              {TICKER_PHRASES.map((phrase) => (
                <span key={`${group}-${phrase}`}>
                  {phrase}
                  <i className="ticker-dot" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="benefits" aria-label="Why shop with us">
        {BENEFITS.map((benefit) => (
          <div key={benefit.title} className="benefit">
            <ion-icon name={benefit.icon}></ion-icon>
            <div>
              <h3>{benefit.title}</h3>
              <p>{benefit.text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="section">
        <SectionHeader
          eyebrow="Find your fit"
          title="Shop by category"
          link="/jerseys"
          linkLabel="Shop all"
        />
        <div className="category-grid">
          {CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              to={`/${category.slug}`}
              className="category-tile"
            >
              <img src={category.image} alt="" loading="lazy" />
              <div className="category-tile-body">
                <h3>{category.name}</h3>
                <p>{category.blurb}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeader
          eyebrow="Fresh in"
          title="New arrivals"
          link="/jerseys"
        />
        <div className="product-grid">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="section">
        <div className="promo-grid">
          <Link to="/jerseys" className="promo-card promo-card--red">
            <img src={homeShirt} alt="Manchester United 25/26 home shirt" />
            <div className="promo-copy">
              <p className="eyebrow">The new home kit</p>
              <h2>This is how we rise</h2>
              <p>
                Wear the 25/26 home shirt and back the team from the stands.
              </p>
              <span className="text-link">
                Shop the home kit
                <ion-icon name="arrow-forward-outline"></ion-icon>
              </span>
            </div>
          </Link>
          <Link to="/retro" className="promo-card promo-card--dark">
            <img src={retroShirt} alt="Manchester United retro shirt" />
            <div className="promo-copy">
              <p className="eyebrow">Icons of the past</p>
              <h2>Retro, reissued</h2>
              <p>Nineties classics, faithful reproductions. Limited stock.</p>
              <span className="text-link">
                Shop retro
                <ion-icon name="arrow-forward-outline"></ion-icon>
              </span>
            </div>
          </Link>
        </div>
      </section>

      <section className="section">
        <SectionHeader
          eyebrow="Fan favourites"
          title="Most wanted this week"
          link="/sale"
          linkLabel="Shop sale"
        />
        <div className="product-grid">
          {favourites.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="section">
        <div className="sale-banner">
          <div>
            <p className="eyebrow">Ends soon</p>
            <h2>Up to 40% off selected lines</h2>
            <p>Last chance to grab trainingwear and gifting at sale prices.</p>
            <Link to="/sale" className="btn-utd btn-utd--light">
              Shop the sale
            </Link>
          </div>
          <div className="countdown" aria-label="Sale countdown">
            {[
              { label: "Days", value: countdown.days },
              { label: "Hours", value: countdown.hours },
              { label: "Mins", value: countdown.minutes },
              { label: "Secs", value: countdown.seconds },
            ].map((unit) => (
              <div key={unit.label} className="countdown-unit">
                <strong>{String(unit.value).padStart(2, "0")}</strong>
                <span>{unit.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHeader
          eyebrow="For the red in your life"
          title="Gift ideas"
          link="/gifts"
        />
        <div className="gift-grid">
          {giftIdeas.map((product) => (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              className="gift-card"
            >
              <img src={product.image} alt={product.name} loading="lazy" />
              <div>
                <h3>{product.name}</h3>
                <p>{formatPrice(product.price)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};
