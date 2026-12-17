import { Link } from "react-router-dom";

const FOOTER_COLUMNS = [
  {
    title: "Top Categories",
    links: [
      { label: "New In", to: "/new-in" },
      { label: "Kits", to: "/jerseys" },
      { label: "Training", to: "/trainingwear" },
      { label: "Fashion", to: "/new-fashion" },
      { label: "Retro", to: "/retro" },
      { label: "Gifts", to: "/gifts" },
      { label: "Sale", to: "/sale" },
    ],
  },
  {
    title: "More Categories",
    links: [
      { label: "Accessories", to: "/accessories" },
      { label: "Auctions", to: "/auctions" },
      { label: "My Account", to: "/account" },
      { label: "Wishlist", to: "/wishlist" },
    ],
  },
  {
    title: "Customer Care",
    links: [
      { label: "Help", to: "/help" },
      { label: "FAQs", to: "/help/faqs" },
      { label: "Delivery & Shipping", to: "/help/delivery" },
      { label: "Size Guide", to: "/help/sizes" },
      { label: "Contact Us", to: "/help/contact" },
    ],
  },
  {
    title: "Explore Manchester United",
    links: [
      {
        label: "Manchester United Official",
        href: "https://www.manutd.com/",
      },
      { label: "Memberships", href: "https://www.manutd.com/" },
      { label: "Tickets", href: "https://www.manutd.com/" },
      { label: "Store Location", href: "https://www.manutd.com/" },
    ],
  },
];

const LEGAL_LINKS = [
  { label: "Terms", to: "/help/terms" },
  { label: "Privacy", to: "/help/privacy" },
  { label: "Cookies", to: "/help/cookies" },
];

export const Footer = () => {
  return (
    <footer className="site-footer">
      <h2 className="sr-only">Footer</h2>

      <div className="footer-main">
        {FOOTER_COLUMNS.map((column) => (
          <div key={column.title} className="footer-column">
            <h3>{column.title}</h3>
            <ul>
              {column.links.map((link) => (
                <li key={link.label}>
                  {link.href ? (
                    <a href={link.href} target="_blank" rel="noopener noreferrer">
                      {link.label}
                    </a>
                  ) : (
                    <Link to={link.to}>{link.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="footer-meta">
        <div className="footer-legal">
          {LEGAL_LINKS.map((link) => (
            <Link key={link.label} to={link.to}>
              {link.label}
            </Link>
          ))}
          <Link to="/help/faqs">Terms of Sale</Link>
        </div>

        <div className="footer-social-payments">
          <div className="social-links" aria-label="Social media">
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
          <div className="payment-badges" aria-label="Payment methods">
            <span>VISA</span>
            <span>Mastercard</span>
            <span>AMEX</span>
            <span>PayPal</span>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <img
          src="/img/logo-trident.svg"
          alt=""
          width="44"
          height="45"
          className="footer-trident"
        />
        <p>© {new Date().getFullYear()} Manchester United. All rights reserved.</p>
      </div>
    </footer>
  );
};
