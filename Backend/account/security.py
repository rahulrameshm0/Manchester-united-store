"""Brute-force protection helpers for sign-in attempts."""

import hashlib
import logging

from django.conf import settings
from django.core.cache import cache

logger = logging.getLogger("united.security")

MAX_FAILED_LOGINS = getattr(settings, "LOGIN_MAX_ATTEMPTS", 5)
LOCKOUT_SECONDS = getattr(settings, "LOGIN_LOCKOUT_SECONDS", 900)


def get_client_ip(request):
    """Return the client IP, trusting proxy headers only when configured."""

    if getattr(settings, "TRUST_PROXY_HEADERS", False):
        forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
        if forwarded:
            return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR") or "unknown"


def _lockout_key(ip, email):
    digest = hashlib.sha256(f"{ip.lower()}:{email.lower()}".encode()).hexdigest()
    return f"login-failures:{digest}"


def lockout_status(ip, email):
    """Return (is_locked, retry_after_seconds) for this IP/email pair."""

    key = _lockout_key(ip, email)
    attempts = cache.get(key, 0)
    if attempts >= MAX_FAILED_LOGINS:
        ttl = cache.ttl(key) if hasattr(cache, "ttl") else None
        return True, int(ttl) if ttl and ttl > 0 else LOCKOUT_SECONDS
    return False, 0


def record_failed_login(ip, email):
    key = _lockout_key(ip, email)
    attempts = cache.get(key, 0) + 1
    cache.set(key, attempts, LOCKOUT_SECONDS)
    logger.warning(
        "Failed sign-in attempt %s/%s for ip=%s", attempts, MAX_FAILED_LOGINS, ip
    )
    return attempts


def clear_login_failures(ip, email):
    cache.delete(_lockout_key(ip, email))
