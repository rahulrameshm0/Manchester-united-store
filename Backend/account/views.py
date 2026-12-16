from django.conf import settings
from django.contrib.auth import get_user_model
from rest_framework import generics, status
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)

from .security import (
    clear_login_failures,
    get_client_ip,
    lockout_status,
    record_failed_login,
)
from .serializers import (
    ChangePasswordSerializer,
    EmailTokenObtainPairSerializer,
    LogoutSerializer,
    RegisterSerializer,
    UserSerializer,
)

User = get_user_model()

LOCKOUT_RESPONSE = {
    "detail": "Too many failed sign-in attempts. Please try again later."
}


class RegisterView(generics.CreateAPIView):
    """Create an account and immediately issue a JWT pair."""

    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    """Exchange email and password for an access/refresh token pair.

    Applies both a scoped IP throttle and a per-account lockout after repeated
    failed attempts to slow down credential stuffing and brute force attacks.
    """

    permission_classes = [AllowAny]
    serializer_class = EmailTokenObtainPairSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request, *args, **kwargs):
        email = str(request.data.get("email", "")).strip().lower()
        ip = get_client_ip(request)

        locked, retry_after = lockout_status(ip, email)
        if locked:
            response = Response(
                LOCKOUT_RESPONSE, status=status.HTTP_429_TOO_MANY_REQUESTS
            )
            response["Retry-After"] = str(max(1, retry_after))
            return response

        try:
            response = super().post(request, *args, **kwargs)
        except (AuthenticationFailed, InvalidToken, TokenError):
            attempts = record_failed_login(ip, email)
            if attempts >= settings.LOGIN_MAX_ATTEMPTS:
                response = Response(
                    LOCKOUT_RESPONSE, status=status.HTTP_429_TOO_MANY_REQUESTS
                )
                response["Retry-After"] = str(settings.LOGIN_LOCKOUT_SECONDS)
                return response
            raise

        if response.status_code == status.HTTP_200_OK:
            clear_login_failures(ip, email)
        elif response.status_code in (
            status.HTTP_400_BAD_REQUEST,
            status.HTTP_401_UNAUTHORIZED,
        ):
            attempts = record_failed_login(ip, email)
            if attempts >= settings.LOGIN_MAX_ATTEMPTS:
                response = Response(
                    LOCKOUT_RESPONSE, status=status.HTTP_429_TOO_MANY_REQUESTS
                )
                response["Retry-After"] = str(settings.LOGIN_LOCKOUT_SECONDS)
        return response


class LogoutView(APIView):
    """Blacklist a refresh token owned by the authenticated user."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            token = RefreshToken(serializer.validated_data["refresh"])
            if str(token.payload.get("user_id")) != str(request.user.id):
                return Response(
                    {"detail": "Token is invalid or expired."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            token.blacklist()
        except TokenError:
            return Response(
                {"detail": "Token is invalid or expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(status=status.HTTP_205_RESET_CONTENT)


class MeView(generics.RetrieveUpdateAPIView):
    """Read or update the authenticated user's profile."""

    permission_classes = [IsAuthenticated]
    serializer_class = UserSerializer
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        return self.request.user


class ChangePasswordView(APIView):
    """Change the password and revoke every outstanding refresh token."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_change"

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        for token in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=token)

        return Response(
            {"detail": "Password updated. Please sign in again."},
            status=status.HTTP_200_OK,
        )


class ThrottledTokenRefreshView(TokenRefreshView):
    """Rotate refresh tokens with a dedicated rate limit."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "token_refresh"


class ThrottledTokenVerifyView(TokenVerifyView):
    """Verify access tokens with a dedicated rate limit."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "token_verify"
