from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .gateway import available_methods, enabled_method_ids, get_gateway
from .models import Order, Payment, SavedPaymentMethod
from .serializers import (
    CreateOrderSerializer,
    OrderSerializer,
    PaymentAttemptSerializer,
    SavedPaymentMethodCreateSerializer,
    SavedPaymentMethodSerializer,
)


def user_orders(user):
    return (
        Order.objects.filter(user=user)
        .select_related("pickup_store")
        .prefetch_related("items", "payments")
    )


def fresh_order(order):
    return (
        Order.objects.select_related("pickup_store")
        .prefetch_related("items", "payments")
        .get(pk=order.pk)
    )


class PaymentMethodsView(APIView):
    """Public metadata describing the available payment method(s)."""

    permission_classes = [AllowAny]

    def get(self, request):
        gateway = get_gateway()
        demo_mode = gateway.provider == "mock"
        return Response(
            {
                "currency": "GBP",
                "provider": gateway.provider,
                "demo_mode": demo_mode,
                "note": (
                    "Demo payments only — no real payment is taken."
                    if demo_mode
                    else "Payments are processed by the configured gateway."
                ),
                "methods": available_methods(),
                "test_cards": {
                    "success": "4242424242424242",
                    "declined": "4000000000000002",
                },
            }
        )


class OrderListCreateView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "order_create"

    def get_throttles(self):
        if self.request.method == "POST":
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def get(self, request):
        orders = user_orders(request.user)[:100]
        return Response(OrderSerializer(orders, many=True).data)

    def post(self, request):
        idempotency_key = (request.headers.get("Idempotency-Key") or "").strip()
        if len(idempotency_key) > 128:
            return Response(
                {"detail": "Idempotency-Key must be 128 characters or fewer."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        key = idempotency_key or None
        existed = bool(key) and Order.objects.filter(
            user=request.user, idempotency_key=key
        ).exists()

        serializer = CreateOrderSerializer(
            data=request.data,
            context={"user": request.user, "idempotency_key": key},
        )
        serializer.is_valid(raise_exception=True)
        try:
            order = serializer.save()
        except IntegrityError:
            existing = (
                Order.objects.filter(
                    user=request.user, idempotency_key=key
                ).first()
                if key
                else None
            )
            if existing is None:
                raise
            return Response(
                OrderSerializer(fresh_order(existing)).data,
                status=status.HTTP_200_OK,
            )

        payload = OrderSerializer(fresh_order(order)).data
        return Response(
            payload,
            status=status.HTTP_200_OK if existed else status.HTTP_201_CREATED,
        )


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, order_number):
        order = get_object_or_404(
            user_orders(request.user).select_related("pickup_store"),
            order_number=order_number,
        )
        return Response(OrderSerializer(order).data)


class OrderPayView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "payment"

    def post(self, request, order_number):
        serializer = PaymentAttemptSerializer(
            data=request.data, context={"user": request.user}
        )
        serializer.is_valid(raise_exception=True)
        payment_data = serializer.validated_data
        method_type = payment_data["payment_method"]
        if method_type not in enabled_method_ids():
            return Response(
                {"detail": "This payment method is not available right now."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            order = get_object_or_404(
                Order.objects.select_for_update().filter(user=request.user),
                order_number=order_number,
            )

            if order.status == Order.Status.PAID:
                return Response(
                    OrderSerializer(fresh_order(order)).data,
                    status=status.HTTP_200_OK,
                )
            if order.status == Order.Status.CONFIRMED:
                if method_type == "cod":
                    return Response(
                        OrderSerializer(fresh_order(order)).data,
                        status=status.HTTP_200_OK,
                    )
                return Response(
                    {
                        "detail": (
                            "This order is already confirmed for Cash on Delivery."
                        )
                    },
                    status=status.HTTP_409_CONFLICT,
                )
            if order.status == Order.Status.CANCELLED:
                return Response(
                    {"detail": "This order has been cancelled."},
                    status=status.HTTP_409_CONFLICT,
                )

            if method_type == "cod":
                if order.fulfilment != Order.Fulfilment.DELIVERY:
                    return Response(
                        {
                            "detail": (
                                "Cash on Delivery is only available for delivery orders."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                Payment.objects.create(
                    order=order,
                    provider="cod",
                    method="cod",
                    status=Payment.Status.PENDING,
                    amount=order.total,
                    currency=order.currency,
                )
                order.mark_confirmed()
                return Response(
                    OrderSerializer(fresh_order(order)).data,
                    status=status.HTTP_200_OK,
                )

            gateway = get_gateway()
            saved_method = payment_data.get("saved_method")
            if saved_method is not None:
                result = gateway.charge_saved(
                    order.total,
                    order.currency,
                    saved_method.method_type,
                    saved_method.card_brand,
                    saved_method.card_last4,
                )
            elif method_type == SavedPaymentMethod.MethodType.PAYPAL:
                result = gateway.charge_saved(
                    order.total, order.currency, method_type
                )
            else:
                result = gateway.charge(
                    order.total, order.currency, payment_data["card_number"]
                )

            if result.status == "declined":
                Payment.objects.create(
                    order=order,
                    provider=gateway.provider,
                    method=method_type,
                    status=Payment.Status.DECLINED,
                    amount=order.total,
                    currency=order.currency,
                    card_brand=result.card_brand,
                    card_last4=result.card_last4,
                    failure_code=result.failure_code,
                )
                return Response(
                    {
                        "detail": "Your card was declined. Please try another card.",
                        "code": result.failure_code,
                        "order": OrderSerializer(fresh_order(order)).data,
                    },
                    status=status.HTTP_402_PAYMENT_REQUIRED,
                )

            Payment.objects.create(
                order=order,
                provider=gateway.provider,
                method=method_type,
                status=Payment.Status.SUCCEEDED,
                amount=order.total,
                currency=order.currency,
                card_brand=result.card_brand,
                card_last4=result.card_last4,
                transaction_id=result.transaction_id,
            )
            order.mark_paid()

        return Response(
            OrderSerializer(fresh_order(order)).data,
            status=status.HTTP_200_OK,
        )


class OrderCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, order_number):
        with transaction.atomic():
            order = get_object_or_404(
                Order.objects.select_for_update().filter(user=request.user),
                order_number=order_number,
            )
            if order.status in (
                Order.Status.PAID,
                Order.Status.CONFIRMED,
            ):
                return Response(
                    {"detail": "Paid or confirmed orders cannot be cancelled."},
                    status=status.HTTP_409_CONFLICT,
                )
            if order.status == Order.Status.PENDING:
                order.status = Order.Status.CANCELLED
                order.save(update_fields=["status", "updated_at"])
        return Response(OrderSerializer(fresh_order(order)).data)


class SavedPaymentMethodListCreateView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "payment_methods"

    def get_throttles(self):
        if self.request.method == "POST":
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def get(self, request):
        methods = request.user.payment_methods.all()
        return Response(SavedPaymentMethodSerializer(methods, many=True).data)

    def post(self, request):
        serializer = SavedPaymentMethodCreateSerializer(
            data=request.data, context={"user": request.user}
        )
        serializer.is_valid(raise_exception=True)
        method = serializer.save()
        return Response(
            SavedPaymentMethodSerializer(method).data,
            status=status.HTTP_201_CREATED,
        )


class SavedPaymentMethodDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        with transaction.atomic():
            method = get_object_or_404(
                SavedPaymentMethod.objects.select_for_update().filter(
                    user=request.user
                ),
                pk=pk,
            )
            was_default = method.is_default
            method.delete()
            if was_default:
                replacement = (
                    SavedPaymentMethod.objects.filter(user=request.user)
                    .order_by("-created_at")
                    .first()
                )
                if replacement is not None:
                    replacement.is_default = True
                    replacement.save(update_fields=["is_default"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class SavedPaymentMethodDefaultView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            method = get_object_or_404(
                SavedPaymentMethod.objects.select_for_update().filter(
                    user=request.user
                ),
                pk=pk,
            )
            if not method.is_default:
                request.user.payment_methods.filter(is_default=True).exclude(
                    pk=method.pk
                ).update(is_default=False)
                method.is_default = True
                method.save(update_fields=["is_default"])
        return Response(SavedPaymentMethodSerializer(method).data)
