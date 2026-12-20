# United Store — Manchester United Merchandise Store

A full-stack Manchester United merchandise storefront built with **Django REST Framework** and **React + Vite**.

Browse jerseys, trainingwear, retro shirts, accessories and gifts; manage a bag and wishlist; sign in with email + password; find a store for free Click & Collect; and check out with server-priced orders, card/PayPal payments and saved payment methods. The bundled payment gateway is a demo mock — no real money moves.

## Features

- **Storefront**: home page with recently-viewed rail, product listings with price/size/colour filters and sorting, product detail with quick view modal, customer reviews, search, wishlist, cart with free-delivery progress, auctions, sale, gifting and help pages. 68 products across 7 categories.
- **Accounts**: email-based registration and login, JWT access/refresh tokens with rotation and blacklisting, profile updates, password change and logout.
- **Checkout & orders**: server-side pricing, promo code `UNITED10` (10% off), free UK delivery over £50 (otherwise £4.99), idempotent order creation, card validation and order history.
- **Store locator & Click & Collect**: searchable store finder with opening hours, directions and near-me sorting; choose free Click & Collect from a store at checkout.
- **Payments**: card, PayPal or Cash on Delivery checkout with configurable provider/methods (`PAYMENT_PROVIDER`, `PAYMENT_ENABLED_METHODS`) and tokenised saved payment methods managed in the account area.
- **Security**: login brute-force lockout, scoped rate limiting, strict security headers, JSON-only API and production hardening checks.
- **Deployment**: single Docker image with nginx serving the built frontend and proxying `/api/` and `/admin/` to Django/Gunicorn.

## Tech Stack

| Layer    | Tech                                                                                                  |
| -------- | ----------------------------------------------------------------------------------------------------- |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4, Bootstrap 5, Axios, Swiper                              |
| Backend  | Django 6.1, Django REST Framework, SimpleJWT, django-cors-headers, Gunicorn, SQLite                     |
| Tooling  | Docker / Docker Compose, nginx, ESLint                                                                  |

## Project Structure

```text
.
├── Backend/            # Django project: account, payments, dashboard, Backend settings
├── Frontend/           # React + Vite storefront
├── docker/             # nginx config and container entrypoint
├── Dockerfile          # Multi-stage build: frontend build + Django/Gunicorn/nginx runtime
├── docker-compose.yml  # Local single-service stack
├── docker-compose.prod.yml # Production stack using the published GHCR image
├── .github/workflows/  # CI, image publishing and optional SSH deployment
├── Makefile            # Local developer/DevOps commands
├── DOCKER.md           # Docker and production deployment guide
├── DEVOPS.md           # CI/CD pipeline, deployment secrets and operations
├── Backend/README.md   # Backend setup, env vars, API reference, security notes
└── Frontend/README.md  # Frontend scripts, pages and structure
```

## Quick Start with Docker

```bash
docker compose up --build -d
```

- Storefront: <http://localhost:8080>
- Django admin: <http://localhost:8080/admin/>
- Health check: <http://localhost:8080/healthz>

Use a different port if `8080` is taken:

```bash
STORE_PORT=8081 docker compose up --build -d
```

The SQLite database and generated Django secret are persisted in the `store_data` volume under `/data`. See [DOCKER.md](DOCKER.md) for environment variables, production HTTPS setup and plain `docker run` commands.

## Local Development

### Prerequisites

- Python 3.14
- Node.js (npm)
- Docker / Docker Compose (optional, for containerized runs)

### Backend

```bash
cd Backend
python3.14 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # optional; local defaults work
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

The API runs at <http://127.0.0.1:8000> by default. Run the test suite with:

```bash
python manage.py test
```

Configuration variables and the full API reference are in [Backend/README.md](Backend/README.md).

### Frontend

```bash
cd Frontend
npm install
npm run dev
```

The Vite dev server runs at <http://localhost:5173> by default and calls the API at `http://127.0.0.1:8000/api` unless `VITE_API_BASE_URL` is set.

Other scripts: `npm run build`, `npm run preview`, `npm run lint`. See [Frontend/README.md](Frontend/README.md) for pages and structure.

## API Overview

Base URL (local dev): `http://127.0.0.1:8000`

| Area     | Endpoints                                                                                          |
| -------- | -------------------------------------------------------------------------------------------------- |
| Health   | `GET /api/health/`                                                                                 |
| Account  | `/api/account/register/`, `/login/`, `/token/refresh/`, `/token/verify/`, `/logout/`, `/me/`, `/change-password/` |
| Dashboard| `GET /api/dashboard/`                                                                              |
| Stores   | `GET /api/stores/`, `/stores/<slug>/`                                                              |
| Payments | `/api/payments/methods/`, `/saved-methods/`, `/orders/`, `/orders/<order_number>/`, `/orders/<order_number>/pay/`, `/orders/<order_number>/cancel/` |

Protected endpoints require `Authorization: Bearer <access_token>`. See [Backend/README.md](Backend/README.md) for request/response examples and pricing rules.

## Demo Payment Details

- Promo code: `UNITED10` — 10% off
- Test card: `4242 4242 4242 4242` — succeeds
- Decline card: `4000 0000 0000 0002` — returns HTTP 402 and leaves the order pending

Card, PayPal or Cash on Delivery is accepted in the demo checkout (Cash on Delivery is available for delivery orders only and marks the order as confirmed with payment due on delivery); saved payment methods store only the card brand, last four digits and expiry (or PayPal email) plus a local token. Full card numbers and CVCs are validated in memory and never stored.

## Documentation

- [Backend/README.md](Backend/README.md) — backend setup, environment variables, auth/payments API, security and tests
- [Frontend/README.md](Frontend/README.md) — frontend scripts, routes and structure
- [DOCKER.md](DOCKER.md) — Docker usage and production deployment
- [DEVOPS.md](DEVOPS.md) — CI/CD workflows, GHCR publishing, SSH deployment secrets, smoke tests and rollback
