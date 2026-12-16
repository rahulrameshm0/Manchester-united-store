import { Link } from "react-router-dom";

export const NotFound = () => (
  <div className="empty-state empty-state--page">
    <p className="eyebrow">404</p>
    <h1>Off target</h1>
    <p>We couldn't find that page. It may have moved, or the link is wrong.</p>
    <div className="not-found-actions">
      <Link to="/" className="btn-utd">
        Back to the store
      </Link>
      <Link to="/jerseys" className="btn-outline">
        Shop jerseys
      </Link>
    </div>
  </div>
);
