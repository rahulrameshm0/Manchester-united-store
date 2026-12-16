from django.urls import path

from . import views

urlpatterns = [
    path("register/", views.RegisterView.as_view(), name="account-register"),
    path("login/", views.LoginView.as_view(), name="account-login"),
    path("logout/", views.LogoutView.as_view(), name="account-logout"),
    path("me/", views.MeView.as_view(), name="account-me"),
    path(
        "change-password/",
        views.ChangePasswordView.as_view(),
        name="account-change-password",
    ),
    path(
        "token/refresh/",
        views.ThrottledTokenRefreshView.as_view(),
        name="token-refresh",
    ),
    path(
        "token/verify/",
        views.ThrottledTokenVerifyView.as_view(),
        name="token-verify",
    ),
]
