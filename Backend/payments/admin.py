from django.contrib import admin

from .models import Order, OrderItem, Payment, SavedPaymentMethod


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    can_delete = False
    readonly_fields = (
        "product_id",
        "name",
        "size",
        "unit_price",
        "quantity",
        "line_total",
    )

    def has_add_permission(self, request, obj=None):
        return False


class PaymentInline(admin.TabularInline):
    model = Payment
    extra = 0
    can_delete = False
    readonly_fields = (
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

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "order_number",
        "user",
        "status",
        "fulfilment",
        "pickup_store",
        "total",
        "currency",
        "created_at",
        "paid_at",
    )
    list_filter = ("status", "fulfilment", "currency", "created_at")
    search_fields = ("order_number", "email", "user__email", "full_name")
    readonly_fields = (
        "order_number",
        "user",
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
        "idempotency_key",
        "razorpay_order_id",
        "created_at",
        "updated_at",
        "paid_at",
    )
    inlines = [OrderItemInline, PaymentInline]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        "order",
        "status",
        "provider",
        "method",
        "card_brand",
        "card_last4",
        "amount",
        "created_at",
    )
    list_filter = ("status", "provider", "card_brand")
    search_fields = ("order__order_number", "transaction_id")
    readonly_fields = (
        "order",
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

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(SavedPaymentMethod)
class SavedPaymentMethodAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "method_type",
        "card_brand",
        "card_last4",
        "paypal_email",
        "is_default",
        "created_at",
    )
    list_filter = ("method_type", "is_default", "card_brand")
    search_fields = ("user__email", "card_brand", "card_last4", "paypal_email")
    readonly_fields = (
        "user",
        "method_type",
        "label",
        "cardholder_name",
        "card_brand",
        "card_last4",
        "exp_month",
        "exp_year",
        "paypal_email",
        "token",
        "is_default",
        "created_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False
