import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import Home from "./pages/Home";
import TVShows from "./pages/TVShows";
import Explore from "./pages/Explore";
import Roulette from "./pages/Roulette";
import Favorites from "./pages/Favorites";
import MovieDetails from "./pages/MovieDetails";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import CommandPalette from "./components/CommandPalette";
import AuthModal from "./components/AuthModal";
import { useFavorites } from "./context/FavoritesContext";
import { useToast } from "./context/ToastContext";
import "./App.css";

function App() {
  const { favorites, addFavorite, toggleWatched, removeFavorite } = useFavorites();
  const { showToast } = useToast();
  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  const handleAddFavorite = useCallback(
    (item) => {
      addFavorite(item);
      const label = item?.title || item?.name || "Title";
      showToast(`Added "${label}" to My List`, { type: "success" });
    },
    [addFavorite, showToast]
  );

  const handleRemoveFavorite = useCallback(
    (id) => {
      const removed = favorites.find((f) => f.id === id);
      removeFavorite(id);
      const label = removed?.title || removed?.name || "Title";
      showToast(`Removed "${label}" from My List`, {
        type: "info",
        actionLabel: removed ? "Undo" : null,
        onAction: removed ? () => addFavorite(removed) : null,
      });
    },
    [favorites, removeFavorite, addFavorite, showToast]
  );

  // Global Ctrl+K / Cmd+K Command Palette Shortcut listener
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCmdOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  return (
    <BrowserRouter>
      <div className="app-container">
        <Navbar
          favoritesCount={favorites.length}
          onOpenCmd={() => setIsCmdOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
        />

        <div className="main-content">
          <Routes>
            <Route
              path="/"
              element={
                <Home
                  favorites={favorites}
                  onAddFavorite={handleAddFavorite}
                  onRemoveFavorite={handleRemoveFavorite}
                />
              }
            />

            <Route
              path="/tv"
              element={
                <TVShows
                  favorites={favorites}
                  onAddFavorite={handleAddFavorite}
                  onRemoveFavorite={handleRemoveFavorite}
                />
              }
            />

            <Route
              path="/explore"
              element={
                <Explore
                  favorites={favorites}
                  onAddFavorite={handleAddFavorite}
                  onRemoveFavorite={handleRemoveFavorite}
                />
              }
            />

            <Route
              path="/roulette"
              element={
                <Roulette
                  favorites={favorites}
                  onAddFavorite={handleAddFavorite}
                  onRemoveFavorite={handleRemoveFavorite}
                />
              }
            />

            <Route
              path="/favorites"
              element={
                <Favorites
                  favorites={favorites}
                  onToggleWatched={toggleWatched}
                  onRemoveFavorite={handleRemoveFavorite}
                />
              }
            />

            <Route
              path="/movie/:id"
              element={
                <MovieDetails
                  favorites={favorites}
                  onAddFavorite={handleAddFavorite}
                  onToggleWatched={toggleWatched}
                  onRemoveFavorite={handleRemoveFavorite}
                  onRequireAuth={() => setIsAuthOpen(true)}
                />
              }
            />
          </Routes>
        </div>

        <Footer />

        <CommandPalette
          isOpen={isCmdOpen}
          onClose={() => setIsCmdOpen(false)}
        />

        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
        />
      </div>
    </BrowserRouter>
  );
}

export default App;
