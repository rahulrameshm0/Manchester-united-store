from django.urls import path

from . import views

urlpatterns = [
    path("methods/", views.PaymentMethodsView.as_view(), name="payment-methods"),
    path(
        "currencies/",
        views.CurrencyListView.as_view(),
        name="payment-currencies",
    ),
    path(
        "saved-methods/",
        views.SavedPaymentMethodListCreateView.as_view(),
        name="saved-payment-method-list",
    ),
    path(
        "saved-methods/<int:pk>/",
        views.SavedPaymentMethodDetailView.as_view(),
        name="saved-payment-method-detail",
    ),
    path(
        "saved-methods/<int:pk>/default/",
        views.SavedPaymentMethodDefaultView.as_view(),
        name="saved-payment-method-default",
    ),
    path("orders/", views.OrderListCreateView.as_view(), name="order-list-create"),
    path(
        "orders/<str:order_number>/",
        views.OrderDetailView.as_view(),
        name="order-detail",
    ),
    path(
        "orders/<str:order_number>/razorpay/",
        views.RazorpayOrderView.as_view(),
        name="order-razorpay",
    ),
    path(
        "orders/<str:order_number>/pay/",
        views.OrderPayView.as_view(),
        name="order-pay",
    ),
    path(
        "orders/<str:order_number>/cancel/",
        views.OrderCancelView.as_view(),
        name="order-cancel",
    ),
]
