process.env.JWT_SECRET = "test-jwt-secret-key";
process.env.TMDB_API_KEY = "test-tmdb-key";
process.env.NODE_ENV = "test";

const request = require("supertest");
const handler = require("../../api/index");

describe("Vercel api/index.js rewrite handler", () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ page: 2, results: [{ id: 1, title: "Dune" }] }),
    });
  });

  test("restores /api/health from __path rewrite", async () => {
    const res = await request(handler).get("/api/index?__path=health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  test("restores /api/tmdb/search and preserves query params", async () => {
    const res = await request(handler).get(
      "/api/index?__path=tmdb/search&query=dune&page=2"
    );
    expect(res.status).toBe(200);
    expect(res.body.results[0].title).toBe("Dune");
    expect(global.fetch.mock.calls[0][0]).toContain("query=dune");
    expect(global.fetch.mock.calls[0][0]).toContain("page=2");
  });
});
