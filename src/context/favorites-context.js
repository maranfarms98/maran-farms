"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";

const FavoritesContext = createContext(null);
const EMPTY_IDS = Object.freeze([]);

export function FavoritesProvider({ children }) {
  const { user, hydrated: authHydrated, openLogin } = useAuth();
  const { toast } = useToast();
  const [saved, setSaved] = useState({ user: null, ids: EMPTY_IDS });
  const ids = saved.user === user ? saved.ids : EMPTY_IDS;

  useEffect(() => {
    if (!authHydrated || !user) return;
    const controller = new AbortController();
    fetch("/api/favorites", { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (!controller.signal.aborted) setSaved({ user, ids: data.favorites || [] });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [user, authHydrated]);

  const isFavorite = useCallback((id) => ids.includes(id), [ids]);

  const toggleFavorite = useCallback(
    (product) => {
      if (!user) {
        openLogin();
        return;
      }
      const exists = ids.includes(product.id);
      setSaved((previous) => {
        const current = previous.user === user ? previous.ids : [];
        return { user, ids: exists ? current.filter((id) => id !== product.id) : [...current, product.id] };
      });
      const method = exists ? "DELETE" : "POST";
      fetch("/api/favorites", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id }),
      }).catch(() => {});
      toast(
        exists
          ? `Removed ${product.name} from favorites`
          : `Added ${product.name} to favorites`,
      );
    },
    [ids, user, openLogin, toast],
  );

  const value = useMemo(
    () => ({ ids, isFavorite, toggleFavorite }),
    [ids, isFavorite, toggleFavorite],
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within FavoritesProvider");
  return ctx;
}
