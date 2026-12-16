from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .gateway import get_gateway
from .models import Order, Payment
from .serializers import (
    CreateOrderSerializer,
    OrderSerializer,
    PaymentAttemptSerializer,
)


def user_orders(user):
    return Order.objects.filter(user=user).prefetch_related("items", "payments")


def fresh_order(order):
    return user_orders(order.user).get(pk=order.pk)


class PaymentMethodsView(APIView):
    """Public metadata describing the available payment method(s)."""

    permission_classes = [AllowAny]

    def get(self, request):
        return Response(
            {
                "currency": "GBP",
                "demo_mode": True,
                "note": "Demo payments only — no real payment is taken.",
                "methods": [
                    {
                        "id": "card",
                        "label": "Credit or debit card",
                        "enabled": True,
                    }
                ],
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
            user_orders(request.user), order_number=order_number
        )
        return Response(OrderSerializer(order).data)


class OrderPayView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "payment"

    def post(self, request, order_number):
        serializer = PaymentAttemptSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        card = serializer.validated_data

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
            if order.status == Order.Status.CANCELLED:
                return Response(
                    {"detail": "This order has been cancelled."},
                    status=status.HTTP_409_CONFLICT,
                )

            gateway = get_gateway()
            result = gateway.charge(
                order.total, order.currency, card["card_number"]
            )

            if result.status == "declined":
                Payment.objects.create(
                    order=order,
                    provider=gateway.provider,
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
            if order.status == Order.Status.PAID:
                return Response(
                    {"detail": "Paid orders cannot be cancelled."},
                    status=status.HTTP_409_CONFLICT,
                )
            if order.status == Order.Status.PENDING:
                order.status = Order.Status.CANCELLED
                order.save(update_fields=["status", "updated_at"])
        return Response(OrderSerializer(fresh_order(order)).data)
