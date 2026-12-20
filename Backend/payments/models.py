from decimal import Decimal

from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PAID = "paid", "Paid"
        CONFIRMED = "confirmed", "Confirmed"
        CANCELLED = "cancelled", "Cancelled"

    class Fulfilment(models.TextChoices):
        DELIVERY = "delivery", "Delivery"
        PICKUP = "pickup", "Click & Collect"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="orders",
    )
    order_number = models.CharField(max_length=32, unique=True, editable=False)
    status = models.CharField(
        max_length=16,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    email = models.EmailField(max_length=254)
    full_name = models.CharField(max_length=150)
    address_line1 = models.CharField(max_length=200, blank=True)
    address_line2 = models.CharField(max_length=200, blank=True)
    city = models.CharField(max_length=100, blank=True)
    postcode = models.CharField(max_length=20, blank=True)
    country = models.CharField(max_length=60, default="United Kingdom")
    fulfilment = models.CharField(
        max_length=16,
        choices=Fulfilment.choices,
        default=Fulfilment.DELIVERY,
    )
    pickup_store = models.ForeignKey(
        "stores.StoreLocation",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
    )
    promo_code = models.CharField(max_length=32, blank=True)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    discount = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("0.00")
    )
    shipping = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("0.00")
    )
    total = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default="GBP")
    idempotency_key = models.CharField(
        max_length=128, null=True, blank=True, editable=False
    )
    razorpay_order_id = models.CharField(max_length=64, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "idempotency_key"],
                condition=Q(idempotency_key__isnull=False),
                name="unique_order_user_idempotency_key",
            )
        ]

    def __str__(self):
        return f"{self.order_number} ({self.status})"

    def mark_paid(self):
        self.status = self.Status.PAID
        self.paid_at = timezone.now()
        self.save(update_fields=["status", "paid_at", "updated_at"])

    def mark_confirmed(self):
        """Confirm an order whose payment is collected on delivery."""
        self.status = self.Status.CONFIRMED
        self.save(update_fields=["status", "updated_at"])


class OrderItem(models.Model):
    order = models.ForeignKey(
        Order, on_delete=models.CASCADE, related_name="items"
    )
    product_id = models.CharField(max_length=64)
    name = models.CharField(max_length=200)
    size = models.CharField(max_length=20)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveSmallIntegerField()
    line_total = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return f"{self.quantity} x {self.name} ({self.size})"


class Payment(models.Model):
    """Payment attempt record — stores no card numbers or CVC codes."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        SUCCEEDED = "succeeded", "Succeeded"
        DECLINED = "declined", "Declined"

    order = models.ForeignKey(
        Order, on_delete=models.CASCADE, related_name="payments"
    )
    provider = models.CharField(max_length=32, default="mock")
    method = models.CharField(max_length=16, default="card")
    status = models.CharField(max_length=16, choices=Status.choices)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default="GBP")
    card_brand = models.CharField(max_length=32, blank=True)
    card_last4 = models.CharField(max_length=4, blank=True)
    transaction_id = models.CharField(
        max_length=64, unique=True, null=True, blank=True
    )
    failure_code = models.CharField(max_length=64, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.order.order_number} {self.status} {self.card_brand} {self.card_last4}"


class SavedPaymentMethod(models.Model):
    """A tokenised payment method saved for an account.

    Card numbers and CVCs are never stored — only brand, last four digits and
    expiry. The bundled gateway is a demo, so tokens are locally generated.
    """

    class MethodType(models.TextChoices):
        CARD = "card", "Card"
        PAYPAL = "paypal", "PayPal"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="payment_methods",
    )
    method_type = models.CharField(
        max_length=16, choices=MethodType.choices, default=MethodType.CARD
    )
    label = models.CharField(max_length=60, blank=True)
    cardholder_name = models.CharField(max_length=150, blank=True)
    card_brand = models.CharField(max_length=32, blank=True)
    card_last4 = models.CharField(max_length=4, blank=True)
    exp_month = models.PositiveSmallIntegerField(null=True, blank=True)
    exp_year = models.PositiveSmallIntegerField(null=True, blank=True)
    paypal_email = models.EmailField(blank=True)
    token = models.CharField(max_length=64, unique=True, editable=False)
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_default", "-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user"],
                condition=Q(is_default=True),
                name="unique_default_payment_method_per_user",
            )
        ]

    def __str__(self):
        if self.method_type == self.MethodType.PAYPAL:
            return f"PayPal ({self.paypal_email})"
        return f"{self.card_brand} ending {self.card_last4}"
