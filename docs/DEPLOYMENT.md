# Deployment Guide

## Production Deployment

### Prerequisites

- Linux server (Ubuntu 24.04 LTS recommended)
- Docker 24+ and Docker Compose v2
- Git
- Domain name with DNS pointed at your server (A record)
- Ports 80 and 443 open (or Tailscale/Cloudflare Tunnel)

### Quick Deploy

```bash
# SSH into your server
ssh user@your-server

# Clone the repository
git clone https://github.com/your-org/homelab-os.git /opt/homelab-os
cd /opt/homelab-os

# Configure environment
cp .env.example .env
nano .env  # Set DOMAIN, secrets, email

# Create network and start
docker network create homelab-public
docker compose up -d
```

### CI/CD Automated Deploy

The GitHub Actions workflow in `.github/workflows/ci.yml` handles automated deployment on push to `main`. Set these repository secrets:

| Secret            | Description                          |
|-------------------|--------------------------------------|
| `DEPLOY_HOST`     | Server IP or hostname                |
| `DEPLOY_USER`     | SSH user                             |
| `DEPLOY_KEY`      | SSH private key (deploy key)         |
| `GITHUB_TOKEN`    | Auto-injected by GitHub Actions      |

## Docker Compose Deployment

### Stack Layout

The `docker-compose.yml` defines the full application stack. All services use the `homelab-public` network for external routing and the default internal network for inter-service communication.

### Environment File

```bash
# .env — required variables
DOMAIN=homelab.example.com
ACME_EMAIL=admin@example.com
POSTGRES_DB=homelab
POSTGRES_USER=homelab
POSTGRES_PASSWORD=CHANGE_ME_STRONG_PASSWORD
REDIS_PASSWORD=CHANGE_ME_ANOTHER_PASSWORD
SECRET_KEY=generate-with-openssl-rand-base64-32
```

Generate secrets:
```bash
openssl rand -base64 32  # For SECRET_KEY
openssl rand -base64 24  # For POSTGRES_PASSWORD
openssl rand -base64 24  # For REDIS_PASSWORD
```

### Starting Services

```bash
# Start all services
docker compose up -d

# View logs
docker compose logs -f

# Check service status
docker compose ps

# Restart a specific service
docker compose restart api
```

### Updating Services

```bash
# Pull latest images and restart
docker compose pull
docker compose up -d --remove-orphans

# Clean up old images
docker system prune -f
```

## Traefik Configuration

Traefik handles all incoming HTTP/HTTPS traffic, TLS termination, and service routing.

### Dynamic Configuration

Located in `infra/proxy/traefik.yml`:

```yaml
# TLS configuration
tls:
  certificates:
    - certFile: /certs/cert.pem
      keyFile: /certs/key.pem
  options:
    default:
      minVersion: VersionTLS12
      sniStrict: true
```

### Middleware Stack

- **Rate limiting** — 100 req/s per IP
- **Security headers** — HSTS, X-Frame-Options, CSP
- **Compression** — Gzip for text assets
- **IP whitelisting** — Optional for admin routes

### Docker Labels

Each service is auto-discovered via Docker labels in `docker-compose.yml`:

```yaml
labels:
  - "traefik.enable=true"
  - "traefik.http.routers.api.rule=Host(`api.${DOMAIN}`)"
  - "traefik.http.services.api.loadbalancer.server.port=8000"
```

## Cloudflare Tunnel Setup

For servers behind NAT or without a public IP:

```bash
# 1. Set CF_TUNNEL_TOKEN in .env
# 2. Uncomment the cloudflared service in docker-compose.yml
# 3. Restart the stack
docker compose up -d
```

Cloudflare Tunnel creates an encrypted tunnel to Cloudflare's edge, so no ports need to be open. Traefik still handles TLS internally.

## Tailscale Setup

For private homelab access without public DNS:

```bash
# 1. Set TAILSCALE_AUTHKEY in .env
# 2. Uncomment the tailscale service
# 3. Restart
docker compose up -d
```

Access services via Tailscale IP or MagicDNS names. Can be combined with Traefik for TLS within the Tailnet.

## Backup Strategies

### Automated (via Worker)

The worker runs scheduled backups:
- **Daily at 2:00 AM**: Full database dump + volume backup
- **Weekly on Sunday**: Full backup with pruning (keeps 4 weekly backups)
- **Monthly on 1st**: Archive backup (keeps 12 monthly backups)

### Manual Backup Commands

```bash
# Database
docker compose exec -T postgres pg_dump \
  -U $POSTGRES_USER $POSTGRES_DB | gzip > backup-$(date +%Y%m%d).sql.gz

# Application data
docker run --rm -v homelab_data:/data \
  -v $(pwd):/backup alpine \
  tar czf /backup/homelab-data-$(date +%Y%m%d).tar.gz -C /data .

# Traefik certificates
docker run --rm -v homelab_certs:/data \
  -v $(pwd):/backup alpine \
  tar czf /backup/certs-$(date +%Y%m%d).tar.gz -C /data .
```

### Off-site Backup

Configure `rclone` or `rsync` to push backups to:
- S3-compatible storage (MinIO, Backblaze B2)
- Another server via rsync
- Cloud storage (Google Drive, Dropbox via rclone)

## Monitoring Setup

### Prometheus

- **Scrape interval**: 15s
- **Retention**: 30 days (configurable in `infra/monitoring/prometheus.yml`)
- **Targets**: All services, Postgres exporter, Redis exporter, Node exporter

### Grafana

- **Default dashboards**: System overview, Docker containers, API metrics
- **Data sources**: Prometheus (metrics), Postgres (application data)
- **Alerting**: Email and webhook notifications via Grafana Alerting

### Access

```bash
# Default credentials
Username: admin
Password: admin (change on first login)
```

## Performance Tuning

### Docker Resource Limits

```yaml
# In docker-compose.yml
services:
  api:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 1G
        reservations:
          cpus: '0.5'
          memory: 256M
```

### Postgres Tuning

Edit `infra/postgres/postgresql.conf`:

```ini
shared_buffers = 256MB
effective_cache_size = 768MB
maintenance_work_mem = 64MB
work_mem = 16MB
max_connections = 50
```

### Redis Tuning

Redis runs with defaults for most setups. For high-traffic:

```ini
maxmemory-policy allkeys-lru
maxmemory 512mb
```

## Security Hardening

### Checklist

- [ ] Change all default passwords
- [ ] Enable firewall (UFW): `ufw allow 80,443/tcp`
- [ ] Disable SSH password auth, use SSH keys only
- [ ] Keep Docker and host OS updated
- [ ] Run `docker system prune` periodically
- [ ] Enable Docker content trust: `export DOCKER_CONTENT_TRUST=1`
- [ ] Use read-only root filesystem in containers where possible
- [ ] Bind mount Docker socket only to containers that need it
- [ ] Regularly rotate secrets and API keys
- [ ] Monitor logs with Fail2ban or similar

### Docker Security

```yaml
services:
  api:
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    cap_add:
      - NET_BIND_SERVICE
    read_only: true
    tmpfs:
      - /tmp
```

### Regular Audits

- Trivy scans run automatically on every commit (CI)
- Dependabot opens PRs for vulnerable dependencies
- Review container logs weekly
- Check Grafana dashboards for anomalies
