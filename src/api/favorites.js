import { apiFetch } from "./client";

export const fetchFavorites = () => apiFetch("/api/favorites");

export const addFavoriteApi = (item) =>
  apiFetch("/api/favorites", { method: "POST", body: item });

export const syncFavoritesApi = (items) =>
  apiFetch("/api/favorites/sync", { method: "POST", body: { items } });

export const removeFavoriteApi = (tmdbId, mediaType) => {
  const query = mediaType ? `?mediaType=${encodeURIComponent(mediaType)}` : "";
  return apiFetch(`/api/favorites/${tmdbId}${query}`, { method: "DELETE" });
};
