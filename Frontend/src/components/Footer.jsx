import { useState } from "react";
import { Link } from "react-router-dom";
import logo from "../assets/utd-img/utd-icon.png";
import { useStore } from "../context/StoreContext";

const FOOTER_COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "Jerseys", to: "/jerseys" },
      { label: "Trainingwear", to: "/trainingwear" },
      { label: "New Fashion", to: "/new-fashion" },
      { label: "Retro", to: "/retro" },
      { label: "Accessories", to: "/accessories" },
      { label: "Gifts", to: "/gifts" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Delivery & Returns", to: "/help/delivery" },
      { label: "Size Guide", to: "/help/sizes" },
      { label: "Track Your Order", to: "/account" },
      { label: "Contact Us", to: "/help/contact" },
      { label: "FAQs", to: "/help/faqs" },
    ],
  },
  {
    title: "The Club",
    links: [
      { label: "Manchester United", to: "/" },
      { label: "Auctions", to: "/auctions" },
      { label: "Membership", to: "/account" },
      { label: "Stadium Tours", to: "/" },
      { label: "Foundation", to: "/" },
    ],
  },
];

export const Footer = () => {
  const { notify } = useStore();
  const [email, setEmail] = useState("");

  const subscribe = (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    notify("You're on the list. Welcome to the United family!");
    setEmail("");
  };

  return (
    <footer className="site-footer">
      <div className="footer-newsletter">
        <div>
          <p className="eyebrow">United direct</p>
          <h2>Be first through the door</h2>
          <p>
            Early access to drops, exclusive offers and matchday updates — straight
            to your inbox.
          </p>
        </div>
        <form className="newsletter-form" onSubmit={subscribe}>
          <label className="sr-only" htmlFor="newsletter-email">
            Email address
          </label>
          <input
            id="newsletter-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Your email address"
          />
          <button type="submit" className="btn-utd btn-utd--light">
            Sign up
          </button>
        </form>
      </div>

      <div className="footer-main">
        <div className="footer-brand">
          <Link to="/" className="brand brand--footer">
            <span>United</span>
            <img src={logo} alt="" />
            <span>Store</span>
          </Link>
          <p>
            The official home of Manchester United merchandise. Wear the badge,
            back the team.
          </p>
          <div className="social-links">
            <a href="https://x.com" aria-label="X">
              <ion-icon name="logo-twitter"></ion-icon>
            </a>
            <a href="https://instagram.com" aria-label="Instagram">
              <ion-icon name="logo-instagram"></ion-icon>
            </a>
            <a href="https://youtube.com" aria-label="YouTube">
              <ion-icon name="logo-youtube"></ion-icon>
            </a>
            <a href="https://facebook.com" aria-label="Facebook">
              <ion-icon name="logo-facebook"></ion-icon>
            </a>
          </div>
        </div>

        {FOOTER_COLUMNS.map((column) => (
          <div key={column.title} className="footer-column">
            <h3>{column.title}</h3>
            <ul>
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} United Store. Demo storefront project.</p>
        <div className="footer-legal">
          <Link to="/help/terms">Terms</Link>
          <Link to="/help/privacy">Privacy</Link>
          <Link to="/help/cookies">Cookies</Link>
        </div>
        <div className="payment-badges" aria-label="Payment methods">
          <span>VISA</span>
          <span>Mastercard</span>
          <span>AMEX</span>
          <span>PayPal</span>
        </div>
      </div>
    </footer>
  );
};
