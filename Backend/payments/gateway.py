"""Payment gateway abstraction.

The bundled gateway is a deterministic mock for the demo storefront. It never
persists or logs raw card data. Swap in a real provider (for example Stripe
PaymentIntents / hosted checkout) behind the same interface for production.
"""

import secrets
from dataclasses import dataclass

DECLINE_TEST_CARD = "4000000000000002"
INSUFFICIENT_FUNDS_TEST_CARD = "4000000000009995"

DECLINE_CODES = {
    DECLINE_TEST_CARD: "card_declined",
    INSUFFICIENT_FUNDS_TEST_CARD: "insufficient_funds",
}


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


def get_gateway():
    return MockPaymentGateway()
