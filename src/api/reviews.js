import { apiFetch } from "./client";

export const fetchReviews = (mediaType, tmdbId) =>
  apiFetch(`/api/reviews/${mediaType}/${tmdbId}`);

export const saveReviewApi = (payload) =>
  apiFetch("/api/reviews", { method: "POST", body: payload });

export const deleteReviewApi = (mediaType, tmdbId) =>
  apiFetch(`/api/reviews/${mediaType}/${tmdbId}`, { method: "DELETE" });
