// Country -> ISO 4217 currency for automatic local-currency selection.
export const COUNTRY_CURRENCY = {
  AF: "AFN", AL: "ALL", DZ: "DZD", AD: "EUR", AO: "AOA", AG: "XCD",
  AR: "ARS", AM: "AMD", AU: "AUD", AT: "EUR", AZ: "AZN", BS: "BSD",
  BH: "BHD", BD: "BDT", BB: "BBD", BY: "BYN", BE: "EUR", BZ: "BZD",
  BJ: "XOF", BT: "BTN", BO: "BOB", BA: "BAM", BW: "BWP", BR: "BRL",
  BN: "BND", BG: "BGN", BF: "XOF", BI: "BIF", KH: "KHR", CM: "XAF",
  CA: "CAD", CV: "CVE", CF: "XAF", TD: "XAF", CL: "CLP", CN: "CNY",
  CO: "COP", KM: "KMF", CG: "XAF", CD: "CDF", CR: "CRC", CI: "XOF",
  HR: "EUR", CU: "CUP", CY: "EUR", CZ: "CZK", DK: "DKK", DJ: "DJF",
  DM: "XCD", DO: "DOP", EC: "USD", EG: "EGP", SV: "USD", GQ: "XAF",
  ER: "ERN", EE: "EUR", SZ: "SZL", ET: "ETB", FJ: "FJD", FI: "EUR",
  FR: "EUR", GA: "XAF", GM: "GMD", GE: "GEL", DE: "EUR", GH: "GHS",
  GR: "EUR", GD: "XCD", GT: "GTQ", GN: "GNF", GW: "XOF", GY: "GYD",
  HT: "HTG", HN: "HNL", HK: "HKD", HU: "HUF", IS: "ISK", IN: "INR",
  ID: "IDR", IR: "IRR", IQ: "IQD", IE: "EUR", IL: "ILS", IT: "EUR",
  JM: "JMD", JP: "JPY", JO: "JOD", KZ: "KZT", KE: "KES", KI: "AUD",
  KP: "KPW", KR: "KRW", KW: "KWD", KG: "KGS", LA: "LAK", LV: "EUR",
  LB: "LBP", LS: "LSL", LR: "LRD", LY: "LYD", LI: "CHF", LT: "EUR",
  LU: "EUR", MO: "MOP", MG: "MGA", MW: "MWK", MY: "MYR", MV: "MVR",
  ML: "XOF", MT: "EUR", MH: "USD", MR: "MRU", MU: "MUR", MX: "MXN",
  FM: "USD", MD: "MDL", MC: "EUR", MN: "MNT", ME: "EUR", MA: "MAD",
  MZ: "MZN", MM: "MMK", NA: "NAD", NR: "AUD", NP: "NPR", NL: "EUR",
  NZ: "NZD", NI: "NIO", NE: "XOF", NG: "NGN", MK: "MKD", NO: "NOK",
  OM: "OMR", PK: "PKR", PW: "USD", PA: "USD", PG: "PGK", PY: "PYG",
  PE: "PEN", PH: "PHP", PL: "PLN", PT: "EUR", QA: "QAR", RO: "RON",
  RU: "RUB", RW: "RWF", KN: "XCD", LC: "XCD", VC: "XCD", WS: "WST",
  SM: "EUR", ST: "STN", SA: "SAR", SN: "XOF", RS: "RSD", SC: "SCR",
  SL: "SLL", SG: "SGD", SK: "EUR", SI: "EUR", SB: "SBD", SO: "SOS",
  ZA: "ZAR", SS: "SSP", ES: "EUR", LK: "LKR", SD: "SDG", SR: "SRD",
  SE: "SEK", CH: "CHF", SY: "SYP", TW: "TWD", TJ: "TJS", TZ: "TZS",
  TH: "THB", TL: "USD", TG: "XOF", TO: "TOP", TT: "TTD", TN: "TND",
  TR: "TRY", TM: "TMT", TV: "AUD", UG: "UGX", UA: "UAH", AE: "AED",
  GB: "GBP", US: "USD", UY: "UYU", UZ: "UZS", VU: "VUV", VE: "VES",
  VN: "VND", YE: "YER", ZM: "ZMW", ZW: "ZWL", PR: "USD", GU: "USD",
  VI: "USD", AS: "USD", MP: "USD", XK: "EUR", KY: "KYD", AW: "AWG",
  CW: "ANG", BM: "BMD",
};

// Timezone -> country fallback when locale/IP region is unavailable.
export const TIMEZONE_COUNTRY = {
  "Asia/Kolkata": "IN", "Asia/Calcutta": "IN", "Asia/Dubai": "AE",
  "Asia/Karachi": "PK", "Asia/Dhaka": "BD", "Asia/Colombo": "LK",
  "Asia/Kathmandu": "NP", "Asia/Singapore": "SG", "Asia/Kuala_Lumpur": "MY",
  "Asia/Jakarta": "ID", "Asia/Bangkok": "TH", "Asia/Manila": "PH",
  "Asia/Ho_Chi_Minh": "VN", "Asia/Hong_Kong": "HK", "Asia/Shanghai": "CN",
  "Asia/Tokyo": "JP", "Asia/Seoul": "KR", "Asia/Taipei": "TW",
  "Asia/Riyadh": "SA", "Asia/Qatar": "QA", "Asia/Kuwait": "KW",
  "Asia/Bahrain": "BH", "Asia/Muscat": "OM", "Asia/Jerusalem": "IL",
  "Europe/Istanbul": "TR", "Asia/Istanbul": "TR", "Europe/London": "GB",
  "Europe/Dublin": "IE", "Europe/Paris": "FR", "Europe/Berlin": "DE",
  "Europe/Madrid": "ES", "Europe/Rome": "IT", "Europe/Amsterdam": "NL",
  "Europe/Brussels": "BE", "Europe/Vienna": "AT", "Europe/Zurich": "CH",
  "Europe/Stockholm": "SE", "Europe/Oslo": "NO", "Europe/Copenhagen": "DK",
  "Europe/Helsinki": "FI", "Europe/Warsaw": "PL", "Europe/Prague": "CZ",
  "Europe/Budapest": "HU", "Europe/Bucharest": "RO", "Europe/Sofia": "BG",
  "Europe/Athens": "GR", "Europe/Lisbon": "PT", "Europe/Moscow": "RU",
  "Europe/Kyiv": "UA", "Europe/Kiev": "UA", "America/New_York": "US",
  "America/Chicago": "US", "America/Denver": "US", "America/Phoenix": "US",
  "America/Los_Angeles": "US", "America/Anchorage": "US",
  "Pacific/Honolulu": "US", "America/Toronto": "CA", "America/Vancouver": "CA",
  "America/Edmonton": "CA", "America/Winnipeg": "CA",
  "America/Halifax": "CA", "America/Mexico_City": "MX",
  "America/Sao_Paulo": "BR", "America/Argentina/Buenos_Aires": "AR",
  "America/Santiago": "CL", "America/Bogota": "CO", "America/Lima": "PE",
  "America/Caracas": "VE", "Australia/Sydney": "AU", "Australia/Melbourne": "AU",
  "Australia/Brisbane": "AU", "Australia/Perth": "AU",
  "Australia/Adelaide": "AU", "Pacific/Auckland": "NZ",
  "Africa/Johannesburg": "ZA", "Africa/Lagos": "NG", "Africa/Nairobi": "KE",
  "Africa/Cairo": "EG", "Africa/Casablanca": "MA", "Africa/Accra": "GH",
  "Africa/Addis_Ababa": "ET", "Africa/Tunis": "TN",
};

export const LOCALE_BY_CURRENCY = {
  GBP: "en-GB", INR: "en-IN", USD: "en-US", EUR: "de-DE", JPY: "ja-JP",
  CNY: "zh-CN", KRW: "ko-KR", AED: "ar-AE", SAR: "ar-SA", AUD: "en-AU",
  CAD: "en-CA", NZD: "en-NZ", SGD: "en-SG", MYR: "ms-MY", IDR: "id-ID",
  THB: "th-TH", VND: "vi-VN", PHP: "en-PH", PKR: "en-PK", BDT: "bn-BD",
  LKR: "si-LK", NPR: "ne-NP", TRY: "tr-TR", BRL: "pt-BR", MXN: "es-MX",
  ZAR: "en-ZA", NGN: "en-NG", KES: "en-KE", RUB: "ru-RU", CHF: "de-CH",
  SEK: "sv-SE", NOK: "nb-NO", DKK: "da-DK", PLN: "pl-PL", CZK: "cs-CZ",
};

// Offline mirror of the backend indicative rates (used until /currencies/ loads).
export const FALLBACK_RATES = {
  GBP: 1, INR: 105, USD: 1.27, EUR: 1.17, AED: 4.66, AUD: 1.95,
  CAD: 1.75, SGD: 1.7, JPY: 195, CNY: 9.2, HKD: 9.9, NZD: 2.15,
  CHF: 1.12, SEK: 13.2, NOK: 13.6, DKK: 8.75, PLN: 5.05, CZK: 29.5,
  HUF: 465, RON: 5.82, BGN: 2.29, TRY: 43, ZAR: 23.5, BRL: 7,
  MXN: 23, ARS: 1300, CLP: 1200, COP: 5200, PEN: 4.75, KRW: 1750,
  THB: 43.5, MYR: 5.7, IDR: 20500, PHP: 73, VND: 32000, PKR: 355,
  BDT: 150, LKR: 380, NPR: 170, SAR: 4.76, QAR: 4.63, KWD: 0.39,
  BHD: 0.48, OMR: 0.49, ILS: 4.7, JOD: 0.9, EGP: 62, NGN: 1900,
  KES: 165, GHS: 15, MAD: 12.5, TND: 3.9, RUB: 100, UAH: 52,
  ISK: 175, RSD: 136, KZT: 620, UZS: 16000, MNT: 4300, TWD: 41,
  MOP: 10.2, BND: 1.7, FJD: 2.9, PGK: 5, XAF: 750, XOF: 750,
  XCD: 3.4, JMD: 200, TTD: 8.6, BBD: 2.54, BSD: 1.27, BMD: 1.27,
  KYD: 1.06, AWG: 2.28, ANG: 2.28, SVC: 11.1, GTQ: 9.9, HNL: 31.5,
  NIO: 46.5, CRC: 640, PAB: 1.27, DOP: 77, HTG: 167, CUP: 30,
  BZD: 2.56, GYD: 265, SRD: 47, BOB: 8.8, PYG: 9500, UYU: 52,
  VES: 100,
};

export const currencyForCountry = (countryCode) =>
  COUNTRY_CURRENCY[String(countryCode || "").toUpperCase()] || "GBP";

export const detectCountryFromEnvironment = () => {
  try {
    const languages = [
      ...(Array.isArray(navigator.languages) ? navigator.languages : []),
      navigator.language,
    ].filter(Boolean);
    for (const language of languages) {
      const region = new Intl.Locale(language).region;
      if (region && COUNTRY_CURRENCY[region]) return region;
    }
  } catch {
    // Fall through to timezone detection.
  }
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timeZone && TIMEZONE_COUNTRY[timeZone]) {
      return TIMEZONE_COUNTRY[timeZone];
    }
  } catch {
    // Fall through to default.
  }
  return "GB";
};

export const regionName = (countryCode) => {
  try {
    const name = new Intl.DisplayNames(["en"], { type: "region" }).of(
      countryCode,
    );
    return name || countryCode || "";
  } catch {
    return countryCode || "";
  }
};

export const currencyName = (currencyCode) => {
  try {
    const name = new Intl.DisplayNames(["en"], { type: "currency" }).of(
      currencyCode,
    );
    return name || currencyCode;
  } catch {
    return currencyCode;
  }
};

export const localeForCurrency = (currencyCode) =>
  LOCALE_BY_CURRENCY[currencyCode] ||
  (typeof navigator !== "undefined" && navigator.language) ||
  "en-GB";

export const formatCurrencyAmount = (value, currencyCode, rate = 1) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "";
  return new Intl.NumberFormat(localeForCurrency(currencyCode), {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numeric * rate);
};

export const currencySymbol = (currencyCode) => {
  try {
    return (
      new Intl.NumberFormat(localeForCurrency(currencyCode), {
        style: "currency",
        currency: currencyCode,
      })
        .formatToParts(0)
        .find((part) => part.type === "currency")?.value || currencyCode
    );
  } catch {
    return currencyCode;
  }
};
