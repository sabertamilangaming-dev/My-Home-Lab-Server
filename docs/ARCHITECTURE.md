# Architecture

## System Overview

HomelabOS follows a microservices architecture deployed as a unified Docker Compose stack. Each service is independently scalable, communicates over the internal Docker network, and is exposed externally through a Traefik reverse proxy.

## Component Diagram

```
                            ┌──────────────┐
                            │   External    │
                            │    Traffic    │
                            └──────┬───────┘
                                   │
                            ┌──────▼───────┐
                            │   Traefik    │
                            │   :443/8080  │
                            │ TLS / ACME   │
                            └──────┬───────┘
                                   │
                    ┌──────────────┼──────────────────┐
                    │              │                   │
             ┌──────▼──────┐ ┌────▼──────┐    ┌───────▼────────┐
             │   Traefik   │ │           │    │                │
             │   Router    │ │  Public   │    │    Internal    │
             │  (services) │ │  Network  │    │    Network     │
             └─────────────┘ │ homelab-  │    │   (unexposed)  │
                             │ public    │    │                │
                             └────┬──────┘    └───────┬────────┘
                                  │                   │
              ┌───────────────────┼───────────────────┼──────────────────┐
              │                   │                   │                  │
       ┌──────▼──────┐    ┌──────▼──────┐    ┌──────▼──────┐   ┌────────▼────────┐
       │  Frontend   │    │     API     │    │   Socket    │   │    Worker       │
       │  Next.js    │◄──►│  FastAPI    │◄──►│   Server    │   │  Background    │
       │  :3000      │    │  :8000      │    │  :8001      │   │  Tasks         │
       └─────────────┘    └──────┬──────┘    └──────┬──────┘   └────────┬────────┘
                                 │                   │                  │
                                 └───────────────────┼──────────────────┘
                                                     │
                                    ┌────────────────┼────────────────┐
                                    │                │                │
                             ┌──────▼──────┐  ┌─────▼──────┐  ┌──────▼───────┐
                             │  Postgres   │  │    Redis   │  │    Redis     │
                             │  :5432      │  │  :6379     │  │  :6380       │
                             │  Relational │  │  Task Queue│  │  Pub/Sub     │
                             │  Storage    │  │            │  │  Events      │
                             └─────────────┘  └────────────┘  └──────────────┘

                             ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
                             │   Grafana    │  │  Prometheus   │  │  Uptime      │
                             │  :3001       │  │  :9090        │  │  Kuma :3002  │
                             │  Dashboards  │  │  Metrics      │  │  Monitoring  │
                             └──────────────┘  └──────────────┘  └──────────────┘
```

## Data Flow

### API Request Flow

```
Client ──► Traefik (TLS termination)
            └──► Router (host-based: api.<domain>)
                  └──► API Container (:8000)
                        ├──► AuthMiddleware (JWT validation)
                        ├──► Route Handler
                        │     ├──► Database (Postgres)
                        │     └──► Cache (Redis)
                        └──► Response ──► Client
```

### WebSocket Event Flow

```
Client ──► Traefik ──► Socket Server (:8001)
            └──► WebSocket Upgrade
                  ├──► Redis Pub/Sub (events)
                  ├──► Broadcast to room
                  └──► Real-time push to clients
```

### Background Task Flow

```
API ──► Enqueue task (Redis queue)
        └──► Worker picks up task
              ├──► Execute job logic
              ├──► Update database
              ├──► Publish result event (Redis Pub/Sub)
              └──► Socket Server pushes to clients
```

## Service Descriptions

### Traefik
Entry point for all external traffic. Handles TLS termination via Let's Encrypt (ACME), host-based routing, and load balancing. Routes requests to the correct internal service based on the subdomain.

### Frontend (Next.js)
React-based single-page application providing the dashboard UI. Communicates with the API via REST and with the Socket Server via WebSocket for real-time updates.

### API (FastAPI)
Python async REST API handling authentication, resource management, user preferences, and orchestration logic. Auto-generated OpenAPI docs at `/docs`. Uses SQLAlchemy async with Postgres and Redis for caching and session management.

### Worker
Consumes tasks from the Redis queue. Handles: backup jobs, health check probes, notification dispatch, data aggregation, and scheduled maintenance. Can be horizontally scaled for throughput.

### Socket Server
Manages persistent WebSocket connections. Handles event broadcasting, room-based messaging, and real-time dashboards. Uses Redis Pub/Sub for cross-instance communication.

### Postgres
Primary relational database. Stores users, services, configurations, and application state. Uses WAL archiving for point-in-time recovery.

### Redis
Three logical roles: task queue (worker), Pub/Sub (socket events), and cache (API responses, session data).

## Network Topology

- `homelab-public` — External-facing Docker network. Traefik, Frontend, API, Socket, and monitoring tools attach here.
- Internal Docker network (default `homelab-os_default`) — Backing services (Postgres, Redis) are only accessible from this network.
- All inter-service communication uses internal Docker DNS (`http://api:8000`, `redis://redis:6379`).

## Security Architecture

- **TLS Termination**: All external traffic is encrypted via Traefik + Let's Encrypt.
- **Authentication**: JWT-based access tokens with refresh rotation. Passwords hashed with bcrypt.
- **Network Segmentation**: Backing databases are not exposed externally. Only Traefik binds to host ports 80/443.
- **Secrets Management**: Sensitive values injected via environment variables at runtime. Never committed to version control.
- **Security Scanning**: Trivy scans filesystem for CVEs on every commit. Dependabot handles dependency updates.

## Scalability Considerations

- **Stateless Services**: API, Worker, and Socket Server are stateless behind Traefik. Scale with `docker compose up -d --scale api=3`.
- **Database**: Postgres can be upgraded to a managed instance or replicated. Redis supports clustering.
- **Worker**: Multiple worker instances consume from the same queue for parallel task processing.
- **Session Affinity**: WebSocket connections require sticky sessions. Traefik's sticky session middleware handles this.
