process.env.JWT_SECRET = "test-jwt-secret-key";
process.env.TMDB_API_KEY = "super-secret-tmdb-key";
process.env.NODE_ENV = "test";

const request = require("supertest");
const createApp = require("../src/app");
const tmdbRouter = require("../src/routes/tmdb");

describe("TMDB Proxy API", () => {
  const app = createApp();

  beforeEach(() => {
    tmdbRouter._cache.clear();
    global.fetch = jest.fn();
  });

  test("GET /api/tmdb/search proxies query and page with server-side API key and caches response", async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        page: 2,
        total_pages: 5,
        total_results: 90,
        results: [{ id: 27205, title: "Inception" }],
      }),
    });

    const first = await request(app).get("/api/tmdb/search?query=inception&page=2");
    expect(first.status).toBe(200);
    expect(first.body.page).toBe(2);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch.mock.calls[0][0]).toContain("api_key=super-secret-tmdb-key");
    expect(global.fetch.mock.calls[0][0]).toContain("page=2");

    // Second identical request should hit TTL cache
    const second = await request(app).get("/api/tmdb/search?query=inception&page=2");
    expect(second.status).toBe(200);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("GET /api/tmdb/search validates missing query", async () => {
    const res = await request(app).get("/api/tmdb/search?query=");
    expect(res.status).toBe(400);
  });

  test("GET /api/tmdb/discover/movie rejects invalid sortBy", async () => {
    const res = await request(app).get("/api/tmdb/discover/movie?sortBy=evil.param");
    expect(res.status).toBe(400);
  });

  test("GET /api/tmdb/movie/:id validates numeric ID and hides TMDB key on upstream error", async () => {
    const badId = await request(app).get("/api/tmdb/movie/not-a-number");
    expect(badId.status).toBe(400);

    global.fetch.mockResolvedValue({ ok: false, status: 500 });
    const upstreamErr = await request(app).get("/api/tmdb/movie/123");
    expect(upstreamErr.status).toBe(502);
    expect(JSON.stringify(upstreamErr.body)).not.toContain("super-secret-tmdb-key");
  });
});
