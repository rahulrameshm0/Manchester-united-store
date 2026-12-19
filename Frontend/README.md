# United Store — Frontend

A React + Vite storefront for a Manchester United merchandise store. Products,
cart, wishlist and accounts are handled in the browser with local storage, so
the store runs without the Django backend.

## Scripts

```bash
npm install
npm run dev      # local dev server
npm run build    # production build
npm run preview  # preview the production build
npm run lint     # eslint
```

## Pages

| Route           | Description                                    |
| --------------- | ---------------------------------------------- |
| `/`             | Home — hero carousel, categories, new arrivals |
| `/jerseys`      | Jerseys listing with filters and sorting       |
| `/trainingwear` | Trainingwear listing                           |
| `/new-fashion`  | Lifestyle range                                |
| `/retro`        | Retro shirts                                   |
| `/accessories`  | Accessories                                    |
| `/gifts`        | Gifting                                        |
| `/auctions`     | Live auctions with countdowns and bidding      |
| `/sale`         | Discounted products                            |
| `/product/:id`  | Product detail, size picker, reviews, related products |
| `/stores`        | Store locator, Click & Collect info, search and near-me sorting |
| `/cart`         | Bag, promo code, free-delivery progress, Delivery / Click & Collect checkout and demo payments |
| `/wishlist`     | Saved products                                 |
| `/account`      | Demo sign in / register, order history and saved payment methods |
| `/search?q=`    | Search results                                 |
| `/help/:topic`  | Delivery, sizes, FAQs, contact and policies    |

## Structure

```
src/
  components/   Navbar, Footer (newsletter), Shop listing, ProductCard,
                QuickView modal, BackToTop
  context/      StoreProvider + useStore (cart, wishlist, recently viewed,
                reviews, toasts)
  data/         Product catalogue (68 products), categories, auctions, seed reviews
  pages/        Route pages
```

## Notes

- Use promo code `UNITED10` for 10% off.
- Checkout, sign in, saved payment methods and bidding are demos — no real payment is taken.
- Checkout supports UK delivery or free Click & Collect from a store, paying by card, PayPal or Cash on Delivery (delivery only), or with a saved payment method managed under `/account`.
- Product imagery lives in `src/assets/utd-img`.
- Customer reviews and recently-viewed history are saved locally in the browser.
- Backend prices live in `Backend/payments/catalog.py`; keep product IDs and prices in sync with `src/data/products.js`.
