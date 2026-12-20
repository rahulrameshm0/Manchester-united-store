"""Currency configuration for local-currency display and checkout.

Base prices are set in GBP. These indicative rates convert storefront and order
amounts into the visitor's local currency. Replace them with live FX rates (or
a treasury feed) before taking real money in production.
"""

from decimal import Decimal, ROUND_HALF_UP

BASE_CURRENCY = "GBP"

# Indicative units of each currency per 1 GBP.
CURRENCY_RATES = {
    "GBP": Decimal("1"),
    "INR": Decimal("105"),
    "USD": Decimal("1.27"),
    "EUR": Decimal("1.17"),
    "AED": Decimal("4.66"),
    "AUD": Decimal("1.95"),
    "CAD": Decimal("1.75"),
    "SGD": Decimal("1.70"),
    "JPY": Decimal("195"),
    "CNY": Decimal("9.20"),
    "HKD": Decimal("9.90"),
    "NZD": Decimal("2.15"),
    "CHF": Decimal("1.12"),
    "SEK": Decimal("13.20"),
    "NOK": Decimal("13.60"),
    "DKK": Decimal("8.75"),
    "PLN": Decimal("5.05"),
    "CZK": Decimal("29.50"),
    "HUF": Decimal("465"),
    "RON": Decimal("5.82"),
    "BGN": Decimal("2.29"),
    "TRY": Decimal("43"),
    "ZAR": Decimal("23.50"),
    "BRL": Decimal("7.00"),
    "MXN": Decimal("23"),
    "ARS": Decimal("1300"),
    "CLP": Decimal("1200"),
    "COP": Decimal("5200"),
    "PEN": Decimal("4.75"),
    "KRW": Decimal("1750"),
    "THB": Decimal("43.50"),
    "MYR": Decimal("5.70"),
    "IDR": Decimal("20500"),
    "PHP": Decimal("73"),
    "VND": Decimal("32000"),
    "PKR": Decimal("355"),
    "BDT": Decimal("150"),
    "LKR": Decimal("380"),
    "NPR": Decimal("170"),
    "SAR": Decimal("4.76"),
    "QAR": Decimal("4.63"),
    "KWD": Decimal("0.39"),
    "BHD": Decimal("0.48"),
    "OMR": Decimal("0.49"),
    "ILS": Decimal("4.70"),
    "JOD": Decimal("0.90"),
    "EGP": Decimal("62"),
    "NGN": Decimal("1900"),
    "KES": Decimal("165"),
    "GHS": Decimal("15"),
    "MAD": Decimal("12.50"),
    "TND": Decimal("3.90"),
    "RUB": Decimal("100"),
    "UAH": Decimal("52"),
    "ISK": Decimal("175"),
    "RSD": Decimal("136"),
    "KZT": Decimal("620"),
    "UZS": Decimal("16000"),
    "MNT": Decimal("4300"),
    "TWD": Decimal("41"),
    "MOP": Decimal("10.20"),
    "BND": Decimal("1.70"),
    "FJD": Decimal("2.90"),
    "PGK": Decimal("5.00"),
    "XAF": Decimal("750"),
    "XOF": Decimal("750"),
    "XCD": Decimal("3.40"),
    "JMD": Decimal("200"),
    "TTD": Decimal("8.60"),
    "BBD": Decimal("2.54"),
    "BSD": Decimal("1.27"),
    "BMD": Decimal("1.27"),
    "KYD": Decimal("1.06"),
    "AWG": Decimal("2.28"),
    "ANG": Decimal("2.28"),
    "SVC": Decimal("11.10"),
    "GTQ": Decimal("9.90"),
    "HNL": Decimal("31.50"),
    "NIO": Decimal("46.50"),
    "CRC": Decimal("640"),
    "PAB": Decimal("1.27"),
    "DOP": Decimal("77"),
    "HTG": Decimal("167"),
    "CUP": Decimal("30"),
    "BZD": Decimal("2.56"),
    "GYD": Decimal("265"),
    "SRD": Decimal("47"),
    "BOB": Decimal("8.80"),
    "PYG": Decimal("9500"),
    "UYU": Decimal("52"),
    "VES": Decimal("100"),
    "AFN": Decimal("88"),
    "ALL": Decimal("117"),
    "DZD": Decimal("170"),
    "AOA": Decimal("1170"),
    "AMD": Decimal("490"),
    "AZN": Decimal("2.16"),
    "BYN": Decimal("4.15"),
    "BAM": Decimal("2.29"),
    "BWP": Decimal("17.20"),
    "BIF": Decimal("3700"),
    "KHR": Decimal("5100"),
    "CVE": Decimal("129"),
    "KMF": Decimal("570"),
    "CDF": Decimal("3600"),
    "DJF": Decimal("226"),
    "ERN": Decimal("19"),
    "SZL": Decimal("23.50"),
    "ETB": Decimal("160"),
    "GMD": Decimal("92"),
    "GEL": Decimal("3.45"),
    "GNF": Decimal("10900"),
    "IRR": Decimal("75000"),
    "IQD": Decimal("1660"),
    "KPW": Decimal("1140"),
    "KGS": Decimal("110"),
    "LAK": Decimal("28000"),
    "LBP": Decimal("114000"),
    "LSL": Decimal("23.50"),
    "LRD": Decimal("245"),
    "LYD": Decimal("6.10"),
    "MGA": Decimal("5900"),
    "MWK": Decimal("2200"),
    "MVR": Decimal("19.50"),
    "MRU": Decimal("51"),
    "MUR": Decimal("58"),
    "MDL": Decimal("22"),
    "MZN": Decimal("81"),
    "MMK": Decimal("2660"),
    "NAD": Decimal("23.50"),
    "RWF": Decimal("1750"),
    "WST": Decimal("3.50"),
    "SCR": Decimal("19"),
    "SLL": Decimal("29000"),
    "SBD": Decimal("10.70"),
    "SOS": Decimal("725"),
    "SSP": Decimal("1700"),
    "SDG": Decimal("760"),
    "SYP": Decimal("16500"),
    "TJS": Decimal("13.70"),
    "TZS": Decimal("3400"),
    "TOP": Decimal("3.00"),
    "TMT": Decimal("4.45"),
    "UGX": Decimal("4700"),
    "VUV": Decimal("152"),
    "YER": Decimal("320"),
    "ZMW": Decimal("33"),
    "ZWL": Decimal("410"),
}

MONEY = Decimal("0.01")


def supported_currency_codes():
    return list(CURRENCY_RATES.keys())


def get_rate(currency):
    return CURRENCY_RATES[str(currency).upper()]


def convert_from_gbp(amount, currency):
    """Convert a Decimal GBP amount using the indicative rate, rounded to cents."""
    rate = get_rate(currency)
    return (Decimal(amount) * rate).quantize(MONEY, rounding=ROUND_HALF_UP)


def currency_catalog():
    return [
        {"code": code, "rate": float(rate)}
        for code, rate in CURRENCY_RATES.items()
    ]
