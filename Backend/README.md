# Backend (Django REST + JWT + Payments)

## Setup

The project targets Python 3.14.

```bash
cd Backend
python3.14 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # optional; defaults work for local dev
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Environment variables (see `.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | dev key | Django secret (also signs JWTs). Required and must be strong (≥ 50 chars, not `django-insecure-…`) when `DJANGO_DEBUG=False` |
| `DJANGO_DEBUG` | `True` | Debug mode |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1` | Comma-separated hosts (no `*` in production) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins (scoped to `/api/`) |
| `CSRF_TRUSTED_ORIGINS` | same as CORS | Trusted origins for CSRF |
| `DJANGO_SECURE_SSL_REDIRECT` | `not DEBUG` | Redirect HTTP → HTTPS |
| `DJANGO_SECURE_COOKIES` | `not DEBUG` | Secure session/CSRF cookies |
| `DJANGO_SECURE_HSTS_SECONDS` | `31536000` in prod | HSTS max-age |
| `TRUST_PROXY_HEADERS` | `False` | Honour `X-Forwarded-Proto` from a trusted proxy |
| `JWT_ACCESS_MINUTES` | `15` | Access token lifetime |
| `JWT_REFRESH_DAYS` | `7` | Refresh token lifetime |
| `JWT_AUDIENCE` / `JWT_ISSUER` | `united-store-api` / `united-store-backend` | Token claims |
| `PAYMENT_PROVIDER` | `mock` | Payment gateway provider. `mock` is the bundled deterministic demo gateway; unsupported providers fail fast until an adapter is added in `payments/gateway.py` |
| `PAYMENT_ENABLED_METHODS` | `card,paypal,razorpay,cod` | Comma-separated payment methods exposed by `/api/payments/methods/` and accepted at checkout (`card`, `paypal`, `razorpay`, `cod` for Cash on Delivery on delivery orders) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | empty | Razorpay Checkout keys. Set both to enable live Razorpay Checkout (test or live keys from the Razorpay dashboard); leave empty to keep the server-side demo path disabled. |
| `THROTTLE_*_RATE` | see `.env.example` | Per-scope DRF rate limits |
| `LOGIN_MAX_ATTEMPTS` / `LOGIN_LOCKOUT_SECONDS` | `5` / `900` | Brute-force lockout per IP + email |
| `DJANGO_CACHE_BACKEND` / `DJANGO_CACHE_LOCATION` | LocMem | Cache for throttles and lockouts (use Redis in multi-worker production) |

Production checks: with `DJANGO_DEBUG=False`, the settings refuse to start
without a strong `DJANGO_SECRET_KEY` or with wildcard `ALLOWED_HOSTS`.
`python manage.py check --deploy` (with production env vars) passes cleanly.

## Security

- **Auth**: email + password (`account.User`), JWT access tokens (15 min) and
  rotating refresh tokens with blacklisting. `CHECK_REVOKE_TOKEN` invalidates
  access tokens immediately after a password change. Logout verifies the
  refresh token belongs to the authenticated user before blacklisting it.
- **Brute-force & abuse**: per-IP+email lockout after 5 failed sign-ins (15
  min, HTTP 429 with `Retry-After`), scoped DRF throttles on login, register,
  refresh, verify, password change, order creation and payment, plus default
  anon/user limits.
- **Passwords**: Django validators with a 10-character minimum, common/numeric
  checks and attribute-similarity checks; password input capped at 128 chars.
- **Transport & headers**: API responses send `Content-Security-Policy:
  default-src 'none'; frame-ancestors 'none'`, `X-Content-Type-Options:
  nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`,
  `Permissions-Policy`, `Cross-Origin-Resource-Policy` and `Cache-Control:
  no-store`. CORS is limited to `/api/` with explicit methods/headers and no
  credentials. JSON-only parser/renderer; 1 MB request body cap.
- **Errors**: unhandled exceptions return a generic 500 and are logged to
  `united.security`; internal details are never leaked.
- **Payments**: prices, sizes, discounts and shipping are calculated on the
  server from a canonical catalogue. Card numbers/CVCs are validated in memory
  (Luhn, expiry, CVC format) and never logged or stored — only card brand,
  last 4 digits and a transaction id are persisted. Tokenised saved payment
  methods (cards or PayPal) are owned per user and also store only masked
  metadata plus a locally generated token. The bundled gateway is a
  deterministic demo mock; no real money moves. The provider and offered
  methods are configurable via `PAYMENT_PROVIDER` and
  `PAYMENT_ENABLED_METHODS`.

## Authentication API

Users sign in with **email + password** (`account.User`, `USERNAME_FIELD = "email"`).
Protected endpoints require the header:

```
Authorization: Bearer <access_token>
```

Base URL: `http://127.0.0.1:8000`

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health/` | Public | Health check |
| `POST` | `/api/account/register/` | Public | Create account, returns `user`, `access`, `refresh` |
| `POST` | `/api/account/login/` | Public | Body: `email`, `password`; returns `user`, `access`, `refresh` |
| `POST` | `/api/account/token/refresh/` | Public | Body: `refresh`; returns new `access` + rotated `refresh` |
| `POST` | `/api/account/token/verify/` | Public | Body: `token`; validates an access token |
| `POST` | `/api/account/logout/` | Bearer | Body: `refresh`; blacklists the caller's refresh token |
| `GET` / `PATCH` | `/api/account/me/` | Bearer | Read or update `first_name`, `last_name` |
| `POST` | `/api/account/change-password/` | Bearer | Body: `current_password`, `new_password`, `new_password_confirm`; revokes tokens |
| `GET` | `/api/dashboard/` | Bearer | Example protected endpoint |
| `GET` | `/api/stores/` | Public | Store locator. Query params: `q` (name/city/postcode), `pickup=1` (Click & Collect only), `flagship=1`, `lat` + `lng` (sort by distance) |
| `GET` | `/api/stores/<slug>/` | Public | Single active store with address, opening hours, services and directions link |

### Auth examples

Register:

```bash
curl -X POST http://127.0.0.1:8000/api/account/register/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "fan@example.com",
    "first_name": "Ryan",
    "last_name": "Giggs",
    "password": "Theatre0fDreams!",
    "password_confirm": "Theatre0fDreams!"
  }'
```

Login:

```bash
curl -X POST http://127.0.0.1:8000/api/account/login/ \
  -H "Content-Type: application/json" \
  -d '{"email": "fan@example.com", "password": "Theatre0fDreams!"}'
```

## Payments API

All order endpoints require a Bearer access token and only ever expose the
caller's own orders.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/payments/methods/` | Public | Payment methods metadata + demo test cards |
| `GET` | `/api/payments/saved-methods/` | Bearer | List the caller's tokenised saved cards and PayPal accounts |
| `POST` | `/api/payments/saved-methods/` | Bearer | Save a card or PayPal account (`method_type`, card fields or `paypal_email`, optional `label`, `make_default`) |
| `DELETE` | `/api/payments/saved-methods/<id>/` | Bearer | Remove a saved method; promotes another saved method to default |
| `POST` | `/api/payments/saved-methods/<id>/default/` | Bearer | Make a saved method the default |
| `GET` | `/api/payments/orders/` | Bearer | List the caller's orders (newest first) |
| `POST` | `/api/payments/orders/` | Bearer | Create a pending order (server-priced). Optional `Idempotency-Key` header |
| `GET` | `/api/payments/orders/<order_number>/` | Bearer | Order detail with items, fulfilment/pickup store and payment summary |
| `POST` | `/api/payments/orders/<order_number>/pay/` | Bearer | Charge the order with new card details, `method: "paypal"`, `method: "cod"` (delivery orders only), or `saved_method_id` |
| `POST` | `/api/payments/orders/<order_number>/cancel/` | Bearer | Cancel a pending order |

Orders support two fulfilment methods: `delivery` (the default, requires a
shipping address) and `pickup` for free Click & Collect, which requires a
`pickup_store_id` belonging to an active store with `pickup_enabled`. Pickup
orders are always free to collect even below the £50 delivery threshold.

Pricing rules (mirrored from `Frontend/src/data/products.js` in
`payments/catalog.py`): promo `UNITED10` = 10% off; free UK delivery when the
discounted subtotal is £50 or more, otherwise £4.99. Max 10 per line, 50 items
per order.

### Store API examples

```bash
curl "http://127.0.0.1:8000/api/stores/?pickup=1"
curl "http://127.0.0.1:8000/api/stores/?q=M16&lat=53.47&lng=-2.24"
curl "http://127.0.0.1:8000/api/stores/old-trafford-megastore/"
```

Three UK stores (Old Trafford Megastore, Manchester Arndale and The Trafford
Centre) are seeded by `stores/migrations/0002_seed_stores.py`; manage them in
Django admin.

### Click & Collect order example

```bash
curl -X POST http://127.0.0.1:8000/api/payments/orders/ \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [{"product_id": "home-shirt-25-26", "size": "M", "quantity": 1}],
    "shipping": {"full_name": "Ryan Giggs", "email": "fan@example.com"},
    "fulfilment": "pickup",
    "pickup_store_id": 1
  }'
```

Card payment examples:

```bash
# Create an order
curl -X POST http://127.0.0.1:8000/api/payments/orders/ \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: checkout-123" \
  -d '{
    "items": [{"product_id": "home-shirt-25-26", "size": "M", "quantity": 1}],
    "shipping": {
      "full_name": "Ryan Giggs",
      "email": "fan@example.com",
      "address_line1": "1 Sir Matt Busby Way",
      "address_line2": "Old Trafford",
      "city": "Manchester",
      "postcode": "M16 0RA",
      "country": "United Kingdom"
    },
    "promo_code": "UNITED10"
  }'

# Pay it (demo card succeeds; 4000 0000 0000 0002 simulates a decline → HTTP 402)
curl -X POST http://127.0.0.1:8000/api/payments/orders/<order_number>/pay/ \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "cardholder_name": "Ryan Giggs",
    "card_number": "4242 4242 4242 4242",
    "exp_month": 12,
    "exp_year": 2035,
    "cvc": "123"
  }'
```

The payment response/order only includes `card_brand`, `card_last4`,
`transaction_id`, amount and status. Paying an already-paid order is
idempotent (no second charge); declined cards leave the order pending so it can
be retried.

## Tests

```bash
python manage.py test
```

Covers auth (registration, login, token refresh/rotation, logout ownership,
password change), lockout/rate limiting, security headers/CORS, production
settings guards, store locator search/distance/pickup rules, payment
pricing/promo/shipping, Click & Collect fulfilment and free collection, saved
payment method ownership/masking/defaults/limits, configurable payment
methods, server-side price tampering, product/size/quantity validation, card
validation (Luhn/expiry/CVC), card decline and retry, PayPal demo payments,
idempotency, order ownership isolation, and no PAN/CVC persistence or leakage.
