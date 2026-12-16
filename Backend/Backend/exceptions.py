"""DRF exception handlers that never expose internal details to clients."""

import logging

from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger("united.security")


def api_exception_handler(exc, context):
    """Use DRF's handler, but log and mask unexpected server errors."""

    response = exception_handler(exc, context)
    if response is None:
        logger.exception("Unhandled API exception: %s", type(exc).__name__)
        return Response(
            {"detail": "A server error occurred. Please try again later."},
            status=500,
        )
    return response
