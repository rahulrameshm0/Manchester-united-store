import { useEffect, useState } from "react";
import { AUCTIONS } from "../data/products";
import { useCurrency } from "../context/CurrencyContext";
import { useStore } from "../context/StoreContext";

const formatRemaining = (milliseconds) => {
  if (milliseconds <= 0) return "Auction ended";
  const totalSeconds = Math.floor(milliseconds / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0",
  )}:${String(seconds).padStart(2, "0")}`;
};

const PAGE_LOADED_AT = Date.now();

export const Auctions = () => {
  const { notify } = useStore();
  const { formatPrice, currency, rate } = useCurrency();
  const [now, setNow] = useState(PAGE_LOADED_AT);
  const [auctions, setAuctions] = useState(() =>
    AUCTIONS.map((auction) => ({
      ...auction,
      endsAt: PAGE_LOADED_AT + auction.endsInHours * 60 * 60 * 1000,
      bidDraft: auction.currentBid + 10,
    })),
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const placeBid = (event, auction) => {
    event.preventDefault();
    const amount = Number(auction.bidDraft);
    if (!Number.isFinite(amount) || amount <= auction.currentBid) {
      notify(`Your bid must be higher than ${formatPrice(auction.currentBid)}`);
      return;
    }
    setAuctions((current) =>
      current.map((item) =>
        item.id === auction.id
          ? {
              ...item,
              currentBid: amount,
              bids: item.bids + 1,
              bidDraft: amount + 10,
            }
          : item,
      ),
    );
    notify(`Bid of ${formatPrice(amount)} placed. Good luck!`);
  };

  return (
    <div className="auctions-page">
      <header className="auctions-header">
        <div>
          <p className="eyebrow">Official United Auctions</p>
          <h1 className="page-title">Own a piece of history</h1>
          <p className="page-subtitle">
            Matchworn shirts, signed memorabilia and one-off collectibles. Every
            lot is authenticated by the club.
          </p>
        </div>
        <div className="auctions-note">
          <ion-icon name="shield-checkmark-outline"></ion-icon>
          <div>
            <strong>100% authenticated</strong>
            <p>Each lot ships with a certificate of authenticity.</p>
          </div>
        </div>
      </header>

      <div className="auction-grid">
        {auctions.map((auction) => {
          const remaining = auction.endsAt - now;
          const ended = remaining <= 0;
          return (
            <article key={auction.id} className="auction-card">
              <div className="auction-media">
                <img src={auction.image} alt={auction.name} loading="lazy" />
                <span className={`auction-status ${ended ? "is-ended" : ""}`}>
                  {ended ? "Ended" : "Live auction"}
                </span>
              </div>
              <div className="auction-body">
                <h2>{auction.name}</h2>
                <p className="auction-desc">{auction.description}</p>
                <div className="auction-stats">
                  <div>
                    <span>Current bid</span>
                    <strong>{formatPrice(auction.currentBid)}</strong>
                  </div>
                  <div>
                    <span>Bids</span>
                    <strong>{auction.bids}</strong>
                  </div>
                  <div>
                    <span>{ended ? "Closed" : "Ends in"}</span>
                    <strong className="auction-time">
                      {formatRemaining(remaining)}
                    </strong>
                  </div>
                </div>
                <form
                  className="bid-form"
                  onSubmit={(event) => placeBid(event, auction)}
                >
                  <label className="field-label" htmlFor={`bid-${auction.id}`}>
                    Your bid ({currency})
                  </label>
                  <div>
                    <input
                      id={`bid-${auction.id}`}
                      type="number"
                      min={Math.ceil((auction.currentBid + 1) * rate)}
                      step={Math.max(1, Math.round(10 * rate))}
                      value={Math.round(Number(auction.bidDraft) * rate)}
                      disabled={ended}
                      onChange={(event) =>
                        setAuctions((current) =>
                          current.map((item) =>
                            item.id === auction.id
                              ? {
                                  ...item,
                                  bidDraft:
                                    Number(event.target.value) / rate,
                                }
                              : item,
                          ),
                        )
                      }
                    />
                    <button type="submit" className="btn-utd" disabled={ended}>
                      Place bid
                    </button>
                  </div>
                </form>
              </div>
            </article>
          );
        })}
      </div>

      <section className="auction-how">
        {[
          {
            icon: "person-add-outline",
            title: "Register to bid",
            text: "Sign in to your United account and verify your details.",
          },
          {
            icon: "hammer-outline",
            title: "Place your bid",
            text: "Bid any amount above the current highest offer.",
          },
          {
            icon: "ribbon-outline",
            title: "Win & authenticate",
            text: "Winning lots ship insured with a club certificate.",
          },
        ].map((step) => (
          <div key={step.title}>
            <ion-icon name={step.icon}></ion-icon>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
};
