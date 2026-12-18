const RECENT_KEY = "movienest_recent";
const MAX_RECENT = 10;

export function getRecentlyViewed() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(item) {
  if (!item || !item.id) return getRecentlyViewed();
  const compact = {
    id: item.id,
    title: item.title || item.name || "Untitled",
    name: item.name,
    poster_path: item.poster_path || null,
    backdrop_path: item.backdrop_path || null,
    release_date: item.release_date || null,
    first_air_date: item.first_air_date || null,
    vote_average: item.vote_average || null,
    media_type:
      item.media_type ||
      (item.first_air_date || (!item.title && item.name) ? "tv" : "movie"),
  };

  const existing = getRecentlyViewed().filter(
    (x) => !(x.id === compact.id && x.media_type === compact.media_type)
  );
  const next = [compact, ...existing].slice(0, MAX_RECENT);

  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearRecentlyViewed() {
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}
