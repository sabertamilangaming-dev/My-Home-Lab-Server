# HomelabOS

A self-hosted, open-source operating system for your homelab. Manage containers, monitor infrastructure, automate workflows, and run AI-powered services — all from a single dashboard.

## Features

- **Dashboard** — Centralized web UI with real-time system overview
- **Container Orchestration** — Deploy and manage Docker containers via Portainer integration
- **Reverse Proxy** — Traefik-powered routing with automatic SSL (Let's Encrypt)
- **AI Chat Interface** — Self-hosted AI assistant with conversation history
- **Background Workers** — Celery-style task queue with Redis broker
- **WebSocket Gateway** — Real-time event streaming and notifications
- **Metrics Stack** — Prometheus + Grafana for infrastructure monitoring
- **Uptime Monitoring** — Track service availability with Uptime Kuma
- **Backup Automation** — Scheduled volume and database backups
- **User Management** — Role-based access control with JWT authentication
- **REST API** — FastAPI backend with auto-generated OpenAPI docs
- **Health Checks** — Service-level health endpoints with database connectivity probes

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Internet / Tailscale                        │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                    ┌──────▼──────┐
                    │   Traefik   │  Reverse Proxy / TLS
                    │  (443/8080) │
                    └──────┬──────┘
                           │
           ┌───────────────┼───────────────────┐
           │               │                   │
    ┌──────▼──────┐ ┌─────▼──────┐  ┌──────────▼──────────┐
    │   Frontend  │ │    API     │  │   Socket Server     │
    │  (Next.js)  │ │ (FastAPI)  │  │  (websockets)       │
    │  :3000      │ │ :8000      │  │  :8001              │
    └──────┬──────┘ └─────┬──────┘  └──────────┬──────────┘
           │              │                     │
           └──────────────┼─────────────────────┘
                          │
                    ┌─────▼──────┐
                    │   Worker   │  Background tasks
                    │  (Celery)  │
                    └─────┬──────┘
                          │
              ┌───────────┼───────────┐
              │           │           │
       ┌──────▼────┐ ┌───▼────┐ ┌────▼──────┐
       │ Postgres  │ │ Redis  │ │   Redis   │
       │  (main)   │ │ (queue)│ │ (pub/sub) │
       └───────────┘ └────────┘ └───────────┘

        ┌──────────┐  ┌──────────┐  ┌──────────┐
        │ Grafana  │  │Prometheus│  │ Kuma    │
        │ :3001    │  │ :9090    │  │ :3002   │
        └──────────┘  └──────────┘  └──────────┘
```

## Quick Start

### Prerequisites

- Docker 24+
- Docker Compose v2
- Git
- A domain name (or Tailscale for local-only access)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-org/homelab-os.git
cd homelab-os

# 2. Copy and configure environment
cp .env.example .env
# Edit .env with your domain, secrets, and email

# 3. Create the Docker network
docker network create homelab-public

# 4. Start all services
docker compose up -d

# 5. Access the dashboard
open https://app.yourdomain.com
```

### Service URLs

| Service              | URL                           | Default Port |
|----------------------|-------------------------------|--------------|
| Dashboard (Web)      | `https://app.<domain>`        | 3000         |
| API                  | `https://api.<domain>`        | 8000         |
| API Docs (Swagger)   | `https://api.<domain>/docs`   | 8000         |
| Traefik Dashboard    | `https://traefik.<domain>`    | 8080         |
| Portainer            | `https://portainer.<domain>`  | 9000         |
| Grafana              | `https://grafana.<domain>`    | 3001         |
| Prometheus           | `https://prometheus.<domain>` | 9090         |
| Uptime Kuma          | `https://uptime.<domain>`     | 3002         |
| AI Chat              | `https://ai.<domain>`         | 3003         |
| Nginx Proxy Manager  | `https://npm.<domain>`        | 8181         |

## Environment Variables

| Variable            | Description                    | Default               |
|---------------------|--------------------------------|-----------------------|
| `DOMAIN`            | Base domain for all services   | `homelab.local`       |
| `ACME_EMAIL`        | Let's Encrypt email            | `admin@example.com`   |
| `POSTGRES_DB`       | Postgres database name         | `homelab`             |
| `POSTGRES_USER`     | Postgres user                  | `homelab`             |
| `POSTGRES_PASSWORD` | Postgres password              | *(required)*          |
| `REDIS_PASSWORD`    | Redis password                 | *(required)*          |
| `SECRET_KEY`        | JWT / session secret           | *(required)*          |
| `TAILSCALE_AUTHKEY` | Tailscale auth key (optional)  | ``                    |
| `CF_TUNNEL_TOKEN`   | Cloudflare Tunnel token (opt.) | ``                    |

## Project Structure

```
homelab-os/
├── apps/
│   ├── api/          # FastAPI backend (Python)
│   ├── web/          # Next.js frontend (TypeScript)
│   ├── worker/       # Background task worker (Python)
│   └── socket/       # WebSocket server (Python)
├── infra/
│   ├── monitoring/   # Prometheus + Grafana config
│   └── proxy/        # Traefik dynamic config
├── docs/             # Documentation
├── scripts/          # Helper scripts
└── homepage/         # homer/dashboard config
```

## Development

See [DEVELOPER.md](docs/DEVELOPER.md) for setup instructions.

```bash
# Start dev environment
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# Run API tests
cd apps/api && pytest

# Run web tests
cd apps/web && pnpm test
```

## API Documentation

Once running, interactive API docs are available at:

- Swagger UI: `https://api.<domain>/docs`
- ReDoc: `https://api.<domain>/redoc`

See [API.md](docs/API.md) for full endpoint reference.

## Monitoring Stack

- **Prometheus** scrapes metrics from all services
- **Grafana** provides pre-built dashboards for:
  - System resources (CPU, RAM, disk)
  - Container health
  - API request latency and error rates
  - Redis and Postgres performance
- **Uptime Kuma** monitors external and internal endpoint availability

## Backup & Restore

### Automated Backups

Backups run daily at 2 AM via the worker service. They include:
- Postgres database dump (encrypted)
- Application data volumes
- Traefik certificates

### Manual Backup

```bash
# Database
docker compose exec postgres pg_dump -U homelab homelab > backup.sql

# Volumes
docker run --rm -v homelab_data:/data -v $(pwd):/backup alpine \
  tar czf /backup/data-backup.tar.gz -C /data .

# Full system state
./scripts/backup.sh
```

### Restore

```bash
# Database
cat backup.sql | docker compose exec -T postgres psql -U homelab homelab

# Volumes
docker run --rm -v homelab_data:/data -v $(pwd):/backup alpine \
  tar xzf /backup/data-backup.tar.gz -C /data
```

## Troubleshooting

| Problem                      | Likely Cause                | Solution                             |
|------------------------------|-----------------------------|--------------------------------------|
| Dashboard shows 502          | API container not ready     | `docker compose logs api`            |
| SSL certificate errors       | Traefik ACME setup          | Verify `ACME_EMAIL` and DNS records  |
| Database connection refused  | Postgres still starting     | `docker compose logs postgres`       |
| Redis connection errors      | Redis password mismatch     | Check `REDIS_PASSWORD` in .env       |
| Portainer won't connect      | Docker socket not mounted   | Verify `/var/run/docker.sock` mount  |

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [DEVELOPER.md](docs/DEVELOPER.md).

1. Fork the repository
2. Create a feature branch (`git checkout -b feat/my-feature`)
3. Commit changes (`git commit -m 'feat: add my feature'`)
4. Push to the branch (`git push origin feat/my-feature`)
5. Open a Pull Request

All commits must follow [Conventional Commits](https://www.conventionalcommits.org/).

## License

MIT License. See [LICENSE](LICENSE) for details.
