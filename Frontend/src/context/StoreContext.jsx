import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { findProduct } from "../data/products";

const StoreContext = createContext(null);

const readStorage = (key, fallback) => {
  try {
    const stored = window.localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
};

const writeStorage = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode); the store still works in memory.
  }
};

const readCart = () => {
  const stored = readStorage("utd-cart", []);
  if (!Array.isArray(stored)) return [];
  return stored.flatMap((line) => {
    const product = line && typeof line === "object" ? findProduct(line.id) : null;
    const quantity = Number(line?.quantity);
    if (!product || !Number.isInteger(quantity) || quantity <= 0) return [];
    const size = typeof line.size === "string" ? line.size : "";
    return [
      {
        key: `${product.id}::${size}`,
        id: product.id,
        size,
        quantity,
      },
    ];
  });
};

const readWishlist = () => {
  const stored = readStorage("utd-wishlist", []);
  if (!Array.isArray(stored)) return [];
  return [...new Set(stored)].filter(
    (id) => typeof id === "string" && findProduct(id),
  );
};

export const StoreProvider = ({ children }) => {
  const [cart, setCart] = useState(readCart);
  const [wishlist, setWishlist] = useState(readWishlist);
  const [recentlyViewed, setRecentlyViewed] = useState(() =>
    readStorage("utd-recently-viewed", []),
  );
  const [reviewsByProduct, setReviewsByProduct] = useState(() =>
    readStorage("utd-reviews", {}),
  );
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  useEffect(() => writeStorage("utd-cart", cart), [cart]);
  useEffect(() => writeStorage("utd-wishlist", wishlist), [wishlist]);
  useEffect(
    () => writeStorage("utd-recently-viewed", recentlyViewed),
    [recentlyViewed],
  );
  useEffect(
    () => writeStorage("utd-reviews", reviewsByProduct),
    [reviewsByProduct],
  );

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const notify = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const addToCart = useCallback(
    (product, size, quantity = 1) => {
      const lineKey = `${product.id}::${size}`;
      setCart((current) => {
        const existing = current.find((line) => line.key === lineKey);
        if (existing) {
          return current.map((line) =>
            line.key === lineKey
              ? { ...line, quantity: line.quantity + quantity }
              : line,
          );
        }
        return [
          ...current,
          { key: lineKey, id: product.id, size, quantity },
        ];
      });
      notify(`${product.name} added to your bag`);
    },
    [notify],
  );

  const updateQuantity = useCallback((lineKey, quantity) => {
    setCart((current) =>
      quantity <= 0
        ? current.filter((line) => line.key !== lineKey)
        : current.map((line) =>
            line.key === lineKey ? { ...line, quantity } : line,
          ),
    );
  }, []);

  const removeFromCart = useCallback((lineKey) => {
    setCart((current) => current.filter((line) => line.key !== lineKey));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (product) => {
      const exists = wishlist.includes(product.id);
      setWishlist((current) =>
        exists
          ? current.filter((id) => id !== product.id)
          : [...current, product.id],
      );
      notify(
        exists
          ? `${product.name} removed from your wishlist`
          : `${product.name} saved to your wishlist`,
      );
    },
    [wishlist, notify],
  );

  const recordProductView = useCallback((productId) => {
    setRecentlyViewed((current) => [
      productId,
      ...current.filter((id) => id !== productId),
    ].slice(0, 8));
  }, []);

  const addReview = useCallback((productId, review) => {
    const entry = {
      ...review,
      id: `review-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      date: new Date().toISOString().slice(0, 10),
    };
    setReviewsByProduct((current) => ({
      ...current,
      [productId]: [entry, ...(current[productId] || [])],
    }));
    return entry;
  }, []);

  const cartItems = useMemo(
    () =>
      cart
        .map((line) => ({ ...line, product: findProduct(line.id) }))
        .filter((line) => line.product),
    [cart],
  );

  const cartCount = useMemo(
    () => cartItems.reduce((total, line) => total + line.quantity, 0),
    [cartItems],
  );

  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (total, line) => total + line.product.price * line.quantity,
        0,
      ),
    [cartItems],
  );

  const value = useMemo(
    () => ({
      cart,
      cartItems,
      cartCount,
      cartSubtotal,
      wishlist,
      wishlistCount: wishlist.length,
      recentlyViewed,
      reviewsByProduct,
      toast,
      notify,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      recordProductView,
      addReview,
    }),
    [
      cart,
      cartItems,
      cartCount,
      cartSubtotal,
      wishlist,
      recentlyViewed,
      reviewsByProduct,
      toast,
      notify,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      recordProductView,
      addReview,
    ],
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
};

// The hook lives beside the provider so consumers only need one import.
// eslint-disable-next-line react-refresh/only-export-components
export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used inside a StoreProvider");
  }
  return context;
};
