import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { PlayIcon, PlusIcon, CheckIcon, StarIcon, InfoIcon } from "./Icons";

function HeroBanner({
  movie,
  movies = [],
  favorites = [],
  isFav,
  onFavToggle,
  onPlayTrailer,
}) {
  const spotlightList = useMemo(() => {
    if (movies && movies.length > 0) return movies.slice(0, 5);
    return movie ? [movie] : [];
  }, [movies, movie]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (activeIndex >= spotlightList.length) {
      setActiveIndex(0);
    }
  }, [spotlightList.length, activeIndex]);

  useEffect(() => {
    if (spotlightList.length <= 1 || isPaused) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % spotlightList.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [spotlightList.length, isPaused]);

  const activeMovie = spotlightList[activeIndex] || movie;
  if (!activeMovie) return null;

  const title = activeMovie.title || activeMovie.name || "Featured Title";
  const releaseDate = activeMovie.release_date || activeMovie.first_air_date || "";
  const year = releaseDate ? releaseDate.slice(0, 4) : "2025";
  const rating = activeMovie.vote_average
    ? Number(activeMovie.vote_average).toFixed(1)
    : "N/A";
  const isTv = Boolean(activeMovie.first_air_date || activeMovie.name);
  const detailLink = `/movie/${activeMovie.id}${isTv ? "?type=tv" : ""}`;
  const activeIsFav =
    favorites.length > 0
      ? favorites.some((f) => f.id === activeMovie.id)
      : Boolean(isFav);

  const backdrop = activeMovie.backdrop_path
    ? `https://image.tmdb.org/t/p/original${activeMovie.backdrop_path}`
    : activeMovie.poster_path
    ? `https://image.tmdb.org/t/p/original${activeMovie.poster_path}`
    : "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1600&q=80";

  return (
    <div
      className="hero-banner"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="hero-backdrop-container" key={activeMovie.id}>
        <img src={backdrop} alt={title} className="hero-backdrop-img" />
        <div className="hero-gradient-overlay" />
      </div>

      <div className="hero-content">
        <div className="hero-tag">
          <span className="hero-tag-badge">TOP {activeIndex + 1}</span>
          <span className="hero-tag-text">
            {isTv ? "Trending TV Series Today" : "Trending Movie Spotlight"}
          </span>
        </div>

        <Link to={detailLink} style={{ color: "inherit" }}>
          <h1 className="hero-title">{title}</h1>
        </Link>

        <div className="hero-meta">
          <span className="hero-rating">
            <StarIcon size={15} color="#e5a916" />
            <strong>{rating}</strong>
          </span>
          <span className="hero-meta-divider">•</span>
          <span>{year}</span>
          <span className="hero-meta-divider">•</span>
          <span className="hero-quality-badge">{isTv ? "TV-MA" : "4K HDR"}</span>
        </div>

        <p className="hero-overview">
          {activeMovie.overview ||
            "Stream trending releases and discover award-winning titles on MovieNest."}
        </p>

        <div className="hero-actions">
          {onPlayTrailer && (
            <button
              type="button"
              className="hero-btn-play"
              onClick={() => onPlayTrailer(activeMovie)}
              title="Watch Trailer"
            >
              <PlayIcon size={20} />
              <span>Watch Trailer</span>
            </button>
          )}

          <Link
            to={detailLink}
            className="hero-btn-info"
            title="Full details, streaming providers & reviews"
          >
            <InfoIcon size={19} />
            <span>More Info</span>
          </Link>

          <button
            type="button"
            className="hero-btn-list"
            onClick={() => onFavToggle(activeMovie)}
            title={activeIsFav ? "In My List" : "Add to My List"}
          >
            {activeIsFav ? (
              <>
                <CheckIcon size={20} />
                <span>In My List</span>
              </>
            ) : (
              <>
                <PlusIcon size={20} />
                <span>My List</span>
              </>
            )}
          </button>
        </div>

        {spotlightList.length > 1 && (
          <div className="hero-carousel-dots" aria-label="Spotlight titles">
            {spotlightList.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`hero-dot ${idx === activeIndex ? "active" : ""}`}
                onClick={() => setActiveIndex(idx)}
                aria-label={`Show spotlight ${idx + 1}: ${item.title || item.name}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default HeroBanner;
