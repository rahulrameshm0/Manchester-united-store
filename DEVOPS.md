# DevOps Guide

This repository ships with a complete CI/CD pipeline, container build, local
developer commands and a production Compose stack.

## Pipeline Overview

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `.github/workflows/ci.yml` | Pull requests, manual runs, called by Release | Backend `check`, migration drift check and tests; frontend lint + production build; Docker image build + container smoke test (`/healthz`, `/api/health/`, `/`) |
| `.github/workflows/release.yml` | Push to `main`, `v*` tags, manual runs | Runs CI, builds and pushes the image to GitHub Container Registry (`ghcr.io/<owner>/<repo>`) with `latest`, branch, semver and SHA tags, then optionally deploys over SSH |
| `.github/dependabot.yml` | Weekly schedule | Grouped dependency PRs for pip, npm, Docker base images and GitHub Actions |

Publishing uses the workflow's built-in `GITHUB_TOKEN`; no extra registry
credentials are needed inside GitHub Actions. The image includes SBOM and
provenance attestations.

## Local Commands

Use the `Makefile` (or run the underlying commands directly):

```bash
make help            # list all commands
make install         # create Backend/.venv + install backend/frontend deps
make check           # frontend lint + build + backend tests
make docker-build    # build man-utd-store:local
make smoke           # smoke test IMAGE (default man-utd-store:local)
make docker-up       # local stack on http://localhost:8080
make docker-logs     # follow logs
make docker-down     # stop local stack
```

Manual smoke test of a built image:

```bash
docker build -t man-utd-store:local .
bash scripts/smoke-test.sh man-utd-store:local
```

## Production Deployment

### 1. Prepare the server

Requirements on the target host: Docker Engine with the Compose plugin, a
copy of this repository (or at least `docker-compose.prod.yml`), and an HTTPS
reverse proxy/load balancer terminating TLS in front of the container.

Copy the environment template and fill in real values:

```bash
cp .env.example .env
chmod 600 .env
# Edit .env: DJANGO_SECRET_KEY, DJANGO_ALLOWED_HOSTS, CSRF_TRUSTED_ORIGINS,
# CORS_ALLOWED_ORIGINS, optional admin user, payment keys.
```

Generate a strong Django secret:

```bash
openssl rand -base64 48 | tr -d '\n'
```

Start the production stack:

```bash
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps
curl -fsS http://127.0.0.1:8080/healthz
```

The SQLite database and generated secret persist in the `store_data` Docker
volume. To back up SQLite, run:

```bash
docker compose -f docker-compose.prod.yml exec store \
  python -c "import sqlite3; src=sqlite3.connect('/data/db.sqlite3'); dst=sqlite3.connect('/data/backup.sqlite3'); src.backup(dst); dst.close()"
docker compose -f docker-compose.prod.yml cp store:/data/backup.sqlite3 ./backup.sqlite3
```

### 2. Enable automatic deployment (optional)

In GitHub: **Settings → Secrets and variables → Actions** add:

| Secret | Required | Description |
| --- | --- | --- |
| `DEPLOY_HOST` | yes (to enable deploy) | Server hostname/IP reachable over SSH |
| `DEPLOY_USER` | yes | SSH user with Docker access |
| `DEPLOY_SSH_KEY` | yes | Private key for that user (PEM/OpenSSH, no passphrase) |
| `DEPLOY_PATH` | yes | Directory on the server containing `docker-compose.prod.yml` and `.env` |
| `DEPLOY_PORT` | no | SSH port (default `22`) |
| `STORE_PORT` | no | Host port mapped by Compose (default `8080`) |

If `DEPLOY_HOST` is missing the deploy job is skipped while the image is still
built and published. For approval gates, configure a required reviewer on the
`production` GitHub environment (**Settings → Environments**).

Each deployment pulls the freshly published image, recreates the container
with `docker compose -f docker-compose.prod.yml up -d --remove-orphans`, prunes
dangling images and verifies `/healthz`. The container's Compose healthcheck
runs every 30 seconds and Docker restarts it with `restart: unless-stopped`.

### 3. Roll back

Images are tagged by commit SHA (`sha-<commit>`) and semver tags. Edit
`IMAGE_TAG` in `.env` on the server to a previous tag, then:

```bash
docker compose -f docker-compose.prod.yml up -d --remove-orphans
```

Or redeploy by re-running the Release workflow for an older tag/commit.

## Operational Notes

- **Health probes**: `GET /healthz` (nginx/container liveness) and
  `GET /api/health/` (Django liveness). Both are used by the smoke test.
- **Logs**: nginx and Gunicorn log to stdout/stderr; Docker Compose keeps
  rotated `json-file` logs (`10 MB × 3` per container). Use
  `docker compose -f docker-compose.prod.yml logs -f store`.
- **Migrations**: the container entrypoint runs `python manage.py migrate
  --noinput` on every start and creates the optional superuser once.
- **Secrets**: `.env` is git-ignored at the repo root and inside `Backend/`.
  Only `.env.example` templates are tracked. Rotate the Razorpay keys or Django
  secret by updating server-side `.env` and restarting the container.
- **Scaling**: SQLite and local-memory throttling/lockout caches are intended
  for a single instance. For horizontal scaling, move to PostgreSQL and Redis
  (see `Backend/README.md` and `DOCKER.md`).
- **TLS**: keep `DJANGO_SECURE_SSL_REDIRECT=True` and
  `DJANGO_SECURE_COOKIES=True` behind HTTPS; set them to `False` only for
  plain-HTTP local testing.
