.PHONY: help install backend-install frontend-install test lint build check \
	docker-build docker-up docker-down docker-logs docker-ps smoke prod-up prod-down clean

PYTHON ?= python3
VENV ?= Backend/.venv
IMAGE ?= man-utd-store:local
SMOKE_PORT ?= 18080

help:
	@echo "United Store developer commands"
	@echo ""
	@echo "  make install        Install backend + frontend dependencies"
	@echo "  make test           Run backend test suite"
	@echo "  make lint           Lint frontend"
	@echo "  make build          Build frontend production bundle"
	@echo "  make check          Run lint + build + backend tests"
	@echo "  make docker-build   Build local Docker image ($(IMAGE))"
	@echo "  make docker-up      Start local stack with docker compose"
	@echo "  make docker-down    Stop local stack"
	@echo "  make docker-logs    Follow container logs"
	@echo "  make smoke          Smoke test a built image (IMAGE=...)"
	@echo "  make prod-up        Start production Compose stack"
	@echo "  make prod-down      Stop production Compose stack"
	@echo "  make clean          Remove build/test artifacts"

install: backend-install frontend-install

backend-install:
	cd Backend && $(PYTHON) -m venv .venv && .venv/bin/python -m pip install --upgrade pip -r requirements.txt

frontend-install:
	cd Frontend && npm ci --no-audit --no-fund

test:
	cd Backend && .venv/bin/python manage.py test --verbosity=1

lint:
	cd Frontend && npm run lint

build:
	cd Frontend && npm run build

check: lint build test

docker-build:
	docker build --build-arg VITE_API_BASE_URL=/api -t $(IMAGE) .

docker-up:
	docker compose up --build -d

docker-down:
	docker compose down

docker-logs:
	docker compose logs -f store

docker-ps:
	docker compose ps

smoke:
	SMOKE_PORT=$(SMOKE_PORT) bash scripts/smoke-test.sh $(IMAGE)

prod-up:
	docker compose -f docker-compose.prod.yml up -d --remove-orphans

prod-down:
	docker compose -f docker-compose.prod.yml down

clean:
	rm -rf Frontend/dist Frontend/dist-ssr Backend/staticfiles
	find . -type d -name "__pycache__" -not -path "*/.venv/*" -not -path "*/node_modules/*" -prune -exec rm -rf {} +
