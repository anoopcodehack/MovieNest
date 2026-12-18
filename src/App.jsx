import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useState, useEffect } from "react";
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
import "./App.css";

function App() {
  const { favorites, addFavorite, removeFavorite } = useFavorites();
  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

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
                  onAddFavorite={addFavorite}
                  onRemoveFavorite={removeFavorite}
                />
              }
            />

            <Route
              path="/tv"
              element={
                <TVShows
                  favorites={favorites}
                  onAddFavorite={addFavorite}
                  onRemoveFavorite={removeFavorite}
                />
              }
            />

            <Route
              path="/explore"
              element={
                <Explore
                  favorites={favorites}
                  onAddFavorite={addFavorite}
                  onRemoveFavorite={removeFavorite}
                />
              }
            />

            <Route
              path="/roulette"
              element={
                <Roulette
                  favorites={favorites}
                  onAddFavorite={addFavorite}
                  onRemoveFavorite={removeFavorite}
                />
              }
            />

            <Route
              path="/favorites"
              element={
                <Favorites
                  favorites={favorites}
                  onRemoveFavorite={removeFavorite}
                />
              }
            />

            <Route
              path="/movie/:id"
              element={
                <MovieDetails
                  favorites={favorites}
                  onAddFavorite={addFavorite}
                  onRemoveFavorite={removeFavorite}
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
