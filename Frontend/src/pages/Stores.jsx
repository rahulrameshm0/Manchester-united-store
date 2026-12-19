import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { extractErrorMessage, storesApi } from "../lib/api";

const distanceKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const radius = 6371.0088;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dPhi = toRad(lat2 - lat1);
  const dLambda = toRad(lng2 - lng1);
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const StoreCard = ({ store, userLocation }) => {
  const [hoursOpen, setHoursOpen] = useState(false);
  const distance =
    userLocation && store.latitude != null && store.longitude != null
      ? distanceKm(
          userLocation.lat,
          userLocation.lng,
          Number(store.latitude),
          Number(store.longitude),
        )
      : null;
  const hours = Array.isArray(store.opening_hours)
    ? store.opening_hours
    : [];
  const services = Array.isArray(store.services) ? store.services : [];

  return (
    <article className="store-card">
      <div className="store-card-head">
        <div>
          <p className="eyebrow">{store.city}</p>
          <h2>{store.name}</h2>
        </div>
        <div className="store-card-badges">
          {store.is_flagship && (
            <span className="store-badge store-badge--flagship">
              <ion-icon name="star-outline"></ion-icon>
              Flagship
            </span>
          )}
          {store.pickup_enabled && (
            <span className="store-badge store-badge--pickup">
              <ion-icon name="bag-handle-outline"></ion-icon>
              Click &amp; Collect
            </span>
          )}
        </div>
      </div>

      <div className="store-card-body">
        <div className="store-card-details">
          <p className="store-address">
            <ion-icon name="location-outline"></ion-icon>
            <span>
              {store.address_line1}
              {store.address_line2 ? `, ${store.address_line2}` : ""}
              <br />
              {store.city}, {store.postcode}
              {store.country ? `, ${store.country}` : ""}
            </span>
          </p>
          {distance != null && (
            <p className="store-distance">
              <ion-icon name="navigate-outline"></ion-icon>
              {distance < 1
                ? `${Math.round(distance * 1000)} m away`
                : `${distance.toFixed(1)} km away`}
            </p>
          )}
          <p className="store-contact">
            {store.phone && (
              <a href={`tel:${store.phone.replace(/\s+/g, "")}`}>
                <ion-icon name="call-outline"></ion-icon>
                {store.phone}
              </a>
            )}
            {store.email && (
              <a href={`mailto:${store.email}`}>
                <ion-icon name="mail-outline"></ion-icon>
                {store.email}
              </a>
            )}
          </p>

          {services.length > 0 && (
            <ul className="store-services" aria-label="Store services">
              {services.map((service) => (
                <li key={service}>
                  <ion-icon name="checkmark-outline"></ion-icon>
                  {service}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="store-card-side">
          {hours.length > 0 && (
            <div className="store-hours">
              <button
                type="button"
                className="store-hours-toggle"
                onClick={() => setHoursOpen((open) => !open)}
                aria-expanded={hoursOpen}
              >
                <span>
                  <ion-icon name="time-outline"></ion-icon>
                  Opening hours
                </span>
                <ion-icon
                  name={
                    hoursOpen
                      ? "chevron-up-outline"
                      : "chevron-down-outline"
                  }
                ></ion-icon>
              </button>
              <dl className={hoursOpen ? "is-open" : ""}>
                {hours.map((entry) => (
                  <div key={`${entry.day}-${entry.hours}`}>
                    <dt>{entry.day}</dt>
                    <dd>{entry.hours}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div className="store-card-actions">
            {store.directions_url && (
              <a
                href={store.directions_url}
                className="btn-outline"
                target="_blank"
                rel="noopener noreferrer"
              >
                <ion-icon name="navigate-outline"></ion-icon>
                Directions
              </a>
            )}
            <Link
              to="/jerseys"
              className={`btn-utd ${store.pickup_enabled ? "" : "btn-utd--muted"}`}
            >
              {store.pickup_enabled ? "Shop for collection" : "Shop online"}
              <ion-icon name="arrow-forward-outline"></ion-icon>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};

export const Stores = () => {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [pickupOnly, setPickupOnly] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await storesApi.list();
        if (!active) return;
        setStores(Array.isArray(data) ? data : []);
        setError("");
      } catch (err) {
        if (!active) return;
        setStores([]);
        setError(
          extractErrorMessage(
            err,
            "We couldn't load our stores right now. Please try again.",
          ),
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retryLoad = () => {
    setError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const findNearMe = () => {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Location isn't available in this browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLocating(false);
      },
      (geoError) => {
        setLocating(false);
        setLocationError(
          geoError.code === geoError.PERMISSION_DENIED
            ? "Location access was blocked. Search by city or postcode instead."
            : "We couldn't get your location. Search by city or postcode instead.",
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const visibleStores = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = stores.filter((store) => {
      if (pickupOnly && !store.pickup_enabled) return false;
      if (!term) return true;
      const haystack = [
        store.name,
        store.city,
        store.postcode,
        store.address_line1,
        store.address_line2,
        ...(Array.isArray(store.services) ? store.services : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
    if (!userLocation) return list;
    return [...list].sort((a, b) => {
      const aHas =
        a.latitude != null && a.longitude != null
          ? distanceKm(
              userLocation.lat,
              userLocation.lng,
              Number(a.latitude),
              Number(a.longitude),
            )
          : Infinity;
      const bHas =
        b.latitude != null && b.longitude != null
          ? distanceKm(
              userLocation.lat,
              userLocation.lng,
              Number(b.latitude),
              Number(b.longitude),
            )
          : Infinity;
      return aHas - bHas;
    });
  }, [stores, query, pickupOnly, userLocation]);

  const pickupCount = useMemo(
    () => stores.filter((store) => store.pickup_enabled).length,
    [stores],
  );

  return (
    <div className="stores-page">
      <header className="stores-hero">
        <div className="stores-hero-copy">
          <p className="eyebrow">Official United stores</p>
          <h1 className="page-title">Find your United store</h1>
          <p className="page-subtitle">
            Visit us in Manchester for the full kit range, printing and
            matchday essentials — or order online and collect free from your
            local store with Click &amp; Collect.
          </p>
          <div className="not-found-actions">
            <a href="#store-list" className="btn-utd">
              Find a store
              <ion-icon name="arrow-down-outline"></ion-icon>
            </a>
            <Link to="/help/delivery" className="btn-outline">
              Delivery &amp; returns
            </Link>
          </div>
        </div>
        <div className="stores-hero-panel" aria-hidden="true">
          <img src="/img/logo-trident.svg" alt="" />
          <p>Old Trafford · Manchester</p>
          <strong>{pickupCount || "—"} Click &amp; Collect stores</strong>
        </div>
      </header>

      <section className="stores-steps" aria-label="How Click & Collect works">
        {[
          {
            icon: "bag-check-outline",
            title: "Order online",
            text: "Choose Click & Collect at checkout and pick a store.",
          },
          {
            icon: "notifications-outline",
            title: "We'll let you know",
            text: "Collection is usually ready within 2 hours during opening times.",
          },
          {
            icon: "storefront-outline",
            title: "Collect in store",
            text: "Bring your order number and photo ID. Collection is always free.",
          },
        ].map((step, index) => (
          <article key={step.title} className="store-step">
            <span className="store-step-index">0{index + 1}</span>
            <ion-icon name={step.icon}></ion-icon>
            <div>
              <h2>{step.title}</h2>
              <p>{step.text}</p>
            </div>
          </article>
        ))}
      </section>

      <section id="store-list" className="stores-finder" aria-label="Store finder">
        <div className="stores-finder-head">
          <div>
            <p className="eyebrow">Store locator</p>
            <h2 className="section-title">All stores</h2>
          </div>
          <div className="stores-finder-controls">
            <label className="store-search">
              <span className="sr-only">Search stores by name, city or postcode</span>
              <ion-icon name="search-outline"></ion-icon>
              <input
                type="search"
                value={query}
                placeholder="Search by city, postcode or store name"
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <button
              type="button"
              className="btn-outline store-near-btn"
              onClick={findNearMe}
              disabled={locating}
            >
              <ion-icon name="navigate-outline"></ion-icon>
              {locating ? "Locating…" : "Near me"}
            </button>
          </div>
        </div>

        <div className="stores-filter-row">
          <button
            type="button"
            className={`store-filter-chip ${!pickupOnly ? "is-active" : ""}`}
            onClick={() => setPickupOnly(false)}
            aria-pressed={!pickupOnly}
          >
            All stores
          </button>
          <button
            type="button"
            className={`store-filter-chip ${pickupOnly ? "is-active" : ""}`}
            onClick={() => setPickupOnly(true)}
            aria-pressed={pickupOnly}
          >
            <ion-icon name="bag-handle-outline"></ion-icon>
            Click &amp; Collect
          </button>
          {locationError && (
            <p className="store-location-note" role="status">
              {locationError}
            </p>
          )}
          {userLocation && !locationError && (
            <p className="store-location-note" role="status">
              <ion-icon name="navigate-outline"></ion-icon>
              Sorted by distance from your location
            </p>
          )}
        </div>

        {loading && (
          <div className="stores-state">
            <span
              className="payment-spinner payment-spinner--large"
              aria-hidden="true"
            />
            <p>Finding our stores…</p>
          </div>
        )}

        {!loading && error && (
          <div className="stores-state stores-state--error" role="alert">
            <ion-icon name="alert-circle-outline"></ion-icon>
            <h2>Stores are unavailable</h2>
            <p>{error}</p>
            <button type="button" className="btn-outline" onClick={retryLoad}>
              Try again
            </button>
          </div>
        )}

        {!loading && !error && visibleStores.length === 0 && (
          <div className="stores-state">
            <ion-icon name="storefront-outline"></ion-icon>
            <h2>No stores match your search</h2>
            <p>
              Try another city or postcode, or{" "}
              <Link to="/help/contact" className="text-link">
                contact supporter services
              </Link>
              .
            </p>
          </div>
        )}

        {!loading && !error && visibleStores.length > 0 && (
          <div className="store-grid">
            {visibleStores.map((store) => (
              <StoreCard
                key={store.id ?? store.slug}
                store={store}
                userLocation={userLocation}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
