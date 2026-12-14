"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import { orderRules, quantityError } from "@/lib/catalog-order";
import { trackStorefront } from "@/lib/storefront-events";

const STORAGE_KEY = "maran-farms-cart";
const CartContext = createContext(null);

// Older saved carts contain only a subset of the product snapshot.
const EMPTY_CART = Object.freeze({});
let memoryCart = EMPTY_CART;
const listeners = new Set();

function emit() {
  listeners.forEach((l) => l());
}

function getSnapshot() {
  return memoryCart;
}

function getServerSnapshot() {
  return EMPTY_CART;
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    memoryCart = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : EMPTY_CART;
  } catch {
    memoryCart = EMPTY_CART;
  }
  emit();
}

function writeStorage(items) {
  memoryCart = items;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
  emit();
}

export function CartProvider({ children }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [reviewedProducts, setReviewedProducts] = useState(new Map());
  const [pulse, setPulse] = useState(0);
  const [orderDrawerOpen, setOrderDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Load localStorage only after hydration so server/client snapshots match
  useEffect(() => {
    readStorage();
    const ready = window.setTimeout(() => setHydrated(true), 0);
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) readStorage();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", readStorage);
    return () => {
      window.removeEventListener("pageshow", readStorage);
      window.clearTimeout(ready);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setQuantity = useCallback((productId, quantity, currentProduct) => {
    const entry = memoryCart[productId];
    if (!entry || !Number.isSafeInteger(quantity) || quantity < 1) return;
    writeStorage({
      ...memoryCart,
      [productId]: { quantity, snapshot: currentProduct || entry.snapshot },
    });
  }, []);

  const addItem = useCallback((product, amount = orderRules(product).min, source = "storefront", { merge = true } = {}) => {
    const existing = memoryCart[product.id];
    if (existing && !merge) return "";
    const nextQty = (existing?.quantity || 0) + amount;
    const error = quantityError(amount, orderRules(product)) || quantityError(nextQty, orderRules(product));
    if (error) return error;

    writeStorage({
      ...memoryCart,
      [product.id]: {
        quantity: nextQty,
        snapshot: existing?.snapshot || product,
      },
    });
    trackStorefront("add-to-cart", product, source);
    setPulse((p) => p + 1);
    return "";
  }, []);

  const removeItem = useCallback((productId) => {
    const next = { ...memoryCart };
    delete next[productId];
    writeStorage(next);
  }, []);

  const removePurchasedItems = useCallback((purchased) => {
    const next = { ...memoryCart };
    for (const { product, quantity } of purchased) {
      const entry = next[product.id];
      if (!entry) continue;
      const remaining = entry.quantity - quantity;
      if (remaining > 0) next[product.id] = { ...entry, quantity: remaining };
      else delete next[product.id];
    }
    writeStorage(next);
  }, []);

  const lines = useMemo(() => {
    return Object.entries(items)
      .map(([id, entry]) => entry?.snapshot && ({
        product: { ...entry.snapshot, id },
        quantity: entry.quantity,
      }))
      .filter(Boolean);
  }, [items]);

  const uniqueCount = lines.filter(({ product, quantity }) => {
    const current = reviewedProducts.has(product.id) ? reviewedProducts.get(product.id) : product;
    return current && !quantityError(quantity, orderRules(current));
  }).length;

  const value = useMemo(
    () => ({
      lines,
      uniqueCount,
      hydrated,
      pulse,
      orderDrawerOpen,
      setOrderDrawerOpen,
      setReviewedProducts,
      addItem,
      setQuantity,
      removeItem,
      removePurchasedItems,
      getQuantity: (id) => items[id]?.quantity || 0,
    }),
    [
      items,
      lines,
      uniqueCount,
      hydrated,
      pulse,
      orderDrawerOpen,
      addItem,
      setQuantity,
      removeItem,
      removePurchasedItems,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
