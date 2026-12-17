#!/usr/bin/env bash
set -Eeuo pipefail

export PORT="${PORT:-8080}"
export GUNICORN_WORKERS="${GUNICORN_WORKERS:-2}"
export GUNICORN_THREADS="${GUNICORN_THREADS:-2}"
export GUNICORN_TIMEOUT="${GUNICORN_TIMEOUT:-60}"
export DJANGO_DB_PATH="${DJANGO_DB_PATH:-/data/db.sqlite3}"

if ! [[ "$PORT" =~ ^[0-9]+$ ]]; then
    echo "PORT must be a numeric port, got: $PORT" >&2
    exit 1
fi

# Keep the SQLite database and generated secret outside the code directory so
# they survive container replacement when /data is mounted as a volume.
DB_DIR="$(dirname "$DJANGO_DB_PATH")"
mkdir -p "$DB_DIR"

if [[ -z "${DJANGO_SECRET_KEY:-}" ]]; then
    SECRET_FILE="${DJANGO_SECRET_KEY_FILE:-$DB_DIR/secret_key}"
    mkdir -p "$(dirname "$SECRET_FILE")"
    if [[ ! -s "$SECRET_FILE" ]]; then
        echo "DJANGO_SECRET_KEY not provided; generating one at $SECRET_FILE"
        (umask 077; python -c 'import secrets; print(secrets.token_urlsafe(64), end="")' > "$SECRET_FILE")
    fi
    export DJANGO_SECRET_KEY="$(cat "$SECRET_FILE")"
fi

# Render the nginx config with the runtime port and verify it.
NGINX_CONF=/tmp/nginx.conf
sed "s/__PORT__/${PORT}/g" /etc/nginx/nginx.conf.template > "$NGINX_CONF"
mkdir -p /tmp/nginx-client-body /tmp/nginx-proxy /tmp/nginx-fastcgi /tmp/nginx-uwsgi /tmp/nginx-scgi
nginx -t -q -c "$NGINX_CONF"

cd /app/backend

echo "Applying database migrations..."
python manage.py migrate --noinput

if [[ -n "${DJANGO_SUPERUSER_EMAIL:-}" && -n "${DJANGO_SUPERUSER_PASSWORD:-}" ]]; then
    echo "Ensuring Django superuser exists for ${DJANGO_SUPERUSER_EMAIL}..."
    python manage.py createsuperuser --noinput --email "$DJANGO_SUPERUSER_EMAIL" \
        || echo "Superuser not created (it may already exist or the password failed validation)."
fi

cleanup() {
    trap - TERM INT
    if [[ -n "${GUNICORN_PID:-}" ]]; then
        kill -TERM "$GUNICORN_PID" 2>/dev/null || true
    fi
    if [[ -n "${NGINX_PID:-}" ]]; then
        kill -QUIT "$NGINX_PID" 2>/dev/null || true
    fi
    wait 2>/dev/null || true
}

trap cleanup TERM INT

echo "Starting Gunicorn on 127.0.0.1:8000 and nginx on 0.0.0.0:${PORT}..."
gunicorn Backend.wsgi:application \
    --chdir /app/backend \
    --bind 127.0.0.1:8000 \
    --workers "$GUNICORN_WORKERS" \
    --threads "$GUNICORN_THREADS" \
    --timeout "$GUNICORN_TIMEOUT" \
    --no-control-socket \
    --access-logfile - \
    --error-logfile - \
    --capture-output &
GUNICORN_PID=$!

nginx -c "$NGINX_CONF" -g 'daemon off;' &
NGINX_PID=$!

set +e
wait -n "$GUNICORN_PID" "$NGINX_PID"
STATUS=$?
set -e

cleanup
exit "$STATUS"
