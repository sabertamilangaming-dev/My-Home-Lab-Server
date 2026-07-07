# Developer Guide

## Setup Development Environment

### Prerequisites

- Python 3.13+
- Node.js 22+
- pnpm (`npm install -g pnpm`)
- Docker & Docker Compose
- Git

### Clone and Install

```bash
git clone https://github.com/your-org/homelab-os.git
cd homelab-os

# Copy environment file
cp .env.example .env

# Start dependencies (Postgres, Redis)
docker compose up -d postgres redis

# Install Python dependencies
cd apps/api && pip install -e ".[dev]" && cd ../..
cd apps/worker && pip install -e ".[dev]" && cd ../..
cd apps/socket && pip install -e ".[dev]" && cd ../..

# Install Node.js dependencies
pnpm install
```

### Start Dev Servers

```bash
# Terminal 1: API (FastAPI with hot reload)
cd apps/api && uvicorn app.main:app --reload --port 8000

# Terminal 2: Worker
cd apps/worker && python -m app.worker

# Terminal 3: Socket server
cd apps/socket && uvicorn app.main:app --reload --port 8001

# Terminal 4: Frontend (Next.js)
cd apps/web && pnpm dev
```

Or use the dev Compose profile:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d
```

## Code Style Guide

### Python (API, Worker, Socket)

- **Formatter**: Black with default line length (88)
- **Linter**: Ruff (replaces flake8, isort, and pyupgrade)
- **Type checker**: mypy with strict mode
- **Import sorting**: Ruff (grouped: stdlib, third-party, first-party)
- **Docstrings**: Google-style for public APIs only

```python
"""Module-level docstring."""

from __future__ import annotations

from typing import Self

from pydantic import BaseModel, EmailStr


class UserCreate(BaseModel):
    """Request schema for user registration."""

    email: EmailStr
    password: str
    name: str
```

### TypeScript (Web)

- **Formatter**: Prettier (default config)
- **Linter**: ESLint with `@typescript-eslint` recommended
- **Framework**: Next.js 15 (App Router)
- **State management**: React Query (TanStack Query) for server state
- **Styling**: Tailwind CSS v4

### Commit Messages

Conventional Commits format:

```
feat: add user preferences API
fix: resolve websocket reconnection loop
docs: update API endpoint references
refactor: extract auth middleware
chore: bump dependencies
test: add backup service unit tests
```

## Architecture Decisions

### Why FastAPI over Django?
- Async-native, better performance for I/O-bound workloads
- Auto-generated OpenAPI docs from Pydantic models
- Lighter weight; no ORM lock-in
- Native WebSocket support via Starlette

### Why Next.js over plain React?
- Server-side rendering for better SEO and initial load
- Built-in API routes for BFF pattern if needed
- File-based routing reduces boilerplate
- React Server Components for optimized bundles

### Why Celery-style Worker?
- Decouples long-running tasks from the API
- Retry logic, task queues, and scheduling baked in
- Horizontal scaling without API changes
- Visibility into task status and results

### Why Redis for both Queue and Cache?
- Single dependency for two concerns
- Pub/Sub enables real-time event distribution to Socket Server
- Battle-tested, well-understood by the community

## Testing Guide

### Python Tests

Uses `pytest` with async support:

```bash
# Run all tests
cd apps/api && pytest

# With coverage
cd apps/api && pytest --cov=app --cov-report=term-missing

# Specific test file
cd apps/api && pytest tests/test_auth.py -v

# Run with database (integration)
cd apps/api && pytest tests/integration/ -v
```

Test structure:
```
tests/
├── conftest.py          # Fixtures (DB session, test client, Redis mock)
├── unit/
│   ├── test_auth.py
│   ├── test_services.py
│   └── test_backups.py
└── integration/
    ├── test_api_endpoints.py
    └── test_worker_tasks.py
```

### TypeScript Tests

Uses Vitest with React Testing Library:

```bash
# Run all tests
cd apps/web && pnpm test

# Watch mode
cd apps/web && pnpm test -- --watch

# Coverage
cd apps/web && pnpm test -- --coverage
```

### E2E Tests

Playwright for end-to-end testing:

```bash
cd apps/web && pnpm exec playwright test
```

## How to Contribute

1. Pick an issue from the tracker, or propose a feature via discussion
2. Fork the repo and create a branch: `feat/your-feature-name`
3. Write tests for your changes
4. Ensure lint passes: `ruff check apps/api apps/worker apps/socket`
5. Ensure types pass: `cd apps/web && pnpm typecheck`
6. Open a pull request against `develop`
7. Await review — all PRs need at least one approval

### Branch Naming

```
feat/add-user-preferences
fix/websocket-memory-leak
docs/update-readme
chore/upgrade-dependencies
```

### PR Checklist

- [ ] Tests pass
- [ ] Linter passes (ruff, prettier, eslint)
- [ ] Type checking passes (mypy, tsc)
- [ ] No new warnings
- [ ] Documentation updated if needed
- [ ] Changeset/CHANGELOG entry added (if applicable)

## Package Overview

```
homelab-os/
├── apps/
│   ├── api/                # FastAPI backend
│   │   ├── app/
│   │   │   ├── main.py          # App entrypoint
│   │   │   ├── config.py        # Settings (pydantic-settings)
│   │   │   ├── database.py      # SQLAlchemy async engine
│   │   │   ├── models/          # SQLAlchemy ORM models
│   │   │   ├── schemas/         # Pydantic request/response schemas
│   │   │   ├── routers/         # Route handlers
│   │   │   ├── services/        # Business logic
│   │   │   ├── middleware/      # Auth, CORS, rate limiting
│   │   │   └── tasks/           # Celery task definitions
│   │   ├── tests/
│   │   ├── Dockerfile
│   │   └── pyproject.toml
│   │
│   ├── web/                # Next.js frontend
│   │   ├── src/
│   │   │   ├── app/             # App Router pages
│   │   │   ├── components/      # React components
│   │   │   ├── lib/             # Utilities, API client
│   │   │   └── styles/          # Global styles
│   │   ├── public/
│   │   ├── Dockerfile
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   │
│   ├── worker/             # Background worker
│   │   ├── app/
│   │   │   ├── worker.py        # Celery app
│   │   │   ├── tasks/           # Task implementations
│   │   │   └── config.py
│   │   ├── tests/
│   │   ├── Dockerfile
│   │   └── pyproject.toml
│   │
│   └── socket/             # WebSocket server
│       ├── app/
│       │   ├── main.py
│       │   ├── handlers.py      # WebSocket event handlers
│       │   └── config.py
│       ├── tests/
│       ├── Dockerfile
│       └── pyproject.toml
│
├── infra/
│   ├── monitoring/
│   │   ├── prometheus.yml
│   │   └── grafana-dashboards/
│   └── proxy/
│       └── traefik.yml
│
├── docs/
├── scripts/
├── homepage/
├── docker-compose.yml
├── docker-compose.dev.yml
├── .env.example
└── README.md
```
