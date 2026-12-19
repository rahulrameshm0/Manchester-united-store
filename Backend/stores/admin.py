from django.contrib import admin

from .models import StoreLocation


@admin.register(StoreLocation)
class StoreLocationAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "city",
        "postcode",
        "is_flagship",
        "pickup_enabled",
        "is_active",
    )
    list_filter = ("is_active", "pickup_enabled", "is_flagship", "city")
    search_fields = ("name", "city", "postcode", "address_line1")
    prepopulated_fields = {"slug": ("name",)}
    list_editable = ("is_active", "pickup_enabled", "is_flagship")
