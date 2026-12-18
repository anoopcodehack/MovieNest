import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import MovieCard from "../components/MovieCard";
import { ClockIcon, StarIcon, FilmIcon, CheckIcon } from "../components/Icons";
import { useToast } from "../context/ToastContext";

function Favorites({ favorites = [], onToggleWatched, onRemoveFavorite }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState("all"); // all | unwatched | watched
  const [mediaFilter, setMediaFilter] = useState("all"); // all | movie | tv
  const [sortBy, setSortBy] = useState("added"); // added | rating | title

  const totalCount = favorites.length;
  const watchedCount = favorites.filter((m) => m.watched).length;
  const completionPct = totalCount ? Math.round((watchedCount / totalCount) * 100) : 0;

  const totalMinutes = favorites.reduce(
    (acc, movie) => acc + (movie.runtime || 115),
    0
  );
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  const validRatings = favorites.filter((m) => m.vote_average);
  const avgRating = validRatings.length
    ? (
        validRatings.reduce((acc, m) => acc + Number(m.vote_average), 0) /
        validRatings.length
      ).toFixed(1)
    : "—";

  const filteredList = useMemo(() => {
    const list = favorites.filter((item) => {
      if (statusFilter === "watched" && !item.watched) return false;
      if (statusFilter === "unwatched" && item.watched) return false;

      const isTv =
        item.media_type === "tv" ||
        Boolean(item.first_air_date || (!item.title && item.name));
      if (mediaFilter === "movie" && isTv) return false;
      if (mediaFilter === "tv" && !isTv) return false;
      return true;
    });

    if (sortBy === "rating") {
      return [...list].sort(
        (a, b) => Number(b.vote_average || 0) - Number(a.vote_average || 0)
      );
    }
    if (sortBy === "title") {
      return [...list].sort((a, b) =>
        (a.title || a.name || "").localeCompare(b.title || b.name || "")
      );
    }
    return list;
  }, [favorites, statusFilter, mediaFilter, sortBy]);

  const handlePickTonight = () => {
    const pool = favorites.filter((m) => !m.watched);
    const candidates = pool.length > 0 ? pool : favorites;
    if (!candidates.length) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    const isTv =
      pick.media_type === "tv" ||
      Boolean(pick.first_air_date || (!pick.title && pick.name));
    showToast(`Tonight's pick: ${pick.title || pick.name}`, { type: "success" });
    navigate(`/movie/${pick.id}${isTv ? "?type=tv" : ""}`);
  };

  return (
    <div className="favorites-page">
      <div className="favorites-header">
        <div>
          <h1 className="favorites-title">My Smart Watchlist</h1>
          <p className="favorites-subtitle">
            Track what you have watched, filter your queue, and pick tonight's feature.
          </p>
        </div>

        {totalCount > 0 && (
          <button
            type="button"
            className="btn-primary"
            onClick={handlePickTonight}
          >
            🎲 Pick Tonight's Watch
          </button>
        )}
      </div>

      {totalCount > 0 && (
        <div className="binge-stats-bar">
          <div className="binge-stat-card">
            <span className="binge-stat-icon">
              <ClockIcon size={20} />
            </span>
            <div className="binge-stat-info">
              <span className="binge-stat-value">
                {hours}h {mins}m
              </span>
              <span className="binge-stat-label">Total Binge Time</span>
            </div>
          </div>

          <div className="binge-stat-card">
            <span className="binge-stat-icon">
              <StarIcon size={20} color="#e5a916" />
            </span>
            <div className="binge-stat-info">
              <span className="binge-stat-value">{avgRating} / 10</span>
              <span className="binge-stat-label">Average Score</span>
            </div>
          </div>

          <div className="binge-stat-card">
            <span className="binge-stat-icon">
              <FilmIcon size={20} />
            </span>
            <div className="binge-stat-info">
              <span className="binge-stat-value">{totalCount} Titles</span>
              <span className="binge-stat-label">Queue Length</span>
            </div>
          </div>

          <div className="binge-stat-card">
            <span className="binge-stat-icon">
              <CheckIcon size={20} color="#46d369" />
            </span>
            <div className="binge-stat-info">
              <span className="binge-stat-value">
                {watchedCount} / {totalCount} ({completionPct}%)
              </span>
              <span className="binge-stat-label">Watched Progress</span>
            </div>
          </div>
        </div>
      )}

      {totalCount > 0 && (
        <div className="watchlist-controls">
          <div className="watchlist-tabs">
            <button
              type="button"
              className={`watchlist-tab ${statusFilter === "all" ? "active" : ""}`}
              onClick={() => setStatusFilter("all")}
            >
              All ({totalCount})
            </button>
            <button
              type="button"
              className={`watchlist-tab ${statusFilter === "unwatched" ? "active" : ""}`}
              onClick={() => setStatusFilter("unwatched")}
            >
              To Watch ({totalCount - watchedCount})
            </button>
            <button
              type="button"
              className={`watchlist-tab ${statusFilter === "watched" ? "active" : ""}`}
              onClick={() => setStatusFilter("watched")}
            >
              Watched ({watchedCount})
            </button>
          </div>

          <div className="watchlist-selects">
            <select
              aria-label="Filter by media type"
              className="providers-region-select"
              value={mediaFilter}
              onChange={(e) => setMediaFilter(e.target.value)}
            >
              <option value="all">Movies & TV</option>
              <option value="movie">Movies Only</option>
              <option value="tv">TV Shows Only</option>
            </select>

            <select
              aria-label="Sort watchlist"
              className="providers-region-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="added">Recently Added</option>
              <option value="rating">Highest Rated</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>
        </div>
      )}

      {totalCount === 0 ? (
        <div className="empty-state">
          <h3>Your list is empty</h3>
          <p>
            Explore popular and trending titles to build your personal watchlist.
          </p>
          <Link to="/" className="btn-primary">
            Browse Movies
          </Link>
        </div>
      ) : filteredList.length === 0 ? (
        <div className="empty-state">
          <h3>No matching titles</h3>
          <p>Try switching your watched or media filter above.</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setStatusFilter("all");
              setMediaFilter("all");
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid">
          {filteredList.map((movie) => (
            <div key={movie.id} className="watchlist-card-wrap">
              <MovieCard
                movie={movie}
                isFav={true}
                onFavToggle={() => onRemoveFavorite(movie.id)}
              />
              {onToggleWatched && (
                <button
                  type="button"
                  className={`watched-pill-btn ${movie.watched ? "is-watched" : ""}`}
                  onClick={() => onToggleWatched(movie.id)}
                >
                  <CheckIcon size={13} />
                  <span>{movie.watched ? "Watched" : "Mark Watched"}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Favorites;
