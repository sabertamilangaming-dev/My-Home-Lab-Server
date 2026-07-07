from __future__ import annotations

import time
from typing import Callable

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.config import settings
from app.services.metrics import (
    http_request_duration_seconds,
    http_requests_in_progress,
    http_requests_total,
    request_size_bytes,
    response_size_bytes,
)


class MetricsMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        if not settings.METRICS_ENABLED:
            return await call_next(request)

        method = request.method
        path = request.url.path

        http_requests_in_progress.labels(method=method).inc()
        start_time = time.time()

        try:
            response = await call_next(request)

            duration = time.time() - start_time
            status_code = response.status_code

            http_requests_total.labels(
                method=method, endpoint=path, status=status_code
            ).inc()
            http_request_duration_seconds.labels(method=method, endpoint=path).observe(
                duration
            )

            content_length = request.headers.get("content-length")
            if content_length:
                request_size_bytes.labels(method=method).observe(int(content_length))

            content_length = response.headers.get("content-length")
            if content_length:
                response_size_bytes.labels(method=method).observe(int(content_length))

            return response
        except Exception:
            duration = time.time() - start_time
            http_requests_total.labels(method=method, endpoint=path, status=500).inc()
            http_request_duration_seconds.labels(method=method, endpoint=path).observe(
                duration
            )
            raise
        finally:
            http_requests_in_progress.labels(method=method).dec()
