import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { currencyApi } from "../lib/api";
import {
  FALLBACK_RATES,
  currencyForCountry,
  detectCountryFromEnvironment,
  formatCurrencyAmount,
  regionName,
} from "../lib/currency";

const CurrencyContext = createContext(null);
const OVERRIDE_KEY = "utd-currency-override";

const readOverride = () => {
  try {
    return window.localStorage.getItem(OVERRIDE_KEY) || "";
  } catch {
    return "";
  }
};

const fallbackCatalog = () =>
  Object.entries(FALLBACK_RATES).map(([code, rate]) => ({ code, rate }));

const rememberOverride = (code) => {
  try {
    if (code) window.localStorage.setItem(OVERRIDE_KEY, code);
    else window.localStorage.removeItem(OVERRIDE_KEY);
  } catch {
    // Storage can be unavailable; the in-memory choice still works.
  }
};

const lookupGeo = async () => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch("https://ipapi.co/json/", {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data?.country_code) return null;
    return {
      countryCode: String(data.country_code).toUpperCase(),
      countryName: data.country_name || "",
      currency: data.currency ? String(data.currency).toUpperCase() : "",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

export const CurrencyProvider = ({ children }) => {
  const [envCountry] = useState(() => detectCountryFromEnvironment());
  const [currencies, setCurrencies] = useState(fallbackCatalog);
  const [currency, setCurrencyState] = useState(
    () => readOverride() || currencyForCountry(envCountry),
  );
  const [override, setOverride] = useState(() => readOverride());
  const [countryCode, setCountryCode] = useState(envCountry);
  const [countryName, setCountryName] = useState(() => regionName(envCountry));
  const [detecting, setDetecting] = useState(!override);
  const [detectionKey, setDetectionKey] = useState(0);

  useEffect(() => {
    let active = true;

    const initialise = async () => {
      let catalog = fallbackCatalog();
      try {
        const data = await currencyApi.list();
        if (Array.isArray(data?.currencies) && data.currencies.length > 0) {
          catalog = data.currencies;
        }
      } catch {
        // Keep the bundled rate table when the API is unavailable.
      }
      if (!active) return;
      setCurrencies(catalog);

      const stored = readOverride();
      if (stored && catalog.some((item) => item.code === stored)) {
        setCurrencyState(stored);
        setOverride(stored);
        setDetecting(false);
        return;
      }

      const geo = await lookupGeo();
      if (!active) return;
      const detectedCountry = geo?.countryCode || envCountry;
      const detectedCurrency = geo?.currency || currencyForCountry(detectedCountry);
      const supported = catalog.some((item) => item.code === detectedCurrency)
        ? detectedCurrency
        : "GBP";
      setCountryCode(detectedCountry);
      setCountryName(geo?.countryName || regionName(detectedCountry));
      setCurrencyState(supported);
      setOverride("");
      setDetecting(false);
    };

    initialise();

    return () => {
      active = false;
    };
  }, [envCountry, detectionKey]);

  const rateByCode = useMemo(
    () =>
      Object.fromEntries(currencies.map((item) => [item.code, item.rate])),
    [currencies],
  );

  const rate = rateByCode[currency] ?? FALLBACK_RATES[currency] ?? 1;

  const formatPrice = useCallback(
    (value) => formatCurrencyAmount(value, currency, rate),
    [currency, rate],
  );

  // Formats an amount that is already denominated in the given currency
  // (used for server-calculated order totals).
  const formatMoney = useCallback(
    (value, code = currency) =>
      formatCurrencyAmount(value, code || currency, 1),
    [currency],
  );

  const setCurrency = useCallback((code) => {
    setCurrencyState(code);
    setOverride(code);
    rememberOverride(code);
  }, []);

  const resetToAuto = useCallback(() => {
    rememberOverride("");
    setOverride("");
    setDetecting(true);
    setDetectionKey((key) => key + 1);
  }, []);

  const refreshLocation = useCallback(() => {
    rememberOverride("");
    setOverride("");
    setDetecting(true);
    setDetectionKey((key) => key + 1);
  }, []);

  const value = useMemo(
    () => ({
      currency,
      rate,
      currencies,
      countryCode,
      countryName,
      detecting,
      isManual: Boolean(override),
      setCurrency,
      resetToAuto,
      refreshLocation,
      formatPrice,
      formatMoney,
    }),
    [
      currency,
      rate,
      currencies,
      countryCode,
      countryName,
      detecting,
      override,
      setCurrency,
      resetToAuto,
      refreshLocation,
      formatPrice,
      formatMoney,
    ],
  );

  return (
    <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error("useCurrency must be used inside a CurrencyProvider");
  }
  return context;
};
