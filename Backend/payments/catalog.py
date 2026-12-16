"""Server-side product catalogue used to price orders securely.

Prices here are authoritative. The API never trusts prices sent by a client.
Keep this list in sync with Frontend/src/data/products.js.
"""

from decimal import Decimal

CLOTHING_SIZES = ("S", "M", "L", "XL", "XXL")
WOMENS_SIZES = ("XS", "S", "M", "L", "XL")
JUNIOR_SIZES = ("7-8Y", "9-10Y", "11-12Y", "13-14Y")
ONE_SIZE = ("One Size",)
BALL_SIZES = ("Size 5",)

CATALOG = {
    "home-shirt-25-26": {
        "name": "Manchester United 25/26 Home Shirt",
        "price": Decimal("85.00"),
        "sizes": CLOTHING_SIZES,
    },
    "home-shirt-womens": {
        "name": "Manchester United 25/26 Home Shirt – Women's",
        "price": Decimal("85.00"),
        "sizes": WOMENS_SIZES,
    },
    "home-shirt-junior": {
        "name": "Manchester United 25/26 Home Shirt – Juniors",
        "price": Decimal("60.00"),
        "sizes": JUNIOR_SIZES,
    },
    "training-shirt-25-26": {
        "name": "Manchester United 25/26 Training Shirt",
        "price": Decimal("50.00"),
        "sizes": CLOTHING_SIZES,
    },
    "tracksuit-jacket": {
        "name": "Manchester United Tracksuit Jacket",
        "price": Decimal("70.00"),
        "sizes": CLOTHING_SIZES,
    },
    "training-tracksuit": {
        "name": "Manchester United Training Tracksuit",
        "price": Decimal("95.00"),
        "sizes": CLOTHING_SIZES,
    },
    "training-polo": {
        "name": "Manchester United Training Polo",
        "price": Decimal("45.00"),
        "sizes": CLOTHING_SIZES,
    },
    "core-polo": {
        "name": "Manchester United Core Polo",
        "price": Decimal("50.00"),
        "sizes": CLOTHING_SIZES,
    },
    "lifestyle-track-jacket": {
        "name": "Manchester United Lifestyle Track Jacket",
        "price": Decimal("75.00"),
        "sizes": CLOTHING_SIZES,
    },
    "travel-tracksuit": {
        "name": "Manchester United Travel Tracksuit",
        "price": Decimal("110.00"),
        "sizes": CLOTHING_SIZES,
    },
    "retro-1992-home": {
        "name": "Manchester United 1992–94 Home Shirt",
        "price": Decimal("80.00"),
        "sizes": CLOTHING_SIZES,
    },
    "retro-1998-home": {
        "name": "Manchester United 1998–99 Home Shirt",
        "price": Decimal("90.00"),
        "sizes": CLOTHING_SIZES,
    },
    "retro-1990-away": {
        "name": "Manchester United 1990–92 Away Shirt",
        "price": Decimal("75.00"),
        "sizes": CLOTHING_SIZES,
    },
    "retro-training-top": {
        "name": "Manchester United Retro Training Top",
        "price": Decimal("65.00"),
        "sizes": CLOTHING_SIZES,
    },
    "crest-mug": {
        "name": "Manchester United Crest Mug",
        "price": Decimal("14.00"),
        "sizes": ONE_SIZE,
    },
    "club-scarf": {
        "name": "Manchester United Knitted Scarf",
        "price": Decimal("18.00"),
        "sizes": ONE_SIZE,
    },
    "ultimate-gift-box": {
        "name": "Manchester United Ultimate Gift Box",
        "price": Decimal("45.00"),
        "sizes": ONE_SIZE,
    },
    "christmas-football": {
        "name": "Manchester United Christmas Football",
        "price": Decimal("25.00"),
        "sizes": BALL_SIZES,
    },
    "christmas-jumper": {
        "name": "Manchester United Christmas Jumper",
        "price": Decimal("40.00"),
        "sizes": CLOTHING_SIZES,
    },
    "signed-1999-shirt": {
        "name": "1999 Treble Winners Squad Signed Shirt",
        "price": Decimal("1250.00"),
        "sizes": ONE_SIZE,
    },
    "matchworn-2008": {
        "name": "2008 Champions League Final Matchworn Shirt",
        "price": Decimal("2400.00"),
        "sizes": ONE_SIZE,
    },
}


def get_product(product_id):
    return CATALOG.get(product_id)
