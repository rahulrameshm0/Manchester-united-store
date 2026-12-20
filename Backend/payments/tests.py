import json
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from stores.models import StoreLocation

from .models import Order, Payment, SavedPaymentMethod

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

    def test_cash_on_delivery_confirms_order_without_payment(self):
        order_number = self.create_order().data["order_number"]

        response = self.client.post(
            reverse("order-pay", kwargs={"order_number": order_number}),
            {"method": "cod"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], Order.Status.CONFIRMED)
        self.assertIsNone(response.data["paid_at"])
        self.assertEqual(response.data["payment"]["method"], "cod")
        self.assertEqual(response.data["payment"]["status"], Payment.Status.PENDING)
        self.assertIsNone(response.data["payment"]["transaction_id"])

        order = Order.objects.get(order_number=order_number)
        self.assertEqual(order.status, Order.Status.CONFIRMED)
        self.assertIsNone(order.paid_at)
        payment = Payment.objects.get(order=order)
        self.assertEqual(payment.method, "cod")
        self.assertEqual(payment.status, Payment.Status.PENDING)
        self.assertEqual(payment.amount, Decimal("85.00"))

        replay = self.client.post(
            reverse("order-pay", kwargs={"order_number": order_number}),
            {"method": "cod"},
            format="json",
        )
        self.assertEqual(replay.status_code, status.HTTP_200_OK)
        self.assertEqual(Payment.objects.filter(order=order).count(), 1)

        card_after_cod = self.pay(order_number)
        self.assertEqual(card_after_cod.status_code, status.HTTP_409_CONFLICT)

        cancelled = self.client.post(
            reverse("order-cancel", kwargs={"order_number": order_number})
        )
        self.assertEqual(cancelled.status_code, status.HTTP_409_CONFLICT)

    def test_cod_cannot_combine_with_card_details_or_be_disabled(self):
        order_number = self.create_order().data["order_number"]
        mixed = self.client.post(
            reverse("order-pay", kwargs={"order_number": order_number}),
            {"method": "cod", **CARD},
            format="json",
        )
        self.assertEqual(mixed.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Payment.objects.count(), 0)

        with override_settings(PAYMENT_ENABLED_METHODS=["card", "paypal"]):
            response = self.client.post(
                reverse("order-pay", kwargs={"order_number": order_number}),
                {"method": "cod"},
                format="json",
            )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Payment.objects.count(), 0)

    def test_order_currency_conversion_and_validation(self):
        from .currency import convert_from_gbp

        response = self.client.post(
            reverse("order-list-create"),
            self.payload(currency="INR"),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.data
        self.assertEqual(data["currency"], "INR")
        self.assertEqual(
            Decimal(data["subtotal"]),
            convert_from_gbp(Decimal("85.00"), "INR"),
        )
        self.assertEqual(
            Decimal(data["total"]),
            convert_from_gbp(Decimal("85.00"), "INR"),
        )
        self.assertEqual(
            Decimal(data["items"][0]["unit_price"]),
            convert_from_gbp(Decimal("85.00"), "INR"),
        )

        mug = self.client.post(
            reverse("order-list-create"),
            self.payload(
                items=[
                    {
                        "product_id": "crest-mug",
                        "size": "One Size",
                        "quantity": 1,
                    }
                ],
                currency="INR",
            ),
            format="json",
        )
        self.assertEqual(mug.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            Decimal(mug.data["shipping"]),
            convert_from_gbp(Decimal("4.99"), "INR"),
        )
        self.assertEqual(
            Decimal(mug.data["total"]),
            convert_from_gbp(Decimal("14.00"), "INR")
            + convert_from_gbp(Decimal("4.99"), "INR"),
        )

        unsupported = self.client.post(
            reverse("order-list-create"),
            self.payload(currency="XYZ"),
            format="json",
        )
        self.assertEqual(unsupported.status_code, status.HTTP_400_BAD_REQUEST)

    def test_currency_catalog_endpoint(self):
        response = APIClient().get(reverse("payment-currencies"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["base"], "GBP")
        codes = [item["code"] for item in response.data["currencies"]]
        self.assertIn("INR", codes)
        self.assertIn("USD", codes)
        self.assertIn("GBP", codes)
        inr = next(
            item for item in response.data["currencies"] if item["code"] == "INR"
        )
        self.assertGreater(inr["rate"], 1)

    def test_razorpay_demo_checkout_flow(self):
        order_number = self.create_order().data["order_number"]

        init = self.client.post(
            reverse(
                "order-razorpay", kwargs={"order_number": order_number}
            )
        )
        self.assertEqual(init.status_code, status.HTTP_200_OK)
        self.assertTrue(init.data["demo_mode"])
        self.assertEqual(init.data["currency"], "GBP")
        self.assertEqual(
            init.data["amount"], int(Decimal("85.00") * 100)
        )
        self.assertTrue(
            init.data["razorpay_order_id"].startswith("rzp_demo_")
        )

        paid = self.client.post(
            reverse("order-pay", kwargs={"order_number": order_number}),
            {"method": "razorpay"},
            format="json",
        )
        self.assertEqual(paid.status_code, status.HTTP_200_OK)
        self.assertEqual(paid.data["status"], Order.Status.PAID)
        self.assertEqual(paid.data["payment"]["method"], "razorpay")
        self.assertEqual(paid.data["payment"]["provider"], "razorpay")
        self.assertEqual(paid.data["payment"]["card_brand"], "Razorpay")
        self.assertTrue(
            paid.data["payment"]["transaction_id"].startswith("rzp_demo_")
        )

    def test_razorpay_live_payment_requires_valid_signature(self):
        order_number = self.create_order().data["order_number"]
        with self.settings(
            RAZORPAY_KEY_ID="rzp_test_key",
            RAZORPAY_KEY_SECRET="test_secret",
        ):
            missing = self.client.post(
                reverse("order-pay", kwargs={"order_number": order_number}),
                {"method": "razorpay"},
                format="json",
            )
            self.assertEqual(missing.status_code, status.HTTP_400_BAD_REQUEST)

            bad = self.client.post(
                reverse("order-pay", kwargs={"order_number": order_number}),
                {
                    "method": "razorpay",
                    "razorpay_order_id": "order_123",
                    "razorpay_payment_id": "pay_123",
                    "razorpay_signature": "bad_signature",
                },
                format="json",
            )
            self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)

        self.assertEqual(Payment.objects.count(), 0)
        self.assertEqual(
            Order.objects.get(order_number=order_number).status,
            Order.Status.PENDING,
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


class SavedPaymentMethodAPITests(APITestCase):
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
        self.login(self.client, "fan@example.com")

    def login(self, client, email):
        response = client.post(
            reverse("account-login"),
            {"email": email, "password": PASSWORD},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}"
        )
        return client

    def add_card(self, client=None, **overrides):
        client = client or self.client
        payload = {
            "method_type": "card",
            "cardholder_name": "Ryan Giggs",
            "card_number": "4242 4242 4242 4242",
            "exp_month": 12,
            "exp_year": 2035,
            "cvc": "123",
        }
        payload.update(overrides)
        return client.post(
            reverse("saved-payment-method-list"), payload, format="json"
        )

    def add_paypal(self, client=None, **overrides):
        client = client or self.client
        payload = {"method_type": "paypal", "paypal_email": "fan@example.com"}
        payload.update(overrides)
        return client.post(
            reverse("saved-payment-method-list"), payload, format="json"
        )

    def create_order(self, client=None):
        client = client or self.client
        response = client.post(
            reverse("order-list-create"),
            {
                "items": [
                    {
                        "product_id": "home-shirt-25-26",
                        "size": "M",
                        "quantity": 1,
                    }
                ],
                "shipping": SHIPPING,
                "promo_code": "",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        return response.data["order_number"]

    def test_saved_methods_require_authentication(self):
        anonymous = APIClient()
        self.assertEqual(
            anonymous.get(reverse("saved-payment-method-list")).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertEqual(
            anonymous.post(
                reverse("saved-payment-method-list"), {}, format="json"
            ).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_add_saved_card_stores_only_masked_details(self):
        response = self.add_card(label="Matchday card")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.data
        self.assertEqual(data["method_type"], "card")
        self.assertEqual(data["label"], "Matchday card")
        self.assertEqual(data["card_brand"], "Visa")
        self.assertEqual(data["card_last4"], "4242")
        self.assertEqual(data["exp_month"], 12)
        self.assertEqual(data["exp_year"], 2035)
        self.assertTrue(data["is_default"])

        serialized = json.dumps(response.data)
        self.assertNotIn("4242424242424242", serialized)
        self.assertNotIn("card_number", serialized)
        self.assertNotIn('"cvc"', serialized)
        self.assertNotIn("token", serialized)

        method = SavedPaymentMethod.objects.get(pk=data["id"])
        self.assertEqual(method.user, self.user)
        self.assertTrue(method.token.startswith("pm_mock_card_"))
        self.assertFalse(hasattr(method, "card_number"))
        self.assertFalse(hasattr(method, "cvc"))

    def test_default_switching_and_delete_promotes_replacement(self):
        card = self.add_card().data
        paypal = self.add_paypal().data
        self.assertTrue(card["is_default"])
        self.assertFalse(paypal["is_default"])

        switched = self.client.post(
            reverse(
                "saved-payment-method-default", kwargs={"pk": paypal["id"]}
            )
        )
        self.assertEqual(switched.status_code, status.HTTP_200_OK)
        self.assertTrue(switched.data["is_default"])
        self.assertFalse(
            SavedPaymentMethod.objects.get(pk=card["id"]).is_default
        )

        deleted = self.client.delete(
            reverse(
                "saved-payment-method-detail", kwargs={"pk": paypal["id"]}
            )
        )
        self.assertEqual(deleted.status_code, status.HTTP_204_NO_CONTENT)
        self.assertTrue(
            SavedPaymentMethod.objects.get(pk=card["id"]).is_default
        )

        listing = self.client.get(reverse("saved-payment-method-list"))
        self.assertEqual(listing.status_code, status.HTTP_200_OK)
        self.assertEqual([item["id"] for item in listing.data], [card["id"]])

    def test_add_saved_method_validation(self):
        invalid_cards = [
            ({**CARD, "card_number": "4242 4242 4242 4241"}, "card_number"),
            ({**CARD, "exp_month": 1, "exp_year": 2020}, "exp_year"),
            ({**CARD, "cvc": "12"}, "cvc"),
            ({**CARD, "cardholder_name": ""}, "cardholder_name"),
        ]
        for card, field in invalid_cards:
            with self.subTest(field=field):
                response = self.add_card(**card)
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(field, response.data)

        missing_paypal = self.add_paypal(paypal_email="")
        self.assertEqual(
            missing_paypal.status_code, status.HTTP_400_BAD_REQUEST
        )
        self.assertIn("paypal_email", missing_paypal.data)

        first_card = self.add_card()
        second_card = self.add_card()
        self.assertEqual(first_card.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second_card.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("card_number", second_card.data)

        first_paypal = self.add_paypal()
        second_paypal = self.add_paypal()
        self.assertEqual(first_paypal.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second_paypal.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("paypal_email", second_paypal.data)

    def test_saved_method_limit_is_enforced(self):
        for index in range(10):
            response = self.add_card(exp_year=2035 + index)
            self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        extra = self.add_paypal()
        self.assertEqual(extra.status_code, status.HTTP_400_BAD_REQUEST)

    def test_saved_methods_are_isolated_between_users(self):
        method = self.add_card().data
        other_client = APIClient()
        self.login(other_client, "other@example.com")

        listing = other_client.get(reverse("saved-payment-method-list"))
        self.assertEqual(listing.data, [])

        delete = other_client.delete(
            reverse("saved-payment-method-detail", kwargs={"pk": method["id"]})
        )
        self.assertEqual(delete.status_code, status.HTTP_404_NOT_FOUND)

        make_default = other_client.post(
            reverse(
                "saved-payment-method-default", kwargs={"pk": method["id"]}
            )
        )
        self.assertEqual(make_default.status_code, status.HTTP_404_NOT_FOUND)

        order_number = self.create_order(other_client)
        pay = other_client.post(
            reverse("order-pay", kwargs={"order_number": order_number}),
            {"saved_method_id": method["id"]},
            format="json",
        )
        self.assertEqual(pay.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("saved_method_id", pay.data)
        self.assertEqual(Payment.objects.count(), 0)

    def test_pay_order_with_saved_card_and_paypal(self):
        card = self.add_card().data
        paypal = self.add_paypal(label="Personal PayPal").data

        card_order = self.create_order()
        paid_by_card = self.client.post(
            reverse("order-pay", kwargs={"order_number": card_order}),
            {"saved_method_id": card["id"]},
            format="json",
        )
        self.assertEqual(paid_by_card.status_code, status.HTTP_200_OK)
        self.assertEqual(paid_by_card.data["status"], Order.Status.PAID)
        self.assertEqual(paid_by_card.data["payment"]["method"], "card")
        self.assertEqual(paid_by_card.data["payment"]["card_brand"], "Visa")
        self.assertEqual(paid_by_card.data["payment"]["card_last4"], "4242")

        paypal_order = self.create_order()
        paid_by_paypal = self.client.post(
            reverse("order-pay", kwargs={"order_number": paypal_order}),
            {"saved_method_id": paypal["id"]},
            format="json",
        )
        self.assertEqual(paid_by_paypal.status_code, status.HTTP_200_OK)
        self.assertEqual(
            paid_by_paypal.data["payment"]["method"], "paypal"
        )
        self.assertEqual(
            paid_by_paypal.data["payment"]["card_brand"], "PayPal"
        )
        self.assertEqual(paid_by_paypal.data["payment"]["card_last4"], "")
        self.assertTrue(
            paid_by_paypal.data["payment"]["transaction_id"].startswith(
                "mock_"
            )
        )

    def test_pay_with_paypal_without_saving(self):
        order_number = self.create_order()
        response = self.client.post(
            reverse("order-pay", kwargs={"order_number": order_number}),
            {"method": "paypal"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], Order.Status.PAID)
        self.assertEqual(response.data["payment"]["method"], "paypal")
        self.assertEqual(response.data["payment"]["card_brand"], "PayPal")

    def test_card_and_saved_method_cannot_be_mixed(self):
        card = self.add_card().data
        order_number = self.create_order()
        response = self.client.post(
            reverse("order-pay", kwargs={"order_number": order_number}),
            {"saved_method_id": card["id"], **CARD},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Payment.objects.count(), 0)

    def test_payment_methods_endpoint_reflects_configuration(self):
        default = APIClient().get(reverse("payment-methods"))
        self.assertEqual(
            [method["id"] for method in default.data["methods"]],
            ["card", "paypal", "razorpay", "cod"],
        )
        self.assertEqual(default.data["provider"], "mock")
        self.assertTrue(default.data["razorpay"]["demo_mode"])
        self.assertIn("INR", default.data["currencies"])

        with override_settings(PAYMENT_ENABLED_METHODS=["card"]):
            card_only = APIClient().get(reverse("payment-methods"))
            self.assertEqual(
                [method["id"] for method in card_only.data["methods"]],
                ["card"],
            )
            order_number = self.create_order()
            response = self.client.post(
                reverse("order-pay", kwargs={"order_number": order_number}),
                {"method": "paypal"},
                format="json",
            )
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertEqual(Payment.objects.count(), 0)


class OrderFulfilmentTests(APITestCase):
    def setUp(self):
        cache.clear()
        StoreLocation.objects.all().delete()
        self.user = User.objects.create_user(
            email="fan@example.com", password=PASSWORD
        )
        self.store = StoreLocation.objects.create(
            name="Old Trafford Megastore",
            slug="old-trafford-megastore",
            address_line1="Sir Matt Busby Way",
            city="Manchester",
            postcode="M16 0RA",
            phone="0161 868 8000",
            pickup_enabled=True,
        )
        self.no_pickup = StoreLocation.objects.create(
            name="Out of Town Outlet",
            slug="outlet",
            address_line1="1 Outlet Way",
            city="Leeds",
            postcode="LS1 1AA",
            pickup_enabled=False,
        )
        self.client = APIClient()
        response = self.client.post(
            reverse("account-login"),
            {"email": "fan@example.com", "password": PASSWORD},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}"
        )

    def payload(self, items=None, promo_code="", **overrides):
        data = {
            "items": items
            or [
                {
                    "product_id": "crest-mug",
                    "size": "One Size",
                    "quantity": 1,
                }
            ],
            "shipping": SHIPPING,
            "promo_code": promo_code,
        }
        data.update(overrides)
        return data

    def create(self, **kwargs):
        return self.client.post(
            reverse("order-list-create"), self.payload(**kwargs), format="json"
        )

    def test_pickup_requires_a_pickup_enabled_store(self):
        missing = self.create(fulfilment="pickup")
        self.assertEqual(missing.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("pickup_store_id", missing.data)

        disabled = self.create(
            fulfilment="pickup", pickup_store_id=self.no_pickup.id
        )
        self.assertEqual(disabled.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("pickup_store_id", disabled.data)

        unknown = self.create(fulfilment="pickup", pickup_store_id=999999)
        self.assertEqual(unknown.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("pickup_store_id", unknown.data)

    def test_pickup_order_is_free_and_records_store(self):
        pickup_shipping = {
            "full_name": "Ryan Giggs",
            "email": "fan@example.com",
        }
        response = self.create(
            fulfilment="pickup",
            pickup_store_id=self.store.id,
            shipping=pickup_shipping,
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.data
        self.assertEqual(data["fulfilment"], "pickup")
        self.assertEqual(Decimal(data["subtotal"]), Decimal("14.00"))
        self.assertEqual(Decimal(data["shipping"]), Decimal("0.00"))
        self.assertEqual(Decimal(data["total"]), Decimal("14.00"))
        self.assertEqual(data["pickup_store"]["id"], self.store.id)
        self.assertEqual(
            data["pickup_store"]["name"], "Old Trafford Megastore"
        )
        self.assertEqual(data["pickup_store"]["postcode"], "M16 0RA")

        order = Order.objects.get(order_number=data["order_number"])
        self.assertEqual(order.fulfilment, Order.Fulfilment.PICKUP)
        self.assertEqual(order.pickup_store, self.store)
        self.assertEqual(order.address_line1, "")

        paid = self.client.post(
            reverse("order-pay", kwargs={"order_number": data["order_number"]}),
            CARD,
            format="json",
        )
        self.assertEqual(paid.status_code, status.HTTP_200_OK)
        self.assertEqual(paid.data["status"], Order.Status.PAID)
        self.assertEqual(
            paid.data["pickup_store"]["name"], "Old Trafford Megastore"
        )

    def test_pickup_rejects_cash_on_delivery(self):
        response = self.create(
            fulfilment="pickup",
            pickup_store_id=self.store.id,
            shipping={
                "full_name": "Ryan Giggs",
                "email": "fan@example.com",
            },
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        cod = self.client.post(
            reverse("order-pay", kwargs={"order_number": response.data["order_number"]}),
            {"method": "cod"},
            format="json",
        )
        self.assertEqual(cod.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            Order.objects.get(order_number=response.data["order_number"]).status,
            Order.Status.PENDING,
        )
        self.assertEqual(Payment.objects.count(), 0)

    def test_pickup_with_promo_discounts_without_shipping(self):
        response = self.create(
            fulfilment="pickup",
            pickup_store_id=self.store.id,
            promo_code="UNITED10",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(response.data["discount"]), Decimal("1.40"))
        self.assertEqual(Decimal(response.data["shipping"]), Decimal("0.00"))
        self.assertEqual(Decimal(response.data["total"]), Decimal("12.60"))

    def test_delivery_requires_address_details(self):
        response = self.create(
            shipping={"full_name": "Ryan Giggs", "email": "fan@example.com"}
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("shipping", response.data)
        self.assertIn("address_line1", response.data["shipping"])
        self.assertIn("city", response.data["shipping"])
        self.assertIn("postcode", response.data["shipping"])

        order = self.create(fulfilment="delivery")
        self.assertEqual(order.status_code, status.HTTP_201_CREATED)
        self.assertEqual(order.data["fulfilment"], "delivery")
        self.assertIsNone(order.data["pickup_store"])
        self.assertEqual(Decimal(order.data["shipping"]), Decimal("4.99"))
