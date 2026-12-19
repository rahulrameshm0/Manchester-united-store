from decimal import Decimal

from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from .models import StoreLocation


class StoreAPITests(TestCase):
    def setUp(self):
        StoreLocation.objects.all().delete()
        self.client = APIClient()
        self.old_trafford = StoreLocation.objects.create(
            name="Old Trafford Megastore",
            slug="old-trafford-megastore",
            address_line1="Sir Matt Busby Way",
            address_line2="Old Trafford",
            city="Manchester",
            postcode="M16 0RA",
            phone="0161 868 8000",
            opening_hours=[{"day": "Mon–Sat", "hours": "09:30 – 18:00"}],
            services=["Click & Collect", "Kit printing"],
            latitude=Decimal("53.463100"),
            longitude=Decimal("-2.291300"),
            is_flagship=True,
            pickup_enabled=True,
        )
        self.arndale = StoreLocation.objects.create(
            name="Manchester Arndale",
            slug="manchester-arndale",
            address_line1="Manchester Arndale Centre",
            city="Manchester",
            postcode="M4 3AQ",
            latitude=Decimal("53.483900"),
            longitude=Decimal("-2.241400"),
            pickup_enabled=True,
        )
        self.london = StoreLocation.objects.create(
            name="London Pop-Up",
            slug="london-pop-up",
            address_line1="1 Regent Street",
            city="London",
            postcode="SW1A 2AA",
            latitude=Decimal("51.507400"),
            longitude=Decimal("-0.127800"),
            pickup_enabled=False,
        )
        self.closed = StoreLocation.objects.create(
            name="Closed Store",
            slug="closed-store",
            address_line1="2 Old Street",
            city="Manchester",
            postcode="M1 1AA",
            is_active=False,
        )

    def test_list_is_public_and_hides_inactive_stores(self):
        response = self.client.get(reverse("store-list"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        slugs = [store["slug"] for store in response.data]
        self.assertEqual(
            slugs,
            ["old-trafford-megastore", "london-pop-up", "manchester-arndale"],
        )
        self.assertNotIn("closed-store", slugs)

        flagship = response.data[0]
        self.assertTrue(flagship["is_flagship"])
        self.assertEqual(
            flagship["full_address"],
            "Sir Matt Busby Way, Old Trafford, Manchester, M16 0RA, United Kingdom",
        )
        self.assertIn("google.com/maps/dir", flagship["directions_url"])
        self.assertEqual(flagship["opening_hours"][0]["day"], "Mon–Sat")
        self.assertIn("Click & Collect", flagship["services"])

    def test_pickup_filter_only_returns_collection_stores(self):
        response = self.client.get(reverse("store-list"), {"pickup": "1"})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [store["slug"] for store in response.data],
            ["old-trafford-megastore", "manchester-arndale"],
        )

        flagship = self.client.get(reverse("store-list"), {"flagship": "true"})
        self.assertEqual(
            [store["slug"] for store in flagship.data],
            ["old-trafford-megastore"],
        )

    def test_search_matches_name_city_and_postcode(self):
        for query, expected in (
            ("arndale", "manchester-arndale"),
            ("M4 3AQ", "manchester-arndale"),
            ("London", "london-pop-up"),
        ):
            with self.subTest(query=query):
                response = self.client.get(reverse("store-list"), {"q": query})
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(
                    [store["slug"] for store in response.data], [expected]
                )

    def test_nearby_stores_are_sorted_by_distance(self):
        response = self.client.get(
            reverse("store-list"), {"lat": "51.51", "lng": "-0.13"}
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data[0]["slug"], "london-pop-up")
        self.assertLess(response.data[0]["distance_km"], 5)
        self.assertGreater(response.data[-1]["distance_km"], 200)
        distances = [store["distance_km"] for store in response.data]
        self.assertEqual(distances, sorted(distances))

    def test_invalid_coordinates_are_ignored(self):
        response = self.client.get(
            reverse("store-list"), {"lat": "999", "lng": "abc"}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(all(store["distance_km"] is None for store in response.data))

    def test_store_detail_lookup_and_inactive_404(self):
        response = self.client.get(
            reverse("store-detail", kwargs={"slug": "old-trafford-megastore"})
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["name"], "Old Trafford Megastore")

        hidden = self.client.get(
            reverse("store-detail", kwargs={"slug": "closed-store"})
        )
        self.assertEqual(hidden.status_code, status.HTTP_404_NOT_FOUND)
