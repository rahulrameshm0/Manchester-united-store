"""Server-side product catalogue used to price orders securely.

Prices here are authoritative. The API never trusts prices sent by a client.
Keep this list in sync with Frontend/src/data/products.js.
"""

from decimal import Decimal

CLOTHING_SIZES = ("S", "M", "L", "XL", "XXL")
WOMENS_SIZES = ("XS", "S", "M", "L", "XL")
JUNIOR_SIZES = ("7-8Y", "9-10Y", "11-12Y", "13-14Y")
INFANT_SIZES = ("0-3M", "3-6M", "6-9M", "9-12M")
ONE_SIZE = ("One Size",)
BALL_SIZES = ("Size 5",)

CATALOG = {
    # Jerseys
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
    "away-shirt-25-26": {
        "name": "Manchester United 25/26 Away Shirt",
        "price": Decimal("85.00"),
        "sizes": CLOTHING_SIZES,
    },
    "third-shirt-25-26": {
        "name": "Manchester United 25/26 Third Shirt",
        "price": Decimal("85.00"),
        "sizes": CLOTHING_SIZES,
    },
    "authentic-home-shirt-25-26": {
        "name": "Manchester United 25/26 Authentic Home Shirt",
        "price": Decimal("125.00"),
        "sizes": CLOTHING_SIZES,
    },
    "long-sleeve-home-shirt-25-26": {
        "name": "Manchester United 25/26 Home Shirt – Long Sleeve",
        "price": Decimal("90.00"),
        "sizes": CLOTHING_SIZES,
    },
    "womens-away-shirt-25-26": {
        "name": "Manchester United 25/26 Away Shirt – Women's",
        "price": Decimal("85.00"),
        "sizes": WOMENS_SIZES,
    },
    "junior-away-shirt-25-26": {
        "name": "Manchester United 25/26 Away Shirt – Juniors",
        "price": Decimal("60.00"),
        "sizes": JUNIOR_SIZES,
    },
    "goalkeeper-shirt-25-26": {
        "name": "Manchester United 25/26 Goalkeeper Shirt",
        "price": Decimal("80.00"),
        "sizes": CLOTHING_SIZES,
    },
    "authentic-away-shirt-25-26": {
        "name": "Manchester United 25/26 Authentic Away Shirt",
        "price": Decimal("125.00"),
        "sizes": CLOTHING_SIZES,
    },
    "long-sleeve-away-shirt-25-26": {
        "name": "Manchester United 25/26 Away Shirt – Long Sleeve",
        "price": Decimal("90.00"),
        "sizes": CLOTHING_SIZES,
    },
    "womens-third-shirt-25-26": {
        "name": "Manchester United 25/26 Third Shirt – Women's",
        "price": Decimal("85.00"),
        "sizes": WOMENS_SIZES,
    },
    "third-shirt-junior": {
        "name": "Manchester United 25/26 Third Shirt – Juniors",
        "price": Decimal("60.00"),
        "sizes": JUNIOR_SIZES,
    },
    "goalkeeper-shirt-junior": {
        "name": "Manchester United 25/26 Goalkeeper Shirt – Juniors",
        "price": Decimal("55.00"),
        "sizes": JUNIOR_SIZES,
    },
    "authentic-third-shirt-25-26": {
        "name": "Manchester United 25/26 Authentic Third Shirt",
        "price": Decimal("125.00"),
        "sizes": CLOTHING_SIZES,
    },
    "infant-home-kit-25-26": {
        "name": "Manchester United 25/26 Home Kit – Infants",
        "price": Decimal("45.00"),
        "sizes": INFANT_SIZES,
    },
    # Trainingwear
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
    "training-quarter-zip": {
        "name": "Manchester United Training Quarter-Zip Top",
        "price": Decimal("60.00"),
        "sizes": CLOTHING_SIZES,
    },
    "training-pants": {
        "name": "Manchester United Training Pants",
        "price": Decimal("55.00"),
        "sizes": CLOTHING_SIZES,
    },
    "training-shorts": {
        "name": "Manchester United Training Shorts",
        "price": Decimal("35.00"),
        "sizes": CLOTHING_SIZES,
    },
    "training-tee": {
        "name": "Manchester United Training Tee",
        "price": Decimal("32.00"),
        "sizes": CLOTHING_SIZES,
    },
    "anthem-jacket": {
        "name": "Manchester United Anthem Jacket",
        "price": Decimal("90.00"),
        "sizes": CLOTHING_SIZES,
    },
    # New Fashion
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
    "club-hoodie": {
        "name": "Manchester United Club Hoodie",
        "price": Decimal("65.00"),
        "sizes": CLOTHING_SIZES,
    },
    "everyday-tee": {
        "name": "Manchester United Everyday Tee",
        "price": Decimal("28.00"),
        "sizes": CLOTHING_SIZES,
    },
    "crest-zip-hoodie": {
        "name": "Manchester United Crest Zip Hoodie",
        "price": Decimal("70.00"),
        "sizes": CLOTHING_SIZES,
    },
    "heritage-polo": {
        "name": "Manchester United Heritage Polo",
        "price": Decimal("48.00"),
        "sizes": CLOTHING_SIZES,
    },
    # Retro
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
    "retro-1977-home": {
        "name": "Manchester United 1977 FA Cup Home Shirt",
        "price": Decimal("80.00"),
        "sizes": CLOTHING_SIZES,
    },
    "retro-1994-away": {
        "name": "Manchester United 1994–95 Away Shirt",
        "price": Decimal("75.00"),
        "sizes": CLOTHING_SIZES,
    },
    "retro-2008-home": {
        "name": "Manchester United 2007–08 Home Shirt",
        "price": Decimal("85.00"),
        "sizes": CLOTHING_SIZES,
    },
    "retro-1983-away": {
        "name": "Manchester United 1983–84 Away Shirt",
        "price": Decimal("75.00"),
        "sizes": CLOTHING_SIZES,
    },
    # Accessories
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
    "crest-cap": {
        "name": "Manchester United Crest Cap",
        "price": Decimal("22.00"),
        "sizes": ONE_SIZE,
    },
    "training-bottle": {
        "name": "Manchester United Training Bottle",
        "price": Decimal("16.00"),
        "sizes": ONE_SIZE,
    },
    "crest-keyring": {
        "name": "Manchester United Crest Keyring",
        "price": Decimal("10.00"),
        "sizes": ONE_SIZE,
    },
    "club-gym-bag": {
        "name": "Manchester United Club Gym Bag",
        "price": Decimal("40.00"),
        "sizes": ONE_SIZE,
    },
    "crest-socks": {
        "name": "Manchester United Crest Socks",
        "price": Decimal("12.00"),
        "sizes": ONE_SIZE,
    },
    "crest-beanie": {
        "name": "Manchester United Crest Beanie",
        "price": Decimal("18.00"),
        "sizes": ONE_SIZE,
    },
    "club-lanyard": {
        "name": "Manchester United Club Lanyard",
        "price": Decimal("8.00"),
        "sizes": ONE_SIZE,
    },
    "crest-pin-badge": {
        "name": "Manchester United Crest Pin Badge",
        "price": Decimal("7.00"),
        "sizes": ONE_SIZE,
    },
    "club-wallet": {
        "name": "Manchester United Club Wallet",
        "price": Decimal("20.00"),
        "sizes": ONE_SIZE,
    },
    "club-umbrella": {
        "name": "Manchester United Club Umbrella",
        "price": Decimal("25.00"),
        "sizes": ONE_SIZE,
    },
    "club-beach-towel": {
        "name": "Manchester United Club Beach Towel",
        "price": Decimal("28.00"),
        "sizes": ONE_SIZE,
    },
    "club-backpack": {
        "name": "Manchester United Club Backpack",
        "price": Decimal("55.00"),
        "sizes": ONE_SIZE,
    },
    "crest-phone-case": {
        "name": "Manchester United Crest Phone Case",
        "price": Decimal("20.00"),
        "sizes": ONE_SIZE,
    },
    "club-fleece-blanket": {
        "name": "Manchester United Club Fleece Blanket",
        "price": Decimal("35.00"),
        "sizes": ONE_SIZE,
    },
    "retro-enamel-pin-set": {
        "name": "Manchester United Retro Pin Badge Set",
        "price": Decimal("15.00"),
        "sizes": ONE_SIZE,
    },
    # Gifts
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
    "christmas-stocking": {
        "name": "Manchester United Christmas Stocking",
        "price": Decimal("20.00"),
        "sizes": ONE_SIZE,
    },
    "gift-card-25": {
        "name": "Manchester United Gift Card – £25",
        "price": Decimal("25.00"),
        "sizes": ONE_SIZE,
    },
    "mini-ball-gift-set": {
        "name": "Manchester United Mini Football Gift Set",
        "price": Decimal("30.00"),
        "sizes": ONE_SIZE,
    },
    # Auctions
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
    "signed-1994-fa-cup-shirt": {
        "name": "1994 FA Cup Final Signed Shirt",
        "price": Decimal("850.00"),
        "sizes": ONE_SIZE,
    },
    "signed-2008-print": {
        "name": "2008 Moscow Winners Signed Framed Print",
        "price": Decimal("520.00"),
        "sizes": ONE_SIZE,
    },
}


def get_product(product_id):
    return CATALOG.get(product_id)
