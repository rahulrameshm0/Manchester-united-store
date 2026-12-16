import re
import secrets
from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from .catalog import get_product
from .gateway import luhn_valid
from .models import Order, OrderItem, Payment

PROMO_CODES = {"UNITED10": Decimal("0.10")}
FREE_SHIPPING_THRESHOLD = Decimal("50.00")
SHIPPING_COST = Decimal("4.99")
MONEY = Decimal("0.01")
MAX_LINE_QUANTITY = 10
MAX_TOTAL_QUANTITY = 50


def money(value):
    return value.quantize(MONEY, rounding=ROUND_HALF_UP)


def generate_order_number():
    for _ in range(10):
        candidate = f"UTD-{secrets.token_hex(4).upper()}"
        if not Order.objects.filter(order_number=candidate).exists():
            return candidate
    raise RuntimeError("Unable to generate a unique order number.")


class OrderItemInputSerializer(serializers.Serializer):
    product_id = serializers.CharField(max_length=64)
    size = serializers.CharField(max_length=20)
    quantity = serializers.IntegerField(
        min_value=1, max_value=MAX_LINE_QUANTITY
    )

    def validate(self, attrs):
        product = get_product(attrs["product_id"])
        if product is None:
            raise serializers.ValidationError(
                {"product_id": "This product is not available."}
            )
        if attrs["size"] not in product["sizes"]:
            raise serializers.ValidationError(
                {"size": "This size is not available for this product."}
            )
        attrs["product"] = product
        return attrs


class ShippingSerializer(serializers.Serializer):
    full_name = serializers.CharField(min_length=2, max_length=150)
    email = serializers.EmailField(max_length=254)
    address_line1 = serializers.CharField(min_length=4, max_length=200)
    address_line2 = serializers.CharField(
        max_length=200, required=False, allow_blank=True, default=""
    )
    city = serializers.CharField(min_length=2, max_length=100)
    postcode = serializers.CharField(min_length=3, max_length=20)
    country = serializers.CharField(
        max_length=60, required=False, default="United Kingdom"
    )

    def validate_email(self, value):
        return value.strip().lower()


class CreateOrderSerializer(serializers.Serializer):
    items = OrderItemInputSerializer(many=True, allow_empty=False)
    shipping = ShippingSerializer()
    promo_code = serializers.CharField(
        max_length=32, required=False, allow_blank=True, default=""
    )

    def validate_promo_code(self, value):
        code = value.strip().upper()
        if code and code not in PROMO_CODES:
            raise serializers.ValidationError("That promo code isn't valid.")
        return code

    def validate_items(self, items):
        if len(items) > 50:
            raise serializers.ValidationError("Your bag contains too many lines.")
        merged = {}
        order_keys = []
        total_quantity = 0
        for item in items:
            key = (item["product_id"], item["size"])
            if key not in merged:
                merged[key] = {**item, "quantity": 0}
                order_keys.append(key)
            merged[key]["quantity"] += item["quantity"]
            if merged[key]["quantity"] > MAX_LINE_QUANTITY:
                raise serializers.ValidationError(
                    f"You can order at most {MAX_LINE_QUANTITY} of each item."
                )
            total_quantity += item["quantity"]
            if total_quantity > MAX_TOTAL_QUANTITY:
                raise serializers.ValidationError(
                    f"You can order at most {MAX_TOTAL_QUANTITY} items at once."
                )
        return [merged[key] for key in order_keys]

    @transaction.atomic
    def create(self, validated_data):
        user = self.context["user"]
        idempotency_key = self.context.get("idempotency_key") or None

        if idempotency_key:
            existing = Order.objects.filter(
                user=user, idempotency_key=idempotency_key
            ).first()
            if existing:
                return existing

        items = validated_data["items"]
        shipping_data = validated_data["shipping"]
        promo_code = validated_data.get("promo_code", "")

        subtotal = money(
            sum(
                (
                    item["product"]["price"] * item["quantity"]
                    for item in items
                ),
                Decimal("0.00"),
            )
        )
        discount_rate = PROMO_CODES.get(promo_code)
        discount = (
            money(subtotal * discount_rate)
            if discount_rate
            else Decimal("0.00")
        )
        shipping_cost = (
            Decimal("0.00")
            if subtotal - discount >= FREE_SHIPPING_THRESHOLD
            else SHIPPING_COST
        )
        total = money(subtotal - discount + shipping_cost)

        order = Order.objects.create(
            user=user,
            order_number=generate_order_number(),
            email=shipping_data["email"],
            full_name=shipping_data["full_name"],
            address_line1=shipping_data["address_line1"],
            address_line2=shipping_data.get("address_line2", ""),
            city=shipping_data["city"],
            postcode=shipping_data["postcode"],
            country=shipping_data.get("country") or "United Kingdom",
            promo_code=promo_code,
            subtotal=subtotal,
            discount=discount,
            shipping=shipping_cost,
            total=total,
            idempotency_key=idempotency_key,
        )
        OrderItem.objects.bulk_create(
            [
                OrderItem(
                    order=order,
                    product_id=item["product_id"],
                    name=item["product"]["name"],
                    size=item["size"],
                    unit_price=item["product"]["price"],
                    quantity=item["quantity"],
                    line_total=money(
                        item["product"]["price"] * item["quantity"]
                    ),
                )
                for item in items
            ]
        )
        return order


class PaymentAttemptSerializer(serializers.Serializer):
    cardholder_name = serializers.CharField(min_length=2, max_length=150)
    card_number = serializers.CharField(max_length=23, write_only=True)
    exp_month = serializers.IntegerField(min_value=1, max_value=12)
    exp_year = serializers.IntegerField(min_value=2000, max_value=2100)
    cvc = serializers.RegexField(
        r"^\d{3,4}$", max_length=4, write_only=True
    )

    def validate_card_number(self, value):
        digits = re.sub(r"[\s-]", "", value)
        if not digits.isdigit() or not 13 <= len(digits) <= 19:
            raise serializers.ValidationError("Enter a valid card number.")
        if not luhn_valid(digits):
            raise serializers.ValidationError("Enter a valid card number.")
        return digits

    def validate(self, attrs):
        now = timezone.now()
        if (attrs["exp_year"], attrs["exp_month"]) < (now.year, now.month):
            raise serializers.ValidationError(
                {"exp_year": "This card has expired."}
            )
        return attrs


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = (
            "product_id",
            "name",
            "size",
            "unit_price",
            "quantity",
            "line_total",
        )


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = (
            "id",
            "provider",
            "status",
            "amount",
            "currency",
            "card_brand",
            "card_last4",
            "transaction_id",
            "failure_code",
            "created_at",
        )


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    payment = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = (
            "order_number",
            "status",
            "email",
            "full_name",
            "address_line1",
            "address_line2",
            "city",
            "postcode",
            "country",
            "promo_code",
            "subtotal",
            "discount",
            "shipping",
            "total",
            "currency",
            "created_at",
            "paid_at",
            "items",
            "payment",
        )

    def get_payment(self, obj):
        payments = list(obj.payments.all())
        if not payments:
            return None
        successful = next(
            (p for p in payments if p.status == Payment.Status.SUCCEEDED),
            payments[0],
        )
        return PaymentSerializer(successful).data
