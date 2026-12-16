import json
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from .models import Order, Payment

User = get_user_model()

PASSWORD = "Theatre0fDreams!"

SHIPPING = {
    "full_name": "Ryan Giggs",
    "email": "fan@example.com",
    "address_line1": "1 Sir Matt Busby Way",
    "address_line2": "Old Trafford",
    "city": "Manchester",
    "postcode": "M16 0RA",
    "country": "United Kingdom",
}

CARD = {
    "cardholder_name": "Ryan Giggs",
    "card_number": "4242 4242 4242 4242",
    "exp_month": 12,
    "exp_year": 2035,
    "cvc": "123",
}

DECLINED_CARD = {**CARD, "card_number": "4000 0000 0000 0002"}


class PaymentAPITests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            email="fan@example.com",
            password=PASSWORD,
            first_name="Ryan",
            last_name="Giggs",
        )
        self.other = User.objects.create_user(
            email="other@example.com", password=PASSWORD
        )
        self.client = APIClient()
        self.token = self.authenticate(self.client, "fan@example.com")

    def authenticate(self, client, email):
        response = client.post(
            reverse("account-login"),
            {"email": email, "password": PASSWORD},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}"
        )
        return response.data["access"]

    def payload(self, items=None, promo_code="", **overrides):
        data = {
            "items": items
            or [
                {
                    "product_id": "home-shirt-25-26",
                    "size": "M",
                    "quantity": 1,
                }
            ],
            "shipping": SHIPPING,
            "promo_code": promo_code,
        }
        data.update(overrides)
        return data

    def create_order(self, items=None, promo_code="", **extra):
        return self.client.post(
            reverse("order-list-create"),
            self.payload(items=items, promo_code=promo_code),
            format="json",
            **extra,
        )

    def pay(self, order_number, card=None, client=None):
        client = client or self.client
        return client.post(
            reverse("order-pay", kwargs={"order_number": order_number}),
            card or CARD,
            format="json",
        )

    # Auth & methods -------------------------------------------------------
    def test_order_endpoints_require_authentication(self):
        anonymous = APIClient()
        order_number = "UTD-TEST1234"

        self.assertEqual(
            anonymous.get(reverse("order-list-create")).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertEqual(
            anonymous.post(
                reverse("order-list-create"), self.payload(), format="json"
            ).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertEqual(
            anonymous.get(
                reverse("order-detail", kwargs={"order_number": order_number})
            ).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertEqual(
            anonymous.post(
                reverse("order-pay", kwargs={"order_number": order_number}),
                CARD,
                format="json",
            ).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertEqual(
            anonymous.post(
                reverse("order-cancel", kwargs={"order_number": order_number})
            ).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_payment_methods_endpoint_is_public(self):
        response = APIClient().get(reverse("payment-methods"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["demo_mode"])
        self.assertEqual(response.data["methods"][0]["id"], "card")

    # Order creation & pricing --------------------------------------------
    def test_create_order_uses_server_side_prices(self):
        response = self.client.post(
            reverse("order-list-create"),
            self.payload(
                items=[
                    {
                        "product_id": "home-shirt-25-26",
                        "size": "M",
                        "quantity": 1,
                        "price": "0.01",
                        "unit_price": "0.01",
                    }
                ],
                total="0.01",
                subtotal="0.01",
            ),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.data
        self.assertTrue(data["order_number"].startswith("UTD-"))
        self.assertEqual(data["status"], Order.Status.PENDING)
        self.assertEqual(Decimal(data["subtotal"]), Decimal("85.00"))
        self.assertEqual(Decimal(data["shipping"]), Decimal("0.00"))
        self.assertEqual(Decimal(data["total"]), Decimal("85.00"))
        self.assertEqual(data["currency"], "GBP")
        self.assertEqual(len(data["items"]), 1)

        order = Order.objects.get(order_number=data["order_number"])
        self.assertEqual(order.user, self.user)
        item = order.items.get()
        self.assertEqual(item.unit_price, Decimal("85.00"))
        self.assertEqual(item.line_total, Decimal("85.00"))
        self.assertEqual(order.total, Decimal("85.00"))

    def test_promo_and_shipping_calculation(self):
        response = self.create_order(promo_code="united10")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(response.data["discount"]), Decimal("8.50"))
        self.assertEqual(Decimal(response.data["shipping"]), Decimal("0.00"))
        self.assertEqual(Decimal(response.data["total"]), Decimal("76.50"))

        mug = self.create_order(
            items=[
                {
                    "product_id": "crest-mug",
                    "size": "One Size",
                    "quantity": 1,
                }
            ],
            promo_code="UNITED10",
        )
        self.assertEqual(mug.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(mug.data["subtotal"]), Decimal("14.00"))
        self.assertEqual(Decimal(mug.data["discount"]), Decimal("1.40"))
        self.assertEqual(Decimal(mug.data["shipping"]), Decimal("4.99"))
        self.assertEqual(Decimal(mug.data["total"]), Decimal("17.59"))

    def test_invalid_promo_code_rejected(self):
        response = self.create_order(promo_code="FREE100")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("promo_code", response.data)

    def test_product_and_size_validation(self):
        unknown = self.create_order(
            items=[
                {
                    "product_id": "not-a-real-product",
                    "size": "M",
                    "quantity": 1,
                }
            ]
        )
        self.assertEqual(unknown.status_code, status.HTTP_400_BAD_REQUEST)

        bad_size = self.create_order(
            items=[
                {
                    "product_id": "crest-mug",
                    "size": "XXL",
                    "quantity": 1,
                }
            ]
        )
        self.assertEqual(bad_size.status_code, status.HTTP_400_BAD_REQUEST)

        for quantity in (0, 11):
            response = self.create_order(
                items=[
                    {
                        "product_id": "home-shirt-25-26",
                        "size": "M",
                        "quantity": quantity,
                    }
                ]
            )
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_empty_items_and_excess_quantity_rejected(self):
        empty_payload = self.payload()
        empty_payload["items"] = []
        empty = self.client.post(
            reverse("order-list-create"),
            empty_payload,
            format="json",
        )
        self.assertEqual(empty.status_code, status.HTTP_400_BAD_REQUEST)

        too_many_lines = [
            {
                "product_id": "home-shirt-25-26",
                "size": "M",
                "quantity": 10,
            }
            for _ in range(6)
        ]
        response = self.client.post(
            reverse("order-list-create"),
            self.payload(items=too_many_lines),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_duplicate_lines_are_merged_and_capped(self):
        items = [
            {"product_id": "home-shirt-25-26", "size": "M", "quantity": 6},
            {"product_id": "home-shirt-25-26", "size": "M", "quantity": 6},
        ]
        response = self.create_order(items=items)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # Payment attempts -----------------------------------------------------
    def test_payment_success_marks_order_paid_and_stores_minimal_card_data(self):
        order_number = self.create_order().data["order_number"]

        response = self.pay(order_number)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], Order.Status.PAID)
        self.assertIsNotNone(response.data["paid_at"])
        payment_data = response.data["payment"]
        self.assertEqual(payment_data["status"], Payment.Status.SUCCEEDED)
        self.assertEqual(payment_data["card_brand"], "Visa")
        self.assertEqual(payment_data["card_last4"], "4242")
        self.assertTrue(payment_data["transaction_id"].startswith("mock_"))

        order = Order.objects.get(order_number=order_number)
        self.assertEqual(order.status, Order.Status.PAID)
        self.assertIsNotNone(order.paid_at)
        payment = Payment.objects.get(order=order)
        self.assertEqual(payment.amount, Decimal("85.00"))
        self.assertFalse(hasattr(payment, "card_number"))
        self.assertFalse(hasattr(payment, "cvc"))

        serialized = json.dumps(response.data)
        self.assertNotIn("4242424242424242", serialized)
        self.assertNotIn("card_number", serialized)
        self.assertNotIn('"cvc"', serialized)

    def test_declined_card_keeps_order_pending_and_allows_retry(self):
        order_number = self.create_order().data["order_number"]

        declined = self.pay(order_number, card=DECLINED_CARD)

        self.assertEqual(declined.status_code, status.HTTP_402_PAYMENT_REQUIRED)
        self.assertEqual(declined.data["order"]["status"], Order.Status.PENDING)
        order = Order.objects.get(order_number=order_number)
        self.assertEqual(order.status, Order.Status.PENDING)
        first_payment = Payment.objects.get(order=order)
        self.assertEqual(first_payment.status, Payment.Status.DECLINED)
        self.assertEqual(first_payment.card_last4, "0002")
        self.assertEqual(first_payment.failure_code, "card_declined")

        retry = self.pay(order_number)
        self.assertEqual(retry.status_code, status.HTTP_200_OK)
        self.assertEqual(retry.data["status"], Order.Status.PAID)
        self.assertEqual(Payment.objects.filter(order=order).count(), 2)

    def test_invalid_card_details_are_rejected_without_recording_payment(self):
        order_number = self.create_order().data["order_number"]
        cases = [
            ({**CARD, "card_number": "4242 4242 4242 4241"}, "card_number"),
            ({**CARD, "exp_month": 1, "exp_year": 2020}, "exp_year"),
            ({**CARD, "cvc": "12"}, "cvc"),
            ({**CARD, "card_number": "not-a-card"}, "card_number"),
        ]
        for card, field in cases:
            with self.subTest(field=field, card=card):
                response = self.pay(order_number, card=card)
                self.assertEqual(
                    response.status_code, status.HTTP_400_BAD_REQUEST
                )
                self.assertIn(field, response.data)

        self.assertEqual(Payment.objects.count(), 0)
        self.assertEqual(
            Order.objects.get(order_number=order_number).status,
            Order.Status.PENDING,
        )

    def test_paying_a_paid_order_is_idempotent(self):
        order_number = self.create_order().data["order_number"]
        first = self.pay(order_number)
        second = self.pay(order_number)

        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.assertEqual(Payment.objects.count(), 1)
        self.assertEqual(
            first.data["payment"]["transaction_id"],
            second.data["payment"]["transaction_id"],
        )

    def test_cancel_order_and_pay_cancelled_order(self):
        order_number = self.create_order().data["order_number"]

        cancelled = self.client.post(
            reverse("order-cancel", kwargs={"order_number": order_number})
        )
        self.assertEqual(cancelled.status_code, status.HTTP_200_OK)
        self.assertEqual(cancelled.data["status"], Order.Status.CANCELLED)

        pay = self.pay(order_number)
        self.assertEqual(pay.status_code, status.HTTP_409_CONFLICT)

        paid_order = self.create_order().data["order_number"]
        self.assertEqual(self.pay(paid_order).status_code, status.HTTP_200_OK)
        cancel_paid = self.client.post(
            reverse("order-cancel", kwargs={"order_number": paid_order})
        )
        self.assertEqual(cancel_paid.status_code, status.HTTP_409_CONFLICT)

    # Ownership & listing --------------------------------------------------
    def test_orders_are_isolated_between_users(self):
        order_number = self.create_order().data["order_number"]
        other_client = APIClient()
        self.authenticate(other_client, "other@example.com")

        detail = other_client.get(
            reverse("order-detail", kwargs={"order_number": order_number})
        )
        self.assertEqual(detail.status_code, status.HTTP_404_NOT_FOUND)

        pay = self.pay(order_number, client=other_client)
        self.assertEqual(pay.status_code, status.HTTP_404_NOT_FOUND)

        cancel = other_client.post(
            reverse("order-cancel", kwargs={"order_number": order_number})
        )
        self.assertEqual(cancel.status_code, status.HTTP_404_NOT_FOUND)

        listing = other_client.get(reverse("order-list-create"))
        self.assertEqual(listing.status_code, status.HTTP_200_OK)
        self.assertEqual(listing.data, [])

        own_listing = self.client.get(reverse("order-list-create"))
        self.assertEqual(len(own_listing.data), 1)
        self.assertEqual(own_listing.data[0]["order_number"], order_number)

    def test_order_list_returns_newest_first(self):
        first = self.create_order().data["order_number"]
        second = self.create_order().data["order_number"]

        response = self.client.get(reverse("order-list-create"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [order["order_number"] for order in response.data],
            [second, first],
        )

    def test_idempotency_key_prevents_duplicate_orders(self):
        response = self.client.post(
            reverse("order-list-create"),
            self.payload(),
            format="json",
            HTTP_IDEMPOTENCY_KEY="checkout-123",
        )
        replay = self.client.post(
            reverse("order-list-create"),
            self.payload(),
            format="json",
            HTTP_IDEMPOTENCY_KEY="checkout-123",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(replay.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["order_number"], replay.data["order_number"]
        )
        self.assertEqual(Order.objects.filter(user=self.user).count(), 1)

        other_key = self.client.post(
            reverse("order-list-create"),
            self.payload(),
            format="json",
            HTTP_IDEMPOTENCY_KEY="checkout-456",
        )
        self.assertEqual(other_key.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Order.objects.filter(user=self.user).count(), 2)

        too_long = self.client.post(
            reverse("order-list-create"),
            self.payload(),
            format="json",
            HTTP_IDEMPOTENCY_KEY="x" * 129,
        )
        self.assertEqual(too_long.status_code, status.HTTP_400_BAD_REQUEST)
