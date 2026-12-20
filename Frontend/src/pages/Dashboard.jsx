import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import banner from "../assets/utd-img/banner-1.png";
import christmasBanner from "../assets/utd-img/christmas.jpg";
import teamBanner from "../assets/utd-img/image.png";
import homeJersey from "../assets/utd-img/img-1.png";
import giftImg from "../assets/utd-img/img-4.png";
import retroJersey from "../assets/utd-img/img-3.png";
import { CATEGORIES, PRODUCTS, findProduct } from "../data/products";
import { ProductRail } from "../components/ProductRail";
import { useCurrency } from "../context/CurrencyContext";
import { useStore } from "../context/StoreContext";

const SLIDES = [
  {
    image: banner,
    eyebrow: "26/27 Training Collection",
    title: "Built for the Theatre of Dreams",
    text: "Train like the first team in the new adidas training range.",
    cta: "Shop trainingwear",
    to: "/trainingwear",
  },
  {
    image: christmasBanner,
    eyebrow: "Christmas at United",
    title: "The perfect gift for every Red",
    text: "Scarves, mugs, balls and gift sets — delivered before the big day.",
    cta: "Shop gifts",
    to: "/gifts",
  },
  {
    image: teamBanner,
    eyebrow: "Matchday ready",
    title: "Wear the badge. Back the team.",
    text: "The 26/27 official kit is here. Get yours for matchday.",
    cta: "Shop the home kit",
    to: "/jerseys",
  },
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

const RAIL_TABS = [
  { id: "new-in", label: "New In" },
  { id: "Jerseys", label: "Jerseys" },
  { id: "Trainingwear", label: "Trainingwear" },
  { id: "Fashion", label: "Fashion" },
  { id: "Retro", label: "Retro" },
  { id: "Gifts", label: "Gifts" },
];

const HERO_QUICKLINKS = [
  {
    title: "Gifting",
    sub: "Shop Now",
    to: "/gifts",
    image: giftImg,
  },
  {
    title: "Kit",
    sub: "Up to 40% Off",
    to: "/jerseys",
    image: homeJersey,
  },
  {
    title: "New In",
    sub: "adidas x Manchester United",
    to: "/new-in",
    image: retroJersey,
  },
];

const OFFER_TABS = [
  { id: "all", label: "Up to 40% Off" },
  { id: "Jerseys", label: "Up to 40% Off Jerseys" },
  { id: "Trainingwear", label: "Up to 40% Off Trainingwear" },
  { id: "Fashion", label: "Up to 40% Off Fashion" },
  { id: "Gifts", label: "Up to 40% Off Gifting" },
];

const SectionHeader = ({ eyebrow, title, link, linkLabel = "View all" }) => (
  <div className="section-head">
    <div>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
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
  const { recentlyViewed } = useStore();
  const { formatPrice } = useCurrency();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [activeTab, setActiveTab] = useState("new-in");
  const [offerTab, setOfferTab] = useState("all");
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
      6500,
    );
    return () => clearInterval(timer);
  }, [paused]);

  const catalogue = PRODUCTS.filter((product) => product.category !== "Auctions");

  const railProducts = catalogue
    .filter((product) => {
      if (activeTab === "new-in") return product.isNew;
      if (activeTab === "Fashion") return product.category === "New Fashion";
      return product.category === activeTab;
    })
    .slice(0, 8);

  const offerProducts = catalogue
    .filter((product) => {
      if (!product.oldPrice) return false;
      if (offerTab === "all") return true;
      if (offerTab === "Fashion") return product.category === "New Fashion";
      if (offerTab === "Gifts") return product.category === "Gifts";
      return product.category === offerTab;
    })
    .slice(0, 8);
  const giftIdeas = catalogue
    .filter(
      (product) =>
        product.category === "Gifts" || product.category === "Accessories",
    )
    .slice(0, 4);
  const recentProducts = recentlyViewed.map(findProduct).filter(Boolean);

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
        <span className="hero-counter" aria-hidden="true">
          0{currentIndex + 1} / 0{SLIDES.length}
        </span>

        <div className="hero-quicklinks">
          {HERO_QUICKLINKS.map((item) => (
            <Link key={item.title} to={item.to} className="hero-quicklink">
              <span className="hero-quicklink-thumb">
                <img src={item.image} alt="" loading="lazy" />
              </span>
              <span className="hero-quicklink-copy">
                <strong>{item.title}</strong>
                <span className="hero-quicklink-sub">
                  {item.sub}
                  <ion-icon name="arrow-forward-outline"></ion-icon>
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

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

      <ProductRail
        title="Your favourite United offers"
        link="/sale"
        linkLabel="View all"
        products={offerProducts}
        tabs={OFFER_TABS}
        activeTab={offerTab}
        onTabChange={setOfferTab}
        center
      />

      <section className="section">
        <SectionHeader
          title="Shop by category"
          link="/jerseys"
          linkLabel="View all"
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

      <ProductRail
        title="New in: 26/27 Official Collection"
        link="/new-in"
        products={railProducts}
        tabs={RAIL_TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {recentProducts.length > 0 && (
        <ProductRail
          title="Pick up where you left off"
          link="/new-in"
          linkLabel="Discover more"
          products={recentProducts}
        />
      )}

      <section className="section">
        <div className="promo-grid promo-grid--editorial">
          <Link to="/jerseys" className="promo-card promo-card--overlay">
            <img src={teamBanner} alt="Manchester United 26/27 home jersey" />
            <div className="promo-copy">
              <p className="eyebrow">The new home kit</p>
              <h2>This is how we rise</h2>
              <p>Wear the 26/27 home jersey and back the team from the stands.</p>
              <span className="text-link">
                Shop the home kit
                <ion-icon name="arrow-forward-outline"></ion-icon>
              </span>
            </div>
          </Link>
          <Link to="/retro" className="promo-card promo-card--overlay">
            <img src={christmasBanner} alt="Manchester United Christmas gifts" />
            <div className="promo-copy">
              <p className="eyebrow">Christmas at United</p>
              <h2>Gifts for every Red</h2>
              <p>From matchday essentials to stocking fillers — wrapped in red.</p>
              <span className="text-link">
                Shop gifting
                <ion-icon name="arrow-forward-outline"></ion-icon>
              </span>
            </div>
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="customise-strip">
          <div className="customise-strip-media">
            <img src={homeJersey} alt="Personalise your Manchester United jersey" loading="lazy" />
          </div>
          <div className="customise-strip-copy">
            <p className="eyebrow">Make it yours</p>
            <h2>Personalise your jersey</h2>
            <p>
              Add your name and number to the 26/27 home jersey. Printed in
              official club lettering and delivered straight to your door.
            </p>
            <Link to="/jerseys" className="btn-utd btn-utd--light">
              Personalise now
              <ion-icon name="arrow-forward-outline"></ion-icon>
            </Link>
          </div>
          <img
            className="customise-strip-retro"
            src={retroJersey}
            alt=""
            aria-hidden="true"
            loading="lazy"
          />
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
              <ion-icon name="arrow-forward-outline"></ion-icon>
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
        <SectionHeader title="The Ultimate Gift for Every Red" link="/gifts" />
        <div className="gift-grid">
          {giftIdeas.map((product) => (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              className="gift-card"
            >
              <div className="gift-card-media">
                <img src={product.image} alt={product.name} loading="lazy" />
              </div>
              <div className="gift-card-body">
                <p className="gift-card-cat">{product.category}</p>
                <h3>{product.name}</h3>
                <p className="gift-card-price">{formatPrice(product.price)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};
