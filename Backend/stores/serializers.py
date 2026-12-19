from urllib.parse import quote

from rest_framework import serializers

from .models import StoreLocation


class StoreLocationSerializer(serializers.ModelSerializer):
    full_address = serializers.CharField(read_only=True)
    directions_url = serializers.SerializerMethodField()
    distance_km = serializers.SerializerMethodField()

    class Meta:
        model = StoreLocation
        fields = (
            "id",
            "name",
            "slug",
            "address_line1",
            "address_line2",
            "city",
            "postcode",
            "country",
            "full_address",
            "phone",
            "email",
            "opening_hours",
            "services",
            "latitude",
            "longitude",
            "directions_url",
            "distance_km",
            "is_flagship",
            "pickup_enabled",
        )

    def get_directions_url(self, obj):
        if obj.latitude is not None and obj.longitude is not None:
            destination = f"{obj.latitude},{obj.longitude}"
        else:
            destination = quote(obj.full_address)
        return f"https://www.google.com/maps/dir/?api=1&destination={destination}"

    def get_distance_km(self, obj):
        distances = self.context.get("distances") or {}
        value = distances.get(obj.pk)
        return round(value, 2) if value is not None else None


class StoreBriefSerializer(serializers.ModelSerializer):
    """Compact store detail embedded in order responses."""

    class Meta:
        model = StoreLocation
        fields = (
            "id",
            "name",
            "slug",
            "address_line1",
            "address_line2",
            "city",
            "postcode",
            "phone",
        )
