"""Razorpay integration helpers.

Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable live Razorpay Checkout.
Without keys the storefront uses a deterministic demo flow so the method can
still be exercised without real money moving.
"""

import base64
import hashlib
import hmac
import json
from decimal import Decimal, ROUND_HALF_UP
from urllib import error, request

from django.conf import settings

RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/orders"


class RazorpayError(Exception):
    pass


def razorpay_key_id():
    return str(getattr(settings, "RAZORPAY_KEY_ID", "") or "").strip()


def razorpay_key_secret():
    return str(getattr(settings, "RAZORPAY_KEY_SECRET", "") or "").strip()


def razorpay_configured():
    return bool(razorpay_key_id() and razorpay_key_secret())


def _minor_units(amount):
    return int(
        (Decimal(amount) * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    )


def create_razorpay_order(amount, currency, receipt, notes=None):
    key_id = razorpay_key_id()
    key_secret = razorpay_key_secret()
    payload = {
        "amount": _minor_units(amount),
        "currency": str(currency).upper(),
        "receipt": str(receipt)[:40],
        "payment_capture": 1,
        "notes": notes or {},
    }
    auth = base64.b64encode(f"{key_id}:{key_secret}".encode()).decode()
    req = request.Request(
        RAZORPAY_ORDERS_URL,
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Basic {auth}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    try:
        with request.urlopen(req, timeout=10) as response:
            return json.loads(response.read().decode())
    except error.HTTPError as exc:
        try:
            detail = json.loads(exc.read().decode()).get("error", {})
        except Exception:
            detail = {}
        raise RazorpayError(
            detail.get("description")
            or "Razorpay could not create a payment order."
        ) from exc
    except (error.URLError, TimeoutError, ValueError) as exc:
        raise RazorpayError(
            "Unable to reach Razorpay. Please try again."
        ) from exc


def verify_razorpay_signature(order_id, payment_id, signature):
    secret = razorpay_key_secret()
    if not (order_id and payment_id and signature and secret):
        return False
    expected = hmac.new(
        secret.encode(),
        f"{order_id}|{payment_id}".encode(),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, str(signature))
