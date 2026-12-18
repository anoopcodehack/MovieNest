import { apiFetch } from "./client";

export const registerUser = (payload) =>
  apiFetch("/api/auth/register", { method: "POST", body: payload });

export const loginUser = (payload) =>
  apiFetch("/api/auth/login", { method: "POST", body: payload });

export const logoutUser = () =>
  apiFetch("/api/auth/logout", { method: "POST" });

export const getCurrentUser = () => apiFetch("/api/auth/me");
