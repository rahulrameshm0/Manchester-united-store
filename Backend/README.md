# Backend (Django REST + JWT)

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
| `DJANGO_SECRET_KEY` | dev key | Django secret (also signs JWTs) |
| `DJANGO_DEBUG` | `True` | Debug mode |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1` | Comma-separated hosts |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `JWT_ACCESS_MINUTES` | `60` | Access token lifetime |
| `JWT_REFRESH_DAYS` | `7` | Refresh token lifetime |

## Authentication

Users sign in with **email + password** (`account.User`, `USERNAME_FIELD = "email"`).
Protected endpoints require the header:

```
Authorization: Bearer <access_token>
```

Refresh tokens are rotated on every refresh; used tokens are blacklisted.
Logging out or changing the password revokes outstanding refresh tokens.

## API

Base URL: `http://127.0.0.1:8000`

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health/` | Public | Health check |
| `POST` | `/api/account/register/` | Public | Create account, returns `user`, `access`, `refresh` |
| `POST` | `/api/account/login/` | Public | Body: `email`, `password`; returns `user`, `access`, `refresh` |
| `POST` | `/api/account/token/refresh/` | Public | Body: `refresh`; returns new `access` + rotated `refresh` |
| `POST` | `/api/account/token/verify/` | Public | Body: `token`; validates an access token |
| `POST` | `/api/account/logout/` | Bearer | Body: `refresh`; blacklists the refresh token |
| `GET` / `PATCH` | `/api/account/me/` | Bearer | Read or update `first_name`, `last_name` |
| `POST` | `/api/account/change-password/` | Bearer | Body: `current_password`, `new_password`, `new_password_confirm` |
| `GET` | `/api/dashboard/` | Bearer | Example protected endpoint |

### Examples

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

Use the access token:

```bash
curl http://127.0.0.1:8000/api/dashboard/ \
  -H "Authorization: Bearer <access_token>"
```

## Tests

```bash
python manage.py test
```

Covers registration, login, token refresh/rotation, logout blacklisting,
profile access/update, password change, and protected dashboard access.
