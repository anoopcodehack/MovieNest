import { apiFetch } from "./client";

/* ================= Movies API (Proxied via Backend) ================= */
export const getTrending = (options) =>
  apiFetch("/api/tmdb/trending/movie", options);

export const getPopular = (page = 1, options) =>
  apiFetch(`/api/tmdb/movie/popular?page=${page}`, options);

export const getTopRated = (options) =>
  apiFetch("/api/tmdb/movie/top-rated", options);

export const getUpcoming = (options) =>
  apiFetch("/api/tmdb/movie/upcoming", options);

export const searchMovies = (query, page = 1, options) =>
  apiFetch(
    `/api/tmdb/search?query=${encodeURIComponent(query)}&page=${page}`,
    options
  );

export const getMovieDetails = (id, options) =>
  apiFetch(`/api/tmdb/movie/${id}`, options);

export const getMovieVideos = (id, options) =>
  apiFetch(`/api/tmdb/movie/${id}/videos`, options);

/* ================= TV Series API ================= */
export const getTrendingTv = (options) =>
  apiFetch("/api/tmdb/trending/tv", options);

export const getPopularTv = (page = 1, options) =>
  apiFetch(`/api/tmdb/tv/popular?page=${page}`, options);

export const getTopRatedTv = (options) =>
  apiFetch("/api/tmdb/tv/top-rated", options);

export const getOnTheAirTv = (options) =>
  apiFetch("/api/tmdb/tv/on-the-air", options);

export const getTvDetails = (id, options) =>
  apiFetch(`/api/tmdb/tv/${id}`, options);

export const getTvVideos = (id, options) =>
  apiFetch(`/api/tmdb/tv/${id}/videos`, options);

/* ================= People / Cast API ================= */
export const getPersonDetails = (id, options) =>
  apiFetch(`/api/tmdb/person/${id}`, options);

/* ================= Discover & Genres API ================= */
export const getGenres = (options) =>
  apiFetch("/api/tmdb/genres", options);

export const discoverMovies = (
  { genreId = "", sortBy = "popularity.desc", year = "", page = 1 } = {},
  options
) => {
  const params = new URLSearchParams({
    sortBy,
    page: String(page),
  });
  if (genreId) params.set("genreId", String(genreId));
  if (year) params.set("year", String(year));
  return apiFetch(`/api/tmdb/discover/movie?${params.toString()}`, options);
};
