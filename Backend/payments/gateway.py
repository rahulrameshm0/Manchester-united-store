"""Payment gateway abstraction and payment method configuration.

The bundled gateway is a deterministic mock for the demo storefront. It never
persists or logs raw card data. Swap in a real provider (for example Stripe
PaymentIntents / hosted checkout) behind the same interface for production and
set ``PAYMENT_PROVIDER`` in the environment.
"""

import secrets
from dataclasses import dataclass

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

DECLINE_TEST_CARD = "4000000000000002"
INSUFFICIENT_FUNDS_TEST_CARD = "4000000000009995"

DECLINE_CODES = {
    DECLINE_TEST_CARD: "card_declined",
    INSUFFICIENT_FUNDS_TEST_CARD: "insufficient_funds",
}

# Methods the storefront knows how to present. Which ones are actually offered
# is controlled by the PAYMENT_ENABLED_METHODS setting.
PAYMENT_METHOD_CATALOG = {
    "card": {
        "label": "Credit or debit card",
        "description": "Visa, Mastercard, American Express and Discover",
        "icon": "card-outline",
    },
    "paypal": {
        "label": "PayPal",
        "description": "Pay with your PayPal balance or linked account",
        "icon": "logo-paypal",
    },
    "razorpay": {
        "label": "Razorpay",
        "description": "UPI, cards, netbanking and wallets via Razorpay",
        "icon": "wallet-outline",
    },
    "cod": {
        "label": "Cash on Delivery",
        "description": "Pay with cash when your order is delivered",
        "icon": "cash-outline",
    },
}
DEFAULT_ENABLED_METHODS = ("card", "paypal", "razorpay", "cod")


def enabled_method_ids():
    configured = getattr(settings, "PAYMENT_ENABLED_METHODS", None)
    if configured is None:
        configured = DEFAULT_ENABLED_METHODS
    if isinstance(configured, str):
        raw_values = configured.split(",")
    else:
        raw_values = list(configured)
    methods = []
    for value in raw_values:
        method_id = str(value).strip().lower()
        if method_id in PAYMENT_METHOD_CATALOG and method_id not in methods:
            methods.append(method_id)
    return methods


def available_methods():
    return [
        {"id": method_id, **PAYMENT_METHOD_CATALOG[method_id], "enabled": True}
        for method_id in enabled_method_ids()
    ]


def luhn_valid(digits):
    total = 0
    reverse = digits[::-1]
    for index, char in enumerate(reverse):
        value = int(char)
        if index % 2 == 1:
            value *= 2
            if value > 9:
                value -= 9
        total += value
    return total % 10 == 0


def detect_brand(digits):
    if digits.startswith("4"):
        return "Visa"
    if len(digits) == 15 and digits.startswith(("34", "37")):
        return "American Express"
    if len(digits) == 16 and 51 <= int(digits[:2]) <= 55:
        return "Mastercard"
    if len(digits) == 16 and 2221 <= int(digits[:4]) <= 2720:
        return "Mastercard"
    if digits.startswith(("6011", "65")):
        return "Discover"
    return "Card"


@dataclass(frozen=True)
class ChargeResult:
    status: str
    card_brand: str
    card_last4: str
    transaction_id: str = ""
    failure_code: str = ""


class MockPaymentGateway:
    provider = "mock"

    def charge(self, amount, currency, card_number):
        digits = str(card_number)
        brand = detect_brand(digits)
        last4 = digits[-4:]

        failure_code = DECLINE_CODES.get(digits)
        if failure_code:
            return ChargeResult(
                status="declined",
                card_brand=brand,
                card_last4=last4,
                failure_code=failure_code,
            )

        if digits == "4000000000000069":
            # Expired-style test card (expiry is checked earlier; this keeps the
            # mock gateway's decline edge case explicit).
            return ChargeResult(
                status="declined",
                card_brand=brand,
                card_last4=last4,
                failure_code="expired_card",
            )

        return ChargeResult(
            status="succeeded",
            card_brand=brand,
            card_last4=last4,
            transaction_id=f"mock_{secrets.token_hex(12)}",
        )

    def charge_saved(self, amount, currency, method_type, card_brand="", card_last4=""):
        """Charge a tokenised saved payment method (card or PayPal)."""
        if method_type == "paypal":
            brand = "PayPal"
            last4 = ""
        else:
            brand = card_brand or "Card"
            last4 = card_last4
        return ChargeResult(
            status="succeeded",
            card_brand=brand,
            card_last4=last4,
            transaction_id=f"mock_{secrets.token_hex(12)}",
        )


def get_gateway():
    provider = str(getattr(settings, "PAYMENT_PROVIDER", "mock") or "mock")
    provider = provider.strip().lower()
    if provider == "mock":
        return MockPaymentGateway()
    raise ImproperlyConfigured(
        f"Unsupported PAYMENT_PROVIDER {provider!r}. Configure a gateway "
        "adapter in payments/gateway.py before enabling it."
    )
