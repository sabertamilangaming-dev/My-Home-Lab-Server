# API Reference

Base URL: `https://api.<domain>` (production) or `http://localhost:8000` (dev)

Interactive docs: `https://api.<domain>/docs` (Swagger) or `https://api.<domain>/redoc` (ReDoc)

## Authentication

Most endpoints require a Bearer token in the `Authorization` header:

```http
Authorization: Bearer <access_token>
```

### Obtain Tokens

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "your-password"
}
```

**Response**:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "expires_in": 3600
}
```

### Refresh Token

```http
POST /api/v1/auth/refresh
Content-Type: application/json

{
  "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

### Register

```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "secure-password-here",
  "name": "User Name"
}
```

**Response**: `201 Created`
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "User Name",
  "created_at": "2026-01-01T00:00:00Z"
}
```

## Health

### Health Check

```http
GET /api/v1/health
```

**Response**:
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "uptime_seconds": 3600,
  "database": "connected",
  "redis": "connected",
  "timestamp": "2026-01-01T00:00:00Z"
}
```

### Readiness Probe

```http
GET /api/v1/health/ready
```

Returns `200 OK` when all dependencies are available. Used by Docker health checks.

## Users

### Get Current User

```http
GET /api/v1/users/me
Authorization: Bearer <token>
```

**Response**:
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "User Name",
  "role": "admin",
  "created_at": "2026-01-01T00:00:00Z",
  "updated_at": "2026-01-01T00:00:00Z"
}
```

### Update Current User

```http
PATCH /api/v1/users/me
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "New Name"
}
```

### List Users (Admin)

```http
GET /api/v1/users?page=1&page_size=20
Authorization: Bearer <token>
```

**Response**:
```json
{
  "items": [...],
  "total": 42,
  "page": 1,
  "page_size": 20,
  "total_pages": 3
}
```

## Services

### List Services

```http
GET /api/v1/services
Authorization: Bearer <token>
```

### Get Service Details

```http
GET /api/v1/services/{service_id}
Authorization: Bearer <token>
```

### Create Service

```http
POST /api/v1/services
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "My App",
  "domain": "myapp.example.com",
  "port": 8080,
  "icon": "docker",
  "health_check_url": "http://myapp:8080/health"
}
```

### Update Service

```http
PATCH /api/v1/services/{service_id}
Authorization: Bearer <token>
```

### Delete Service

```http
DELETE /api/v1/services/{service_id}
Authorization: Bearer <token>
```

**Response**: `204 No Content`

## Backups

### List Backups

```http
GET /api/v1/backups
Authorization: Bearer <token>
```

### Create Backup

```http
POST /api/v1/backups
Authorization: Bearer <token>
```

**Response**: `202 Accepted`
```json
{
  "id": "uuid",
  "status": "running",
  "created_at": "2026-01-01T00:00:00Z"
}
```

### Get Backup Status

```http
GET /api/v1/backups/{backup_id}
Authorization: Bearer <token>
```

### Download Backup

```http
GET /api/v1/backups/{backup_id}/download
Authorization: Bearer <token>
```

**Response**: Binary file download (`application/gzip`)

## Metrics

### Get System Metrics

```http
GET /api/v1/metrics/system
Authorization: Bearer <token>
```

**Response**:
```json
{
  "cpu_percent": 45.2,
  "memory_percent": 62.1,
  "disk_percent": 71.3,
  "uptime_seconds": 86400,
  "containers_running": 12,
  "timestamp": "2026-01-01T00:00:00Z"
}
```

### Get Historical Metrics

```http
GET /api/v1/metrics/history?range=24h
Authorization: Bearer <token>
```

## Alerts

### List Alerts

```http
GET /api/v1/alerts?status=open
Authorization: Bearer <token>
```

### Acknowledge Alert

```http
PATCH /api/v1/alerts/{alert_id}
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "acknowledged"
}
```

## WebSocket Events

Connect to `wss://socket.<domain>/ws` with JWT token:

```javascript
const ws = new WebSocket("wss://socket.domain/ws?token=<access_token>");
```

### Events

| Event              | Direction     | Description                    |
|--------------------|---------------|--------------------------------|
| `system.health`    | Server → Client | Periodic health update       |
| `backup.completed` | Server → Client | Backup finished              |
| `backup.failed`    | Server → Client | Backup failed                |
| `alert.triggered`  | Server → Client | New alert fired              |
| `service.status`   | Server → Client | Service state change         |
| `user.notification`| Server → Client | Push notification            |

### Example

```json
// Server → Client
{
  "event": "system.health",
  "data": {
    "cpu": 45.2,
    "memory": 62.1,
    "disk": 71.3,
    "timestamp": "2026-01-01T00:00:00Z"
  }
}
```

## Error Handling

All errors follow a consistent format:

```json
{
  "detail": [
    {
      "loc": ["body", "email"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

### HTTP Status Codes

| Code | Meaning                    |
|------|----------------------------|
| 200  | Success                    |
| 201  | Created                    |
| 204  | No Content                 |
| 400  | Bad Request / Validation   |
| 401  | Unauthorized (no token)    |
| 403  | Forbidden (wrong role)     |
| 404  | Not Found                  |
| 409  | Conflict (duplicate)       |
| 422  | Unprocessable Entity       |
| 429  | Rate Limited               |
| 500  | Internal Server Error      |

## Rate Limiting

- Authenticated: 100 requests/minute
- Unauthenticated: 20 requests/minute
- Rate limit headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`
