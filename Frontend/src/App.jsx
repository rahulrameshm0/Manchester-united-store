import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { BackToTop } from "./components/BackToTop";
import { StoreProvider, useStore } from "./context/StoreContext";
import { AuthProvider } from "./context/AuthContext";
import { CurrencyProvider } from "./context/CurrencyContext";
import { Dashboard } from "./pages/Dashboard";
import { Jerseys } from "./pages/Jerseys";
import { NewIn } from "./pages/NewIn";
import { Trainingwear } from "./pages/Trainingwear";
import { NewFashion } from "./pages/NewFashion";
import { Retro } from "./pages/Retro";
import { Accessories } from "./pages/Accessories";
import { Gifts } from "./pages/Gifts";
import { Auctions } from "./pages/Auctions";
import { Sale } from "./pages/Sale";
import { Product } from "./pages/Product";
import { Cart } from "./pages/Cart";
import { Wishlist } from "./pages/Wishlist";
import { Account } from "./pages/Account";
import { Search } from "./pages/Search";
import { Stores } from "./pages/Stores";
import { Help } from "./pages/Help";
import { NotFound } from "./pages/NotFound";

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return null;
};

const Toast = () => {
  const { toast } = useStore();

  if (!toast) return null;

  return (
    <div className="toast" role="status" aria-live="polite">
      <ion-icon name="checkmark-circle"></ion-icon>
      <span>{toast}</span>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <CurrencyProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Navbar />
            <main className="site-main">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/new-in" element={<NewIn />} />
                <Route path="/jerseys" element={<Jerseys />} />
                <Route path="/trainingwear" element={<Trainingwear />} />
                <Route path="/new-fashion" element={<NewFashion />} />
                <Route path="/retro" element={<Retro />} />
                <Route path="/accessories" element={<Accessories />} />
                <Route path="/gifts" element={<Gifts />} />
                <Route path="/auctions" element={<Auctions />} />
                <Route path="/sale" element={<Sale />} />
                <Route path="/product/:id" element={<Product />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/wishlist" element={<Wishlist />} />
                <Route path="/account" element={<Account />} />
                <Route path="/search" element={<Search />} />
                <Route path="/stores" element={<Stores />} />
                <Route path="/help" element={<Help />} />
                <Route path="/help/:topic" element={<Help />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
            <Toast />
            <BackToTop />
          </BrowserRouter>
        </CurrencyProvider>
      </StoreProvider>
    </AuthProvider>
  );
}

export default App;
