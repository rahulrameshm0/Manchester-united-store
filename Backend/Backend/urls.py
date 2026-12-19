from django.contrib import admin
from django.urls import include, path

from .views import health_check

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/account/", include("account.urls")),
    path("api/dashboard/", include("dashboard.urls")),
    path("api/stores/", include("stores.urls")),
    path("api/payments/", include("payments.urls")),
]
