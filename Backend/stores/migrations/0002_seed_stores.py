from decimal import Decimal

from django.db import migrations

STORES = [
    {
        "slug": "old-trafford-megastore",
        "name": "Old Trafford Megastore",
        "address_line1": "Sir Matt Busby Way",
        "address_line2": "Old Trafford",
        "city": "Manchester",
        "postcode": "M16 0RA",
        "phone": "0161 868 8000",
        "email": "megastore@unitedstore.example",
        "latitude": Decimal("53.463100"),
        "longitude": Decimal("-2.291300"),
        "opening_hours": [
            {"day": "Mon–Sat", "hours": "09:30 – 18:00"},
            {"day": "Sun", "hours": "10:30 – 16:30"},
            {"day": "Matchdays", "hours": "Open from 09:00 until kick-off"},
        ],
        "services": [
            "Click & Collect",
            "Official kit printing",
            "Matchday store",
            "Museum & tour desk",
        ],
        "is_flagship": True,
        "pickup_enabled": True,
        "is_active": True,
    },
    {
        "slug": "manchester-arndale",
        "name": "Manchester Arndale",
        "address_line1": "Manchester Arndale Centre",
        "address_line2": "New Cannon Street",
        "city": "Manchester",
        "postcode": "M4 3AQ",
        "phone": "0161 832 0000",
        "email": "arndale@unitedstore.example",
        "latitude": Decimal("53.483900"),
        "longitude": Decimal("-2.241400"),
        "opening_hours": [
            {"day": "Mon–Sat", "hours": "09:00 – 20:00"},
            {"day": "Sun", "hours": "11:00 – 17:00"},
        ],
        "services": ["Click & Collect", "Official kit printing", "Returns drop-off"],
        "is_flagship": False,
        "pickup_enabled": True,
        "is_active": True,
    },
    {
        "slug": "the-trafford-centre",
        "name": "The Trafford Centre",
        "address_line1": "The Trafford Centre",
        "address_line2": "Barton Dock Road",
        "city": "Stretford",
        "postcode": "M17 8AA",
        "phone": "0161 749 0000",
        "email": "trafford@unitedstore.example",
        "latitude": Decimal("53.465400"),
        "longitude": Decimal("-2.348500"),
        "opening_hours": [
            {"day": "Mon–Fri", "hours": "10:00 – 21:00"},
            {"day": "Sat", "hours": "10:00 – 20:00"},
            {"day": "Sun", "hours": "12:00 – 18:00"},
        ],
        "services": ["Click & Collect", "Official kit printing", "Gift wrapping"],
        "is_flagship": False,
        "pickup_enabled": True,
        "is_active": True,
    },
]


def seed_stores(apps, schema_editor):
    StoreLocation = apps.get_model("stores", "StoreLocation")
    for store in STORES:
        StoreLocation.objects.update_or_create(
            slug=store["slug"], defaults=store
        )


def remove_stores(apps, schema_editor):
    StoreLocation = apps.get_model("stores", "StoreLocation")
    StoreLocation.objects.filter(
        slug__in=[store["slug"] for store in STORES]
    ).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("stores", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_stores, remove_stores),
    ]
