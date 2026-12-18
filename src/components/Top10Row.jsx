import MovieCard from "./MovieCard";

function Top10Row({
  title = "Top 10 Today",
  movies = [],
  favorites = [],
  onFavToggle,
  onPlayTrailer,
}) {
  const top10 = movies.slice(0, 10);
  if (!top10.length) return null;

  return (
    <section className="row top10-section">
      <div className="row-header">
        <h2 className="row-title">
          <span className="top10-badge">TOP 10</span> {title}
        </h2>
      </div>

      <div className="top10-track">
        {top10.map((movie, index) => {
          const isFavorite = favorites.some((f) => f.id === movie.id);
          return (
            <div key={movie.id} className="top10-item">
              <span className="top10-rank" aria-hidden="true">
                {index + 1}
              </span>
              <MovieCard
                movie={movie}
                isFav={isFavorite}
                onFavToggle={onFavToggle}
                onPlayTrailer={onPlayTrailer}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default Top10Row;
