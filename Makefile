# ============================================
# HOMELABOS - Makefile
# ============================================
# Common development and deployment commands
# ============================================

.PHONY: help up down restart logs ps build test lint format clean db-migrate db-seed db-reset backup restore

# Default target
# ============================================
# INITIAL SETUP
# ============================================

init:
	@echo "Creating required networks..."
	docker network create homelab-public 2>/dev/null || true
	@echo "Creating required directories..."
	mkdir -p homepage/icons
	@echo "Setup complete"

help:
	@echo "HomelabOS - Available commands:"
	@echo ""
	@echo "Infrastructure:"
	@echo "  make up              - Start all services"
	@echo "  make down            - Stop all services"
	@echo "  make restart         - Restart all services"
	@echo "  make logs            - View logs (use SERVICE=name for specific)"
	@echo "  make ps              - Show running containers"
	@echo "  make build           - Build all images"
	@echo ""
	@echo "Development:"
	@echo "  make dev             - Start in development mode"
	@echo "  make dev-down        - Stop development mode"
	@echo "  make test            - Run all tests"
	@echo "  make lint            - Run linters"
	@echo "  make format          - Format code"
	@echo "  make typecheck       - Type check TypeScript/Python"
	@echo ""
	@echo "Database:"
	@echo "  make db-migrate      - Run database migrations"
	@echo "  make db-seed         - Seed database with initial data"
	@echo "  make db-reset        - Reset database (WARNING: destroys data)"
	@echo "  make db-shell        - Open PostgreSQL shell"
	@echo ""
	@echo "Backup & Restore:"
	@echo "  make backup          - Backup all data volumes"
	@echo "  make restore         - Restore from backup (specify BACKUP_DATE)"
	@echo ""
	@echo "Maintenance:"
	@echo "  make clean           - Remove stopped containers and unused volumes"
	@echo "  make prune           - Full Docker system prune"
	@echo "  make update          - Pull latest images and rebuild"
	@echo ""
	@echo "Monitoring:"
	@echo "  make metrics         - Open Prometheus targets"
	@echo "  make dashboards      - Open Grafana"

# ============================================
# INFRASTRUCTURE
# ============================================

up:
	docker compose --env-file .env up -d

down:
	docker compose down

restart:
	docker compose restart

logs:
	@if [ -z "$(SERVICE)" ]; then \
		docker compose logs -f --tail=100; \
	else \
		docker compose logs -f --tail=100 $(SERVICE); \
	fi

ps:
	docker compose ps

build:
	docker compose build --parallel

# ============================================
# DEVELOPMENT
# ============================================

dev:
	docker compose -f docker-compose.yml -f docker-compose.override.yml --env-file .env up -d
	@echo "Development environment started"
	@echo "Frontend: http://localhost:3000"
	@echo "API: http://localhost:8000"
	@echo "API Docs: http://localhost:8000/docs"
	@echo "Socket: http://localhost:8001"

dev-down:
	docker compose -f docker-compose.yml -f docker-compose.override.yml down

dev-logs:
	docker compose -f docker-compose.yml -f docker-compose.override.yml logs -f $(SERVICE)

dev-build:
	docker compose -f docker-compose.yml -f docker-compose.override.yml build --parallel

# ============================================
# TESTING
# ============================================

test:
	@echo "Running backend tests..."
	docker compose exec -T api pytest -v --tb=short
	@echo "Running frontend tests..."
	docker compose exec -T web npm run test
	@echo "Running worker tests..."
	docker compose exec -T worker pytest -v --tb=short

test-unit:
	docker compose exec -T api pytest tests/unit -v --tb=short
	docker compose exec -T worker pytest tests/unit -v --tb=short

test-integration:
	docker compose exec -T api pytest tests/integration -v --tb=short
	docker compose exec -T worker pytest tests/integration -v --tb=short

test-e2e:
	docker compose exec -T web npm run test:e2e

test-coverage:
	docker compose exec -T api pytest --cov=app --cov-report=html --cov-report=term
	docker compose exec -T web npm run test:coverage

# ============================================
# LINTING & FORMATTING
# ============================================

lint:
	@echo "Linting Python..."
	docker compose exec -T api ruff check .
	docker compose exec -T worker ruff check .
	docker compose exec -T socket ruff check .
	@echo "Linting TypeScript..."
	docker compose exec -T web npm run lint

lint-fix:
	docker compose exec -T api ruff check --fix .
	docker compose exec -T worker ruff check --fix .
	docker compose exec -T socket ruff check --fix .
	docker compose exec -T web npm run lint:fix

format:
	docker compose exec -T api ruff format .
	docker compose exec -T worker ruff format .
	docker compose exec -T socket ruff format .
	docker compose exec -T web npm run format

typecheck:
	docker compose exec -T api python -m mypy app
	docker compose exec -T worker python -m mypy app
	docker compose exec -T socket python -m mypy app
	docker compose exec -T web npm run typecheck

# ============================================
# DATABASE
# ============================================

db-migrate:
	docker compose exec -T api alembic upgrade head

db-migrate-create:
	@read -p "Migration message: " msg; \
	docker compose exec -T api alembic revision --autogenerate -m "$$msg"

db-seed:
	docker compose exec -T api python -m app.scripts.seed

db-reset:
	@echo "WARNING: This will destroy all data!"
	@read -p "Are you sure? (yes/no): " confirm; \
	if [ "$$confirm" = "yes" ]; then \
		docker compose exec -T api alembic downgrade base; \
		docker compose exec -T api alembic upgrade head; \
		docker compose exec -T api python -m app.scripts.seed; \
		echo "Database reset complete"; \
	else \
		echo "Cancelled"; \
	fi

db-shell:
	docker compose exec postgres psql -U $${POSTGRES_USER:-homelab} -d $${POSTGRES_DB:-homelab}

db-backup:
	@mkdir -p backups
	@DATE=$$(date +%Y%m%d_%H%M%S); \
	docker compose exec -T postgres pg_dump -U $${POSTGRES_USER:-homelab} $${POSTGRES_DB:-homelab} | gzip > backups/db_$$DATE.sql.gz; \
	echo "Backup saved to backups/db_$$DATE.sql.gz"

db-restore:
	@if [ -z "$(BACKUP_FILE)" ]; then \
		echo "Usage: make db-restore BACKUP_FILE=backups/db_20240101_120000.sql.gz"; \
		exit 1; \
	fi; \
	gunzip -c $(BACKUP_FILE) | docker compose exec -T postgres psql -U $${POSTGRES_USER:-homelab} -d $${POSTGRES_DB:-homelab}

# ============================================
# BACKUP & RESTORE
# ============================================

backup:
	@mkdir -p backups/$$(date +%Y%m%d_%H%M%S)
	@DATE=$$(date +%Y%m%d_%H%M%S); \
	echo "Creating backup: $$DATE"; \
	docker compose exec -T postgres pg_dump -U $${POSTGRES_USER:-homelab} $${POSTGRES_DB:-homelab} | gzip > backups/$$DATE/db.sql.gz; \
	docker run --rm -v homelab-os_redis_data:/data -v $$(pwd)/backups/$$DATE:/backup alpine tar czf /backup/redis.tar.gz -C /data .; \
	docker run --rm -v homelab-os_grafana_data:/data -v $$(pwd)/backups/$$DATE:/backup alpine tar czf /backup/grafana.tar.gz -C /data .; \
	docker run --rm -v homelab-os_portainer_data:/data -v $$(pwd)/backups/$$DATE:/backup alpine tar czf /backup/portainer.tar.gz -C /data .; \
	echo "Backup complete: backups/$$DATE/"

restore:
	@if [ -z "$(BACKUP_DATE)" ]; then \
		echo "Usage: make restore BACKUP_DATE=20240101_120000"; \
		exit 1; \
	fi; \
	echo "Restoring from backups/$(BACKUP_DATE)/"; \
	gunzip -c backups/$(BACKUP_DATE)/db.sql.gz | docker compose exec -T postgres psql -U $${POSTGRES_USER:-homelab} -d $${POSTGRES_DB:-homelab}; \
	docker run --rm -v homelab-os_redis_data:/data -v $$(pwd)/backups/$(BACKUP_DATE):/backup alpine tar xzf /backup/redis.tar.gz -C /data; \
	docker run --rm -v homelab-os_grafana_data:/data -v $$(pwd)/backups/$(BACKUP_DATE):/backup alpine tar xzf /backup/grafana.tar.gz -C /data; \
	docker run --rm -v homelab-os_portainer_data:/data -v $$(pwd)/backups/$(BACKUP_DATE):/backup alpine tar xzf /backup/portainer.tar.gz -C /data; \
	echo "Restore complete"

# ============================================
# MAINTENANCE
# ============================================

clean:
	docker compose down -v --remove-orphans
	docker system prune -f

prune:
	docker system prune -af --volumes

update:
	docker compose pull
	docker compose build --pull --no-cache
	docker compose up -d

# ============================================
# MONITORING SHORTCUTS
# ============================================

metrics:
	@echo "Opening Prometheus targets..."
	@echo "https://prometheus.$(shell grep DOMAIN .env | cut -d= -f2)/targets"

dashboards:
	@echo "Opening Grafana..."
	@echo "https://grafana.$(shell grep DOMAIN .env | cut -d= -f2)"

# ============================================
# GENERATE SECRETS
# ============================================

gen-secret:
	@openssl rand -base64 64

gen-traefik-auth:
	@read -p "Username: " user; \
	read -s -p "Password: " pass; \
	echo; \
	docker run --rm httpd:alpine htpasswd -nbB $$user $$pass

gen-db-password:
	@openssl rand -base64 32 | tr -d "=+/" | cut -c1-32