import math

from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import StoreLocation
from .serializers import StoreLocationSerializer

TRUTHY = {"1", "true", "yes", "on"}


def haversine_km(lat1, lng1, lat2, lng2):
    """Great-circle distance between two points in kilometres."""
    radius = 6371.0088
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)
    a = (
        math.sin(d_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    )
    return radius * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def parse_coordinate(value, minimum, maximum):
    if value in (None, ""):
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(number) or number < minimum or number > maximum:
        return None
    return number


class StoreListView(APIView):
    """Public list of active stores with search, pickup filter and nearest sort."""

    permission_classes = [AllowAny]

    def get(self, request):
        stores = StoreLocation.objects.filter(is_active=True)

        query = (request.query_params.get("q") or "").strip()
        if query:
            stores = stores.filter(
                Q(name__icontains=query)
                | Q(city__icontains=query)
                | Q(postcode__icontains=query)
                | Q(address_line1__icontains=query)
                | Q(address_line2__icontains=query)
            )

        if (request.query_params.get("pickup") or "").lower() in TRUTHY:
            stores = stores.filter(pickup_enabled=True)

        if (request.query_params.get("flagship") or "").lower() in TRUTHY:
            stores = stores.filter(is_flagship=True)

        stores = list(stores)
        distances = {}

        lat = parse_coordinate(request.query_params.get("lat"), -90, 90)
        lng = parse_coordinate(request.query_params.get("lng"), -180, 180)
        if lat is not None and lng is not None:
            for store in stores:
                if store.latitude is None or store.longitude is None:
                    continue
                distances[store.pk] = haversine_km(
                    lat, lng, float(store.latitude), float(store.longitude)
                )
            stores.sort(
                key=lambda store: distances.get(store.pk, float("inf"))
            )

        serializer = StoreLocationSerializer(
            stores, many=True, context={"distances": distances}
        )
        return Response(serializer.data)


class StoreDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        store = get_object_or_404(
            StoreLocation.objects.filter(is_active=True), slug=slug
        )
        return Response(StoreLocationSerializer(store).data)
