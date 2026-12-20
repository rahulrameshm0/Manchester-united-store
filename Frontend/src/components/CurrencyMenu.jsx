import { useEffect, useRef, useState } from "react";
import { useCurrency } from "../context/CurrencyContext";
import { currencyName, currencySymbol, regionName } from "../lib/currency";

/**
 * Country / currency picker. Shows the auto-detected location and lets the
 * visitor override the currency or re-run detection (e.g. after moving).
 */
export const CurrencyMenu = ({ variant = "bar" }) => {
  const {
    currency,
    currencies,
    countryCode,
    countryName,
    detecting,
    isManual,
    setCurrency,
    refreshLocation,
  } = useCurrency();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const place = detecting
    ? "Detecting location…"
    : `${countryName || regionName(countryCode)} · ${currency}`;
  const symbol = currencySymbol(currency);
  const options = [...currencies].sort((a, b) => a.code.localeCompare(b.code));

  return (
    <div
      ref={rootRef}
      className={`currency-menu currency-menu--${variant} ${open ? "is-open" : ""}`}
    >
      <button
        type="button"
        className="currency-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Location and currency: ${place}. Change currency`}
      >
        <ion-icon name="globe-outline"></ion-icon>
        <span className="currency-trigger-label">
          <strong>{currency}</strong>
          <small>
            {detecting
              ? "Locating…"
              : isManual
                ? "Manual"
                : countryName || regionName(countryCode)}
          </small>
        </span>
        <ion-icon
          name="chevron-down-outline"
          className="currency-trigger-chevron"
        ></ion-icon>
      </button>

      {open && (
        <div
          className="currency-panel"
          role="dialog"
          aria-label="Country and currency"
        >
          <div className="currency-panel-head">
            <span className="currency-panel-icon" aria-hidden="true">
              <ion-icon
                name={isManual ? "pricetag-outline" : "location-outline"}
              ></ion-icon>
            </span>
            <div>
              <p className="currency-panel-eyebrow">
                {isManual ? "Currency override" : "Detected location"}
              </p>
              <strong>
                {detecting
                  ? "Checking your location…"
                  : countryName || regionName(countryCode)}
              </strong>
              <small>
                {isManual
                  ? `Showing prices in ${currencyName(currency)} (${currency})`
                  : `Showing local prices in ${currencyName(currency)} (${currency})`}
              </small>
            </div>
          </div>

          <label className="currency-field">
            <span className="field-label">Display currency</span>
            <div className="currency-select-wrap">
              <span aria-hidden="true">{symbol}</span>
              <select
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
              >
                {options.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code} — {currencyName(item.code)}
                  </option>
                ))}
              </select>
            </div>
          </label>

          <div className="currency-panel-actions">
            <button
              type="button"
              className="currency-action"
              onClick={() => {
                refreshLocation();
                setOpen(false);
              }}
              disabled={detecting}
            >
              <ion-icon
                name={
                  detecting ? "sync-outline" : "navigate-outline"
                }
              ></ion-icon>
              {detecting ? "Detecting…" : "Use my current location"}
            </button>
          </div>

          <p className="currency-panel-note">
            Prices are converted from GBP using indicative exchange rates.
            Detected automatically from your network location — update it if
            you&apos;ve moved country.
          </p>
        </div>
      )}
    </div>
  );
};
