import { Link } from "react-router-dom";
import banner from "../assets/utd-img/utd-icon.png";

export const Navbar = () => {
  return (
    <div className="navbar-contents">
      <div className="nav-list">
        <ul className="link-list flex items-center">
          <li>
            <Link>
              <h2 className="store-heading m-0 flex items-center gap-1">
                {" "}
                <span>United</span>
                <img src={banner} alt="utd-icon" />
                <span> Store</span>
              </h2>
            </Link>
          </li>
          <li>
            <Link>Jerseys</Link>
          </li>
          <li>
            <Link>Trainingwear</Link>
          </li>
          <li>
            <Link>New Fashion</Link>
          </li>
          <li>
            <Link>Retro</Link>
          </li>
          <li>
            <Link>Accessories</Link>
          </li>
          <li>
            <Link>Gifts</Link>
          </li>
          <li>
            <Link>Auctions</Link>
          </li>
          <li>
            <Link>Sale</Link>
          </li>
          <li>
            <Link>
              <ion-icon name="search-outline"></ion-icon>
            </Link>
          </li>
          <li>
            <Link>
              <ion-icon name="person-outline"></ion-icon>
            </Link>
          </li>
          <li>
            <Link>
              <ion-icon name="heart-outline"></ion-icon>
            </Link>
          </li>
          <li>
            <Link>
              <ion-icon name="bag-outline"></ion-icon>
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
};
