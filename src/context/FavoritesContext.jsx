import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { useAuth } from "./AuthContext";
import {
  FAVORITES_KEY,
  getFavorites,
  saveFavorites,
  clearFavorites,
} from "../utils/localStorage";
import {
  fetchFavorites,
  addFavoriteApi,
  syncFavoritesApi,
  toggleWatchedApi,
  removeFavoriteApi,
} from "../api/favorites";

const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const { user, authLoading } = useAuth();
  const [favorites, setFavorites] = useState(() => getFavorites());
  const [syncing, setSyncing] = useState(false);
  const prevUserIdRef = useRef(null);
  const favoritesRef = useRef(favorites);

  useEffect(() => {
    favoritesRef.current = favorites;
  }, [favorites]);

  // Sync with backend PostgreSQL when authenticated, or localStorage when guest
  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;

    if (user) {
      const localItems = getFavorites();
      const shouldSyncLocal =
        localItems.length > 0 && prevUserIdRef.current !== user.id;

      setSyncing(true);
      const request = shouldSyncLocal
        ? syncFavoritesApi(localItems).then((data) => {
            clearFavorites();
            return data;
          })
        : fetchFavorites();

      request
        .then((data) => {
          if (isMounted) {
            const serverFavorites = data?.favorites || [];
            favoritesRef.current = serverFavorites;
            setFavorites(serverFavorites);
          }
        })
        .catch((err) => {
          console.error("Failed to load favorites from server:", err);
        })
        .finally(() => {
          if (isMounted) setSyncing(false);
        });

      prevUserIdRef.current = user.id;
    } else if (prevUserIdRef.current !== null) {
      const local = getFavorites();
      favoritesRef.current = local;
      setFavorites(local);
      prevUserIdRef.current = null;
    }

    return () => {
      isMounted = false;
    };
  }, [user, authLoading]);

  // Keep guest favorites synchronized across browser tabs
  useEffect(() => {
    if (user) return undefined;

    const handleStorage = (event) => {
      if (event.key === FAVORITES_KEY) {
        const synced = getFavorites();
        favoritesRef.current = synced;
        setFavorites(synced);
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [user]);

  const addFavorite = useCallback(
    async (item) => {
      if (!item || !item.id) return;
      if (favoritesRef.current.some((f) => f.id === item.id)) return;

      const normalized = { watched: false, ...item };
      const next = [normalized, ...favoritesRef.current];
      favoritesRef.current = next;
      setFavorites(next);

      if (!user) {
        saveFavorites(next);
        return;
      }

      try {
        await addFavoriteApi(normalized);
      } catch (err) {
        console.error("Failed to save favorite to server:", err);
        setFavorites((prev) => {
          const rolledBack = prev.filter((f) => f.id !== item.id);
          favoritesRef.current = rolledBack;
          return rolledBack;
        });
      }
    },
    [user]
  );

  const toggleWatched = useCallback(
    async (id) => {
      const target = favoritesRef.current.find((f) => f.id === id);
      if (!target) return;

      const nextWatched = !target.watched;
      const next = favoritesRef.current.map((f) =>
        f.id === id ? { ...f, watched: nextWatched } : f
      );
      favoritesRef.current = next;
      setFavorites(next);

      if (!user) {
        saveFavorites(next);
        return;
      }

      const mediaType =
        target.media_type ||
        (target.first_air_date || (!target.title && target.name) ? "tv" : "movie");

      try {
        await toggleWatchedApi(id, mediaType, nextWatched);
      } catch (err) {
        console.error("Failed to update watched status:", err);
        setFavorites((prev) => {
          const rolledBack = prev.map((f) =>
            f.id === id ? { ...f, watched: target.watched } : f
          );
          favoritesRef.current = rolledBack;
          return rolledBack;
        });
      }
    },
    [user]
  );

  const removeFavorite = useCallback(
    async (id) => {
      const removedItem = favoritesRef.current.find((f) => f.id === id) || null;
      if (!removedItem) return;

      const next = favoritesRef.current.filter((m) => m.id !== id);
      favoritesRef.current = next;
      setFavorites(next);

      if (!user) {
        saveFavorites(next);
        return;
      }

      const mediaType =
        removedItem.media_type ||
        (removedItem.first_air_date || (!removedItem.title && removedItem.name)
          ? "tv"
          : "movie");
      try {
        await removeFavoriteApi(id, mediaType);
      } catch (err) {
        console.error("Failed to remove favorite from server:", err);
        setFavorites((prev) => {
          const rolledBack = prev.some((f) => f.id === removedItem.id)
            ? prev
            : [removedItem, ...prev];
          favoritesRef.current = rolledBack;
          return rolledBack;
        });
      }
    },
    [user]
  );

  return (
    <FavoritesContext.Provider
      value={{ favorites, syncing, addFavorite, toggleWatched, removeFavorite }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error("useFavorites must be used within a FavoritesProvider");
  }
  return ctx;
}
