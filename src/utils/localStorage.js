const FAVORITES_KEY = "favorites";

export const getFavorites = () => {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveFavorites = (favorites) => {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch {
    // Ignore storage quota errors
  }
};

export const clearFavorites = () => {
  try {
    localStorage.removeItem(FAVORITES_KEY);
  } catch {
    // Ignore storage errors
  }
};

export { FAVORITES_KEY };
