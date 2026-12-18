import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { FavoritesProvider } from "./context/FavoritesContext";
import { ToastProvider } from "./context/ToastContext";
import "./index.css";
import { getTheme, setTheme } from "./utils/theme";

setTheme(getTheme());

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <ToastProvider>
    <AuthProvider>
      <FavoritesProvider>
        <App />
      </FavoritesProvider>
    </AuthProvider>
  </ToastProvider>
);
