IMAGE="${1:-man-utd-store:ci}"
PORT="${SMOKE_PORT:-18080}"
CONTAINER="utd-smoke-$$"

cleanup() {
  docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker run -d --name "$CONTAINER" \
  -p "127.0.0.1:${PORT}:8080" \
  -e DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1 \
  -e DJANGO_SECURE_SSL_REDIRECT=False \
  -e DJANGO_SECURE_COOKIES=False \
  -e RAZORPAY_KEY_ID= \
  -e RAZORPAY_KEY_SECRET= \
  "$IMAGE" >/dev/null

echo "Waiting for ${IMAGE} to become healthy on port ${PORT}..."
for _ in $(seq 1 60); do
  if curl -fsS "http://127.0.0.1:${PORT}/healthz" >/dev/null 2>&1; then
    break
  fi
  if ! docker ps --format '{{.Names}}' | grep -qx "$CONTAINER"; then
    echo "Container exited unexpectedly:" >&2
    docker logs "$CONTAINER" >&2 || true
    exit 1
  fi
  sleep 1
done

if ! curl -fsS "http://127.0.0.1:${PORT}/healthz" >/dev/null; then
  echo "Health check failed:" >&2
  docker logs "$CONTAINER" >&2 || true
  exit 1
fi

api_health="$(curl -fsS "http://127.0.0.1:${PORT}/api/health/")"
if [ "$api_health" != '{"status":"ok"}' ] && [[ "$api_health" != *'"status":"ok"'* ]]; then
  echo "Unexpected /api/health/ response: $api_health" >&2
  exit 1
fi

root_status="$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}/")"
if [ "$root_status" != "200" ]; then
  echo "Unexpected storefront status: $root_status" >&2
  exit 1
fi

echo "Smoke test passed: /healthz, /api/health/ and / are healthy."
