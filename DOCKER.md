# Shipping with Docker

The root `Dockerfile` builds the React storefront and ships it in a single
image with Django/Gunicorn and nginx:

- nginx serves the Vite build with SPA fallback and proxies `/api/` and
  `/admin/` to Gunicorn on `127.0.0.1:8000`.
- Django serves `/static/` from collected static files; the frontend is built
  with `VITE_API_BASE_URL=/api` so browser API calls are same-origin.
- Both processes run as the unprivileged `app` user.
- SQLite lives at `/data/db.sqlite3`; the auto-generated Django secret lives at
  `/data/secret_key`. Mount `/data` as a volume to persist them.

## Quick start (local HTTP)

```bash
docker compose up --build -d
# storefront: http://localhost:8080
# admin:      http://localhost:8080/admin/
docker compose logs -f store
```

If port `8080` is already in use on your machine, publish another port:

```bash
STORE_PORT=8081 docker compose up --build -d
```

Or with plain Docker:

```bash
docker build -t man-utd-store .
docker run -d --name man-utd-store \
  -p 8080:8080 \
  -v man_utd_data:/data \
  -e DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1 \
  -e DJANGO_SECURE_SSL_REDIRECT=False \
  -e DJANGO_SECURE_COOKIES=False \
  man-utd-store
```

The `DJANGO_SECURE_*` overrides above are only for plain-HTTP local testing.
`docker-compose.yml` already includes them.

## Production (HTTPS)

The image defaults to production hardening (`DJANGO_DEBUG=False`, secure
cookies, SSL redirect, HSTS). Terminate TLS at your load balancer / reverse
proxy and pass `X-Forwarded-Proto: https`; the bundled nginx forwards it to
Django, which trusts it because `TRUST_PROXY_HEADERS=True` is set in the image.

```bash
docker run -d --name man-utd-store \
  -p 8080:8080 \
  -v man_utd_data:/data \
  -e DJANGO_ALLOWED_HOSTS=store.example.com \
  -e CSRF_TRUSTED_ORIGINS=https://store.example.com \
  -e CORS_ALLOWED_ORIGINS=https://store.example.com \
  -e DJANGO_SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(64))')" \
  -e DJANGO_SUPERUSER_EMAIL=admin@example.com \
  -e DJANGO_SUPERUSER_PASSWORD='a-strong-admin-password' \
  man-utd-store
```

Alternatively put the same environment variables in an `.env` file next to
`docker-compose.yml` and run `docker compose up -d`. For HTTPS via Compose, set
`DJANGO_SECURE_SSL_REDIRECT=True` and `DJANGO_SECURE_COOKIES=True` alongside
`DJANGO_ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS` and `CORS_ALLOWED_ORIGINS`.

## Environment variables

| Variable                                                     | Image default         | Notes                                                                  |
| ------------------------------------------------------------ | --------------------- | ---------------------------------------------------------------------- |
| `PORT`                                                       | `8080`                | Public nginx port inside the container.                                |
| `DJANGO_SECRET_KEY`                                          | auto-generated        | Strong ≥50-char key. If omitted, generated once at `/data/secret_key`. |
| `DJANGO_SECRET_KEY_FILE`                                     | `/data/secret_key`    | Where the generated key is stored when `DJANGO_SECRET_KEY` is not set. |
| `DJANGO_DEBUG`                                               | `False`               | Keep `False` in production.                                            |
| `DJANGO_ALLOWED_HOSTS`                                       | `localhost,127.0.0.1` | Comma-separated public hostnames (no `*`).                             |
| `DJANGO_DB_PATH`                                             | `/data/db.sqlite3`    | SQLite database path; keep it on the `/data` volume.                   |
| `TRUST_PROXY_HEADERS`                                        | `True`                | Trusts nginx/upstream `X-Forwarded-Proto` and `X-Forwarded-For`.       |
| `DJANGO_SECURE_SSL_REDIRECT`                                 | unset → `True`        | Set `False` only for plain-HTTP local testing.                         |
| `DJANGO_SECURE_COOKIES`                                      | unset → `True`        | Set `False` only for plain-HTTP local testing.                         |
| `CSRF_TRUSTED_ORIGINS`                                       | CORS origins          | Set to `https://your-domain` for admin login behind a proxy.           |
| `CORS_ALLOWED_ORIGINS`                                       | local Vite origins    | Only needed if the frontend is served from a different origin.         |
| `GUNICORN_WORKERS` / `GUNICORN_THREADS` / `GUNICORN_TIMEOUT` | `2` / `2` / `60`      | Gunicorn tuning. SQLite works best with a small worker count.          |
| `DJANGO_SUPERUSER_EMAIL` + `DJANGO_SUPERUSER_PASSWORD`       | unset                 | Optional; creates the admin user on startup if missing.                |
| `PAYMENT_PROVIDER`                                           | `mock`                | Bundled demo gateway; no real money moves.                             |
| `PAYMENT_ENABLED_METHODS`                                    | `card,paypal,razorpay,cod` | Methods offered at checkout (comma-separated).                    |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`                    | unset → demo mode     | Set both Razorpay keys to enable live Razorpay Checkout.               |

## CI/CD

GitHub Actions runs backend checks/tests, frontend lint/build and a Docker
smoke test on every pull request; pushes to `main` and `v*` tags publish the
image to GHCR and optionally deploy over SSH. See [DEVOPS.md](DEVOPS.md) for
workflow details and required secrets.

## Notes

- The local development SQLite database and `.env` files are excluded from the
  image by `.dockerignore`; migrations run automatically on every start.
- The bundled payment gateway is a demo mock, as noted in `Backend/README.md`.
- For multi-instance production deployments, move throttling/lockout cache and
  SQLite to shared services (for example Redis and PostgreSQL) and enable the
  relevant Django settings before scaling horizontally.
- Health check: `GET /healthz` returns `200 ok`; `GET /api/health/` checks Django.
