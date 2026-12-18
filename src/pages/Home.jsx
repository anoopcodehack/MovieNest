import { useEffect, useState, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  getTrending,
  getPopular,
  getTopRated,
  getUpcoming,
  searchMovies,
  discoverMovies,
  getMovieVideos,
} from "../api/tmdb";
import MovieRow from "../components/MovieRow";
import MovieSlider from "../components/MovieSlider";
import Top10Row from "../components/Top10Row";
import HeroBanner from "../components/HeroBanner";
import MovieCard from "../components/MovieCard";
import TrailerModal from "../components/TrailerModal";
import { SkeletonHero, SkeletonRow, SkeletonSpinner } from "../components/Loader";
import { CloseIcon } from "../components/Icons";
import { getRecentlyViewed, clearRecentlyViewed } from "../utils/recentlyViewed";

const QUICK_GENRES = [
  { id: "", label: "All Spotlight" },
  { id: "28", label: "Action" },
  { id: "878", label: "Sci-Fi" },
  { id: "53", label: "Thriller" },
  { id: "35", label: "Comedy" },
  { id: "27", label: "Horror" },
  { id: "16", label: "Animation" },
  { id: "18", label: "Drama" },
];

function Home({ favorites = [], onAddFavorite, onRemoveFavorite }) {
  const [trending, setTrending] = useState([]);
  const [popular, setPopular] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [recentTitles, setRecentTitles] = useState(() => getRecentlyViewed());
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [selectedQuickGenre, setSelectedQuickGenre] = useState("");
  const [genreMovies, setGenreMovies] = useState([]);
  const [genreLoading, setGenreLoading] = useState(false);

  const [popularPage, setPopularPage] = useState(1);
  const [popularLoading, setPopularLoading] = useState(false);
  const [popularHasMore, setPopularHasMore] = useState(true);

  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";

  // Trailer Modal State
  const [trailerData, setTrailerData] = useState({
    isOpen: false,
    videoKey: null,
    title: "",
    movieId: null,
    isTv: false,
  });

  const fetchInitialCatalog = useCallback(() => {
    setLoadingInitial(true);
    setLoadError("");

    return Promise.allSettled([
      getTrending(),
      getPopular(1),
      getTopRated(),
      getUpcoming(),
    ]);
  }, []);

  useEffect(() => {
    let isMounted = true;

    fetchInitialCatalog().then(
      ([trendingRes, popularRes, topRatedRes, upcomingRes]) => {
        if (!isMounted) return;

        const anySuccess = [
          trendingRes,
          popularRes,
          topRatedRes,
          upcomingRes,
        ].some((r) => r.status === "fulfilled");

        if (trendingRes.status === "fulfilled") {
          setTrending(trendingRes.value.results || []);
        }
        if (popularRes.status === "fulfilled") {
          setPopular(popularRes.value.results || []);
          setPopularPage(2);
        }
        if (topRatedRes.status === "fulfilled") {
          setTopRated(topRatedRes.value.results || []);
        }
        if (upcomingRes.status === "fulfilled") {
          setUpcoming(upcomingRes.value.results || []);
        }

        if (!anySuccess) {
          const reason =
            trendingRes.reason?.message ||
            popularRes.reason?.message ||
            "Unable to load catalog. Ensure the backend API server is running and TMDB_API_KEY is configured.";
          setLoadError(reason);
        }

        setLoadingInitial(false);
      }
    );

    return () => {
      isMounted = false;
    };
  }, [fetchInitialCatalog]);

  // Quick Genre Pill discovery
  useEffect(() => {
    if (!selectedQuickGenre) {
      setGenreMovies([]);
      setGenreLoading(false);
      return;
    }

    let isMounted = true;
    setGenreLoading(true);

    discoverMovies({ genreId: selectedQuickGenre, sortBy: "popularity.desc", page: 1 })
      .then((data) => {
        if (isMounted) {
          setGenreMovies(data.results || []);
          setGenreLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setGenreLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedQuickGenre]);

  useEffect(() => {
    if (!query.trim()) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    let isMounted = true;
    setSearchLoading(true);

    searchMovies(query)
      .then((data) => {
        if (!isMounted) return;
        setSearchResults(data.results || []);
        setSearchLoading(false);
      })
      .catch((err) => {
        console.error("Search error:", err);
        if (isMounted) {
          setSearchResults([]);
          setSearchLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [query]);

  const loadMorePopular = useCallback(async () => {
    if (popularLoading || !popularHasMore || query) return;

    setPopularLoading(true);
    try {
      const data = await getPopular(popularPage);
      if (!data.results || data.results.length === 0) {
        setPopularHasMore(false);
      } else {
        setPopular((prev) => [...prev, ...data.results]);
        setPopularPage((prev) => prev + 1);
      }
    } catch (err) {
      console.error("Popular fetch error:", err);
    } finally {
      setPopularLoading(false);
    }
  }, [popularLoading, popularHasMore, popularPage, query]);

  useEffect(() => {
    const handleScroll = () => {
      if (
        window.innerHeight + window.scrollY >=
        document.body.offsetHeight - 400
      ) {
        loadMorePopular();
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [loadMorePopular]);

  const handleFavToggle = (movie) => {
    const isFav = favorites.some((f) => f.id === movie.id);
    if (isFav) {
      onRemoveFavorite(movie.id);
    } else {
      onAddFavorite(movie);
    }
  };

  const handleClearSearch = () => {
    setSearchParams({});
  };

  const handlePlayTrailer = async (movie) => {
    try {
      const res = await getMovieVideos(movie.id);
      const videos = res.results || [];
      const trailer =
        videos.find((v) => v.type === "Trailer" && v.site === "YouTube") ||
        videos.find((v) => v.site === "YouTube");

      setTrailerData({
        isOpen: true,
        videoKey: trailer ? trailer.key : null,
        title: movie.title || movie.name || "Movie",
        movieId: movie.id,
        isTv: Boolean(movie.first_air_date || movie.name),
      });
    } catch (err) {
      console.error("Error fetching trailer:", err);
      setTrailerData({
        isOpen: true,
        videoKey: null,
        title: movie.title || movie.name || "Movie",
        movieId: movie.id,
        isTv: Boolean(movie.first_air_date || movie.name),
      });
    }
  };

  const closeTrailer = () => {
    setTrailerData({ isOpen: false, videoKey: null, title: "", movieId: null, isTv: false });
  };

  if (query.trim()) {
    return (
      <main className="search-results-section">
        <div className="search-results-header">
          <div>
            <h1 className="search-results-title">
              Results for "{query}"
            </h1>
            <p className="search-results-count">
              {searchResults.length} {searchResults.length === 1 ? "title" : "titles"}
            </p>
          </div>

          <button
            type="button"
            className="search-clear-btn"
            onClick={handleClearSearch}
          >
            <CloseIcon size={14} />
            <span>Clear</span>
          </button>
        </div>

        {searchLoading ? (
          <SkeletonSpinner text={`Searching for "${query}"...`} />
        ) : searchResults.length === 0 ? (
          <div className="empty-state">
            <h3>No results found</h3>
            <p>Your search for "{query}" did not match any titles.</p>
            <button
              type="button"
              className="btn-primary"
              onClick={handleClearSearch}
            >
              Back to Browse
            </button>
          </div>
        ) : (
          <div className="grid">
            {searchResults.map((movie) => {
              const isFavorite = favorites.some((f) => f.id === movie.id);
              return (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  isFav={isFavorite}
                  onFavToggle={handleFavToggle}
                  onPlayTrailer={handlePlayTrailer}
                />
              );
            })}
          </div>
        )}

        <TrailerModal
          isOpen={trailerData.isOpen}
          onClose={closeTrailer}
          videoKey={trailerData.videoKey}
          title={trailerData.title}
          movieId={trailerData.movieId}
          isTv={trailerData.isTv}
        />
      </main>
    );
  }

  if (loadingInitial) {
    return (
      <main>
        <SkeletonHero />
        <SkeletonRow count={6} />
        <SkeletonRow count={6} />
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="empty-state" style={{ minHeight: "65vh" }}>
        <h3>Catalog Unavailable</h3>
        <p>{loadError}</p>
        <button
          type="button"
          className="btn-primary"
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </main>
    );
  }

  const featuredList = trending.length > 0 ? trending : popular;
  const activeGenreObj = QUICK_GENRES.find((g) => g.id === selectedQuickGenre);

  return (
    <main>
      <HeroBanner
        movies={featuredList}
        favorites={favorites}
        onFavToggle={handleFavToggle}
        onPlayTrailer={handlePlayTrailer}
      />

      {/* Quick Vibe / Genre Bar */}
      <div className="quick-genre-bar">
        <div className="quick-genre-pills">
          {QUICK_GENRES.map((g) => (
            <button
              key={g.id || "all"}
              type="button"
              className={`quick-genre-pill ${selectedQuickGenre === g.id ? "active" : ""}`}
              onClick={() => setSelectedQuickGenre(g.id)}
            >
              {g.label}
            </button>
          ))}
        </div>
        <Link to="/roulette" className="quick-roulette-cta">
          🎲 Mood Roulette
        </Link>
      </div>

      {/* Selected Quick Genre Row */}
      {selectedQuickGenre && (
        <div className="quick-genre-results">
          {genreLoading ? (
            <SkeletonRow count={6} />
          ) : (
            <MovieRow
              title={`Top ${activeGenreObj?.label || ""} Picks`}
              movies={genreMovies}
              favorites={favorites}
              onFavToggle={handleFavToggle}
              onPlayTrailer={handlePlayTrailer}
            />
          )}
        </div>
      )}

      {/* Recently Viewed History */}
      {recentTitles.length > 0 && (
        <div className="recent-section">
          <div className="recent-clear-wrap">
            <button
              type="button"
              className="recent-clear-btn"
              onClick={() => setRecentTitles(clearRecentlyViewed())}
            >
              Clear History
            </button>
          </div>
          <MovieRow
            title="Recently Viewed"
            movies={recentTitles}
            favorites={favorites}
            onFavToggle={handleFavToggle}
            onPlayTrailer={handlePlayTrailer}
          />
        </div>
      )}

      {/* Top 10 Ranked Today */}
      <Top10Row
        title="Movies Today"
        movies={trending}
        favorites={favorites}
        onFavToggle={handleFavToggle}
        onPlayTrailer={handlePlayTrailer}
      />

      <div id="trending">
        <MovieSlider
          title="Trending Now"
          movies={trending}
          favorites={favorites}
          onFavToggle={handleFavToggle}
          onPlayTrailer={handlePlayTrailer}
        />
      </div>

      <div id="top-rated">
        <MovieRow
          title="Top Rated"
          movies={topRated}
          favorites={favorites}
          onFavToggle={handleFavToggle}
          onPlayTrailer={handlePlayTrailer}
        />
      </div>

      <div id="popular">
        <MovieRow
          title="Popular on MovieNest"
          movies={popular}
          favorites={favorites}
          onFavToggle={handleFavToggle}
          onPlayTrailer={handlePlayTrailer}
        />
        {popularLoading && (
          <SkeletonSpinner text="Loading more titles..." />
        )}
      </div>

      <div id="upcoming">
        <MovieRow
          title="Upcoming Releases"
          movies={upcoming}
          favorites={favorites}
          onFavToggle={handleFavToggle}
          onPlayTrailer={handlePlayTrailer}
        />
      </div>

      <TrailerModal
        isOpen={trailerData.isOpen}
        onClose={closeTrailer}
        videoKey={trailerData.videoKey}
        title={trailerData.title}
        movieId={trailerData.movieId}
        isTv={trailerData.isTv}
      />
    </main>
  );
}

export default Home;
