"""Custom security middleware for API responses."""

from django.conf import settings


API_CONTENT_SECURITY_POLICY = "default-src 'none'; frame-ancestors 'none'"
API_PERMISSIONS_POLICY = (
    "accelerometer=(), camera=(), geolocation=(), gyroscope=(), "
    "magnetometer=(), microphone=(), payment=(), usb=()"
)


class ApiSecurityHeadersMiddleware:
    """Add defence-in-depth headers to every /api/ response."""

    def __init__(self, get_response):
        self.get_response = get_response
        self.api_prefix = getattr(settings, "API_SECURITY_PREFIX", "/api/")

    def __call__(self, request):
        response = self.get_response(request)
        if request.path.startswith(self.api_prefix):
            response.setdefault(
                "Content-Security-Policy", API_CONTENT_SECURITY_POLICY
            )
            response.setdefault("Permissions-Policy", API_PERMISSIONS_POLICY)
            response.setdefault("Cross-Origin-Resource-Policy", "same-site")
            response.setdefault("Referrer-Policy", "no-referrer")
            response.setdefault(
                "Cache-Control", "no-store, no-cache, must-revalidate, private"
            )
            response.setdefault("Pragma", "no-cache")
        return response
