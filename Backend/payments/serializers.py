import re
import secrets
from decimal import Decimal, ROUND_HALF_UP

from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import serializers

from stores.models import StoreLocation
from stores.serializers import StoreBriefSerializer

from .catalog import get_product
from .currency import (
    BASE_CURRENCY,
    convert_from_gbp,
    supported_currency_codes,
)
from .gateway import detect_brand, luhn_valid
from .models import Order, OrderItem, Payment, SavedPaymentMethod

PROMO_CODES = {"UNITED10": Decimal("0.10")}
FREE_SHIPPING_THRESHOLD = Decimal("50.00")
SHIPPING_COST = Decimal("4.99")
MONEY = Decimal("0.01")
MAX_LINE_QUANTITY = 10
MAX_TOTAL_QUANTITY = 50
MAX_SAVED_PAYMENT_METHODS = 10

CARD_FIELDS = ("cardholder_name", "card_number", "exp_month", "exp_year", "cvc")
PAYMENT_METHOD_CHOICES = (
    ("card", "Card"),
    ("paypal", "PayPal"),
    ("razorpay", "Razorpay"),
    ("cod", "Cash on Delivery"),
)


def money(value):
    return value.quantize(MONEY, rounding=ROUND_HALF_UP)


def generate_order_number():
    for _ in range(10):
        candidate = f"UTD-{secrets.token_hex(4).upper()}"
        if not Order.objects.filter(order_number=candidate).exists():
            return candidate
    raise RuntimeError("Unable to generate a unique order number.")


def validate_card_fields(attrs):
    """Validate raw card fields and return (digits, exp_year, exp_month).

    Card numbers and CVCs stay in memory; callers never persist them.
    """
    digits = attrs["card_number"]
    if not digits.isdigit() or not 13 <= len(digits) <= 19:
        raise serializers.ValidationError(
            {"card_number": "Enter a valid card number."}
        )
    if not luhn_valid(digits):
        raise serializers.ValidationError(
            {"card_number": "Enter a valid card number."}
        )
    now = timezone.now()
    if (attrs["exp_year"], attrs["exp_month"]) < (now.year, now.month):
        raise serializers.ValidationError({"exp_year": "This card has expired."})
    return digits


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
    address_line1 = serializers.CharField(
        min_length=4, max_length=200, required=False, allow_blank=True, default=""
    )
    address_line2 = serializers.CharField(
        max_length=200, required=False, allow_blank=True, default=""
    )
    city = serializers.CharField(
        min_length=2, max_length=100, required=False, allow_blank=True, default=""
    )
    postcode = serializers.CharField(
        min_length=3, max_length=20, required=False, allow_blank=True, default=""
    )
    country = serializers.CharField(
        max_length=60, required=False, allow_blank=True, default="United Kingdom"
    )

    def validate_email(self, value):
        return value.strip().lower()

    def validate_full_name(self, value):
        return value.strip()

    def validate_address_line1(self, value):
        return value.strip()

    def validate_city(self, value):
        return value.strip()

    def validate_postcode(self, value):
        return value.strip()

    def validate_country(self, value):
        return value.strip()


class CreateOrderSerializer(serializers.Serializer):
    items = OrderItemInputSerializer(many=True, allow_empty=False)
    shipping = ShippingSerializer()
    promo_code = serializers.CharField(
        max_length=32, required=False, allow_blank=True, default=""
    )
    currency = serializers.ChoiceField(
        choices=supported_currency_codes(), default=BASE_CURRENCY
    )
    fulfilment = serializers.ChoiceField(
        choices=Order.Fulfilment.choices, default=Order.Fulfilment.DELIVERY
    )
    pickup_store_id = serializers.PrimaryKeyRelatedField(
        queryset=StoreLocation.objects.filter(
            is_active=True, pickup_enabled=True
        ),
        source="pickup_store",
        required=False,
        allow_null=True,
        write_only=True,
        error_messages={
            "does_not_exist": "Select a store that offers Click & Collect."
        },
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

    def validate(self, attrs):
        fulfilment = attrs.get("fulfilment", Order.Fulfilment.DELIVERY)
        pickup_store = attrs.get("pickup_store")
        if fulfilment == Order.Fulfilment.PICKUP:
            if pickup_store is None:
                raise serializers.ValidationError(
                    {
                        "pickup_store_id": (
                            "Select a store for Click & Collect."
                        )
                    }
                )
        else:
            if pickup_store is not None:
                attrs["pickup_store"] = None
            shipping = attrs.get("shipping") or {}
            missing = {}
            for field, label in (
                ("address_line1", "Enter your address."),
                ("city", "Enter your town or city."),
                ("postcode", "Enter your postcode."),
            ):
                if not (shipping.get(field) or "").strip():
                    missing[field] = label
            if missing:
                raise serializers.ValidationError({"shipping": missing})
        return attrs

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
        currency = validated_data.get("currency", BASE_CURRENCY)
        fulfilment = validated_data.get(
            "fulfilment", Order.Fulfilment.DELIVERY
        )
        pickup_store = validated_data.get("pickup_store")

        subtotal_gbp = money(
            sum(
                (
                    item["product"]["price"] * item["quantity"]
                    for item in items
                ),
                Decimal("0.00"),
            )
        )
        discount_rate = PROMO_CODES.get(promo_code)
        discount_gbp = (
            money(subtotal_gbp * discount_rate)
            if discount_rate
            else Decimal("0.00")
        )
        if fulfilment == Order.Fulfilment.PICKUP:
            shipping_gbp = Decimal("0.00")
        else:
            shipping_gbp = (
                Decimal("0.00")
                if subtotal_gbp - discount_gbp >= FREE_SHIPPING_THRESHOLD
                else SHIPPING_COST
            )

        subtotal = convert_from_gbp(subtotal_gbp, currency)
        discount = convert_from_gbp(discount_gbp, currency)
        shipping_cost = convert_from_gbp(shipping_gbp, currency)
        total = money(subtotal - discount + shipping_cost)

        order = Order.objects.create(
            user=user,
            order_number=generate_order_number(),
            email=shipping_data["email"],
            full_name=shipping_data["full_name"],
            address_line1=shipping_data.get("address_line1", ""),
            address_line2=shipping_data.get("address_line2", ""),
            city=shipping_data.get("city", ""),
            postcode=shipping_data.get("postcode", ""),
            country=shipping_data.get("country") or "United Kingdom",
            fulfilment=fulfilment,
            pickup_store=pickup_store,
            promo_code=promo_code,
            subtotal=subtotal,
            discount=discount,
            shipping=shipping_cost,
            total=total,
            currency=currency,
            idempotency_key=idempotency_key,
        )
        OrderItem.objects.bulk_create(
            [
                OrderItem(
                    order=order,
                    product_id=item["product_id"],
                    name=item["product"]["name"],
                    size=item["size"],
                    unit_price=convert_from_gbp(
                        item["product"]["price"], currency
                    ),
                    quantity=item["quantity"],
                    line_total=convert_from_gbp(
                        item["product"]["price"] * item["quantity"], currency
                    ),
                )
                for item in items
            ]
        )
        return order


class PaymentAttemptSerializer(serializers.Serializer):
    """Accept card details, a saved method, PayPal, Razorpay or COD."""

    saved_method_id = serializers.IntegerField(required=False, min_value=1)
    method = serializers.ChoiceField(
        choices=PAYMENT_METHOD_CHOICES,
        required=False,
        default=SavedPaymentMethod.MethodType.CARD,
    )
    cardholder_name = serializers.CharField(max_length=150, required=False)
    card_number = serializers.CharField(max_length=23, write_only=True, required=False)
    exp_month = serializers.IntegerField(min_value=1, max_value=12, required=False)
    exp_year = serializers.IntegerField(min_value=2000, max_value=2100, required=False)
    cvc = serializers.RegexField(r"^\d{3,4}$", max_length=4, write_only=True, required=False)
    razorpay_order_id = serializers.CharField(
        max_length=64, required=False, allow_blank=True
    )
    razorpay_payment_id = serializers.CharField(
        max_length=64, required=False, allow_blank=True
    )
    razorpay_signature = serializers.CharField(
        max_length=128, required=False, allow_blank=True
    )

    def validate_cardholder_name(self, value):
        return value.strip()

    def validate_card_number(self, value):
        digits = re.sub(r"[\s-]", "", value)
        if not digits.isdigit() or not 13 <= len(digits) <= 19:
            raise serializers.ValidationError("Enter a valid card number.")
        if not luhn_valid(digits):
            raise serializers.ValidationError("Enter a valid card number.")
        return digits

    def validate(self, attrs):
        saved_method_id = attrs.get("saved_method_id")
        submitted_method = attrs.get("method", SavedPaymentMethod.MethodType.CARD)
        has_card_data = any(
            attrs.get(field) not in (None, "") for field in CARD_FIELDS
        )

        if saved_method_id is not None:
            if has_card_data:
                raise serializers.ValidationError(
                    "Provide either a saved payment method or card details, not both."
                )
            user = self.context.get("user")
            saved = (
                SavedPaymentMethod.objects.filter(pk=saved_method_id, user=user).first()
                if user is not None
                else None
            )
            if saved is None:
                raise serializers.ValidationError(
                    {"saved_method_id": "This payment method is no longer available."}
                )
            attrs["saved_method"] = saved
            attrs["payment_method"] = saved.method_type
            return attrs

        if submitted_method == SavedPaymentMethod.MethodType.PAYPAL:
            if has_card_data:
                raise serializers.ValidationError(
                    "Card details cannot be combined with PayPal."
                )
            attrs["payment_method"] = SavedPaymentMethod.MethodType.PAYPAL
            return attrs

        if submitted_method == "razorpay":
            if has_card_data:
                raise serializers.ValidationError(
                    "Card details cannot be combined with Razorpay."
                )
            attrs["payment_method"] = "razorpay"
            return attrs

        if submitted_method == "cod":
            if has_card_data:
                raise serializers.ValidationError(
                    "Card details cannot be combined with Cash on Delivery."
                )
            attrs["payment_method"] = "cod"
            return attrs

        missing = {
            field: ["This field is required."]
            for field in CARD_FIELDS
            if attrs.get(field) in (None, "")
        }
        if missing:
            raise serializers.ValidationError(missing)
        validate_card_fields(attrs)
        attrs["payment_method"] = SavedPaymentMethod.MethodType.CARD
        return attrs


class SavedPaymentMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedPaymentMethod
        fields = (
            "id",
            "method_type",
            "label",
            "cardholder_name",
            "card_brand",
            "card_last4",
            "exp_month",
            "exp_year",
            "paypal_email",
            "is_default",
            "created_at",
        )
        read_only_fields = fields


class SavedPaymentMethodCreateSerializer(serializers.Serializer):
    method_type = serializers.ChoiceField(
        choices=SavedPaymentMethod.MethodType.choices,
        default=SavedPaymentMethod.MethodType.CARD,
    )
    label = serializers.CharField(
        max_length=60, required=False, allow_blank=True, default=""
    )
    make_default = serializers.BooleanField(required=False, default=False)
    cardholder_name = serializers.CharField(
        min_length=2, max_length=150, required=False
    )
    card_number = serializers.CharField(
        max_length=23, write_only=True, required=False
    )
    exp_month = serializers.IntegerField(
        min_value=1, max_value=12, required=False
    )
    exp_year = serializers.IntegerField(
        min_value=2000, max_value=2100, required=False
    )
    cvc = serializers.RegexField(
        r"^\d{3,4}$", max_length=4, write_only=True, required=False
    )
    paypal_email = serializers.EmailField(
        max_length=254, required=False, allow_blank=True
    )

    def validate_cardholder_name(self, value):
        return value.strip()

    def validate_label(self, value):
        return value.strip()

    def validate_card_number(self, value):
        digits = re.sub(r"[\s-]", "", value)
        if not digits.isdigit() or not 13 <= len(digits) <= 19:
            raise serializers.ValidationError("Enter a valid card number.")
        if not luhn_valid(digits):
            raise serializers.ValidationError("Enter a valid card number.")
        return digits

    def validate_paypal_email(self, value):
        return value.strip().lower()

    def validate(self, attrs):
        user = self.context["user"]
        method_type = attrs.get("method_type", SavedPaymentMethod.MethodType.CARD)

        if user.payment_methods.count() >= MAX_SAVED_PAYMENT_METHODS:
            raise serializers.ValidationError(
                f"You can save up to {MAX_SAVED_PAYMENT_METHODS} payment methods."
            )

        if method_type == SavedPaymentMethod.MethodType.PAYPAL:
            if not attrs.get("paypal_email"):
                raise serializers.ValidationError(
                    {"paypal_email": "Enter the email address for your PayPal account."}
                )
            duplicate = user.payment_methods.filter(
                method_type=SavedPaymentMethod.MethodType.PAYPAL,
                paypal_email=attrs["paypal_email"],
            ).exists()
            if duplicate:
                raise serializers.ValidationError(
                    {"paypal_email": "This PayPal account is already saved."}
                )
            return attrs

        card_fields = ("cardholder_name", "card_number", "exp_month", "exp_year", "cvc")
        missing = {
            field: ["This field is required."]
            for field in card_fields
            if attrs.get(field) in (None, "")
        }
        if missing:
            raise serializers.ValidationError(missing)
        validate_card_fields(attrs)

        brand = detect_brand(attrs["card_number"])
        last4 = attrs["card_number"][-4:]
        duplicate = user.payment_methods.filter(
            method_type=SavedPaymentMethod.MethodType.CARD,
            card_brand=brand,
            card_last4=last4,
            exp_month=attrs["exp_month"],
            exp_year=attrs["exp_year"],
        ).exists()
        if duplicate:
            raise serializers.ValidationError(
                {"card_number": "This card is already saved."}
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        user = self.context["user"]
        method_type = validated_data["method_type"]
        make_default = validated_data.get("make_default", False)
        has_existing = user.payment_methods.exists()
        is_default = make_default or not has_existing

        if is_default:
            user.payment_methods.filter(is_default=True).update(is_default=False)

        token_prefix = (
            "pm_mock_paypal_"
            if method_type == SavedPaymentMethod.MethodType.PAYPAL
            else "pm_mock_card_"
        )
        token = f"{token_prefix}{secrets.token_hex(12)}"

        if method_type == SavedPaymentMethod.MethodType.PAYPAL:
            method = SavedPaymentMethod(
                user=user,
                method_type=method_type,
                label=validated_data.get("label", ""),
                paypal_email=validated_data["paypal_email"],
                token=token,
                is_default=is_default,
            )
        else:
            digits = validated_data["card_number"]
            method = SavedPaymentMethod(
                user=user,
                method_type=method_type,
                label=validated_data.get("label", ""),
                cardholder_name=validated_data["cardholder_name"],
                card_brand=detect_brand(digits),
                card_last4=digits[-4:],
                exp_month=validated_data["exp_month"],
                exp_year=validated_data["exp_year"],
                token=token,
                is_default=is_default,
            )
        try:
            method.save()
        except IntegrityError:
            # A concurrent request made another method default first.
            if is_default:
                user.payment_methods.filter(is_default=True).exclude(
                    pk=method.pk
                ).update(is_default=False)
                method.is_default = True
                method.save(update_fields=["is_default"])
            else:
                raise
        return method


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
            "method",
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
    pickup_store = StoreBriefSerializer(read_only=True)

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
            "fulfilment",
            "pickup_store",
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
