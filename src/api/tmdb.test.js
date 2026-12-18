import {
  getTrending,
  getPopular,
  searchMovies,
  discoverMovies,
} from "./tmdb";

describe("TMDB proxy API client", () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => "application/json" },
      json: async () => ({ results: [] }),
    });
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  test("calls backend /api/tmdb routes without exposing any API key", async () => {
    await getTrending();
    await getPopular(3);
    await searchMovies("dune part 2", 2);
    await discoverMovies({ genreId: "28", sortBy: "vote_average.desc", year: "2024", page: 4 });

    expect(global.fetch).toHaveBeenCalledTimes(4);
    const urls = global.fetch.mock.calls.map((call) => call[0]);

    expect(urls[0]).toBe("/api/tmdb/trending/movie");
    expect(urls[1]).toBe("/api/tmdb/movie/popular?page=3");
    expect(urls[2]).toBe("/api/tmdb/search?query=dune%20part%202&page=2");
    expect(urls[3]).toContain("/api/tmdb/discover/movie?");
    expect(urls[3]).toContain("genreId=28");
    expect(urls[3]).toContain("year=2024");
    expect(urls[3]).toContain("page=4");

    urls.forEach((url) => {
      expect(url).not.toContain("api_key=");
    });
  });
});
