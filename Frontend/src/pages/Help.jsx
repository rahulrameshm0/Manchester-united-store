import { Link, useParams } from "react-router-dom";

const HELP_CONTENT = {
  collect: {
    title: "Click & Collect",
    intro:
      "Order online, collect free from an official Manchester United store — usually ready within two hours during opening hours.",
    sections: [
      {
        heading: "How it works",
        body: "Add your items to the bag and choose Click & Collect at checkout. Pick your preferred store from the store locator. We'll email you as soon as your order is ready to collect.",
      },
      {
        heading: "Collection",
        body: "Bring your order number and photo ID to the collection point. If someone else is collecting for you, forward them your order confirmation. Click & Collect is always free — no delivery charge applies.",
      },
      {
        heading: "Returns",
        body: "Changed your mind? Return unused items with tags attached within 30 days at any store or by post. Personalised shirts and auction lots are excluded.",
      },
    ],
  },
  delivery: {
    title: "Delivery & returns",
    intro:
      "Everything you need to know about getting your United order to your door — and sending it back if it isn't right.",
    sections: [
      {
        heading: "UK delivery",
        body: "Standard delivery is free on orders over £50 and £4.99 otherwise. Orders placed before 2pm on a working day are usually delivered within 2–4 working days.",
      },
      {
        heading: "Click & Collect",
        body: "Prefer to pick it up? Choose Click & Collect at checkout and select a store. Collection is free on every order and usually ready within two hours during opening hours.",
      },
      {
        heading: "International delivery",
        body: "We ship worldwide. Delivery times and costs are calculated at checkout based on your destination. Customs charges may apply on arrival.",
      },
      {
        heading: "Returns",
        body: "Changed your mind? Return unused items with tags attached within 30 days for a full refund. Personalised shirts and auction lots are excluded.",
      },
    ],
  },
  sizes: {
    title: "Size guide",
    intro:
      "Our kits are designed with a slim, athletic fit. If you prefer a more relaxed feel, size up.",
    sections: [
      {
        heading: "Adult shirts",
        body: "S – 36–38in chest · M – 38–40in · L – 40–42in · XL – 42–44in · XXL – 44–46in.",
      },
      {
        heading: "Junior shirts",
        body: "7–8Y · 9–10Y · 11–12Y · 13–14Y. Junior sizing follows age ranges with room to grow.",
      },
      {
        heading: "Accessories",
        body: "Mugs, scarves and gifts are one size. Scarves measure approximately 140cm x 20cm.",
      },
    ],
  },
  contact: {
    title: "Contact us",
    intro:
      "Our supporter services team is here seven days a week. We usually reply within one working day.",
    sections: [
      {
        heading: "Email",
        body: "support@unitedstore.example — include your order number if you have one.",
      },
      {
        heading: "Phone",
        body: "0161 000 0000 · Monday to Friday, 8am–8pm · Saturday and Sunday, 9am–5pm.",
      },
      {
        heading: "Live chat",
        body: "Available in the bottom corner of the store during opening hours.",
      },
    ],
  },
  faqs: {
    title: "FAQs",
    intro: "The quick answers to the questions we hear most often.",
    sections: [
      {
        heading: "Are your products official?",
        body: "Yes. Every item in the store is official Manchester United merchandise sourced through licensed partners.",
      },
      {
        heading: "Can I personalise a shirt?",
        body: "Name and number printing is available on selected shirts at checkout. Personalised items cannot be returned.",
      },
      {
        heading: "How do auctions work?",
        body: "Register, place a bid above the current highest amount, and wait for the clock to run down. Winners are contacted by email.",
      },
      {
        heading: "Which payment methods do you accept?",
        body: "Visa, Mastercard, American Express, Discover and PayPal. Save a card or PayPal account in your account payment setup for faster checkout. This demo store takes no real payments.",
      },
    ],
  },
  terms: {
    title: "Terms of use",
    intro:
      "This is a demonstration storefront built as a learning project. No real orders are processed and no payments are taken.",
    sections: [
      {
        heading: "Demo content",
        body: "Products, prices, orders and account details are for demonstration only. Account information is stored locally in your browser.",
      },
      {
        heading: "Club trademarks",
        body: "Manchester United names, crests and imagery belong to their respective owners and are used here for educational purposes.",
      },
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro:
      "This demo does not send your data to a server. Cart, wishlist and account details are saved in your browser's local storage only.",
    sections: [
      {
        heading: "What we store",
        body: "Your bag, wishlist and a display name/email for the demo account. You can clear it at any time by clearing site data.",
      },
      {
        heading: "Third parties",
        body: "No analytics or advertising trackers are included in this project.",
      },
    ],
  },
  cookies: {
    title: "Cookie policy",
    intro:
      "The demo uses local storage rather than tracking cookies to remember your bag and wishlist.",
    sections: [
      {
        heading: "Essential storage",
        body: "Cart and wishlist entries are kept in local storage so your selections survive a page refresh.",
      },
      {
        heading: "Managing storage",
        body: "You can clear this data through your browser settings at any time.",
      },
    ],
  },
};

export const Help = () => {
  const { topic = "faqs" } = useParams();
  const content = HELP_CONTENT[topic] || HELP_CONTENT.faqs;

  return (
    <div className="help-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ion-icon name="chevron-forward-outline"></ion-icon>
        <span>{content.title}</span>
      </nav>

      <header className="shop-header shop-header--left">
        <p className="eyebrow">Help centre</p>
        <h1 className="page-title">{content.title}</h1>
        <p className="page-subtitle">{content.intro}</p>
      </header>

      <div className="help-content">
        {content.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            <p>{section.body}</p>
          </section>
        ))}
      </div>

      <div className="help-footer">
        <p>Still need a hand?</p>
        <Link to="/help/contact" className="btn-utd">
          Contact supporter services
        </Link>
      </div>
    </div>
  );
};
