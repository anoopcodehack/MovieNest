process.env.JWT_SECRET = "test-jwt-secret-key";
process.env.NODE_ENV = "test";

const request = require("supertest");
const { signAuthToken } = require("../src/middleware/auth");

jest.mock("../src/lib/prisma", () => ({
  favorite: {
    findMany: jest.fn(),
    upsert: jest.fn(),
    deleteMany: jest.fn(),
  },
  $transaction: jest.fn(),
}));

const prisma = require("../src/lib/prisma");
const createApp = require("../src/app");

describe("Favorites API", () => {
  const app = createApp();
  const token = signAuthToken({ id: "user_1", email: "anoop@example.com" });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("rejects unauthenticated requests", async () => {
    const res = await request(app).get("/api/favorites");
    expect(res.status).toBe(401);
  });

  test("GET /api/favorites returns normalized TMDB-compatible items", async () => {
    prisma.favorite.findMany.mockResolvedValue([
      {
        tmdbId: 27205,
        mediaType: "movie",
        title: "Inception",
        posterPath: "/inception.jpg",
        backdropPath: "/bg.jpg",
        releaseDate: "2010-07-16",
        voteAverage: 8.4,
        runtime: 148,
        overview: "Dream heist",
      },
      {
        tmdbId: 1396,
        mediaType: "tv",
        title: "Breaking Bad",
        posterPath: "/bb.jpg",
        backdropPath: null,
        releaseDate: "2008-01-20",
        voteAverage: 8.9,
        runtime: null,
        overview: null,
      },
    ]);

    const res = await request(app)
      .get("/api/favorites")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.favorites).toHaveLength(2);
    expect(res.body.favorites[0]).toMatchObject({
      id: 27205,
      title: "Inception",
      release_date: "2010-07-16",
      media_type: "movie",
    });
    expect(res.body.favorites[1]).toMatchObject({
      id: 1396,
      name: "Breaking Bad",
      first_air_date: "2008-01-20",
      media_type: "tv",
    });
  });

  test("POST /api/favorites upserts item", async () => {
    prisma.favorite.upsert.mockResolvedValue({
      tmdbId: 27205,
      mediaType: "movie",
      title: "Inception",
      posterPath: "/inception.jpg",
      backdropPath: null,
      releaseDate: "2010-07-16",
      voteAverage: 8.4,
      runtime: 148,
      overview: null,
    });

    const res = await request(app)
      .post("/api/favorites")
      .set("Authorization", `Bearer ${token}`)
      .send({ id: 27205, title: "Inception", vote_average: 8.4 });

    expect(res.status).toBe(201);
    expect(res.body.favorite.id).toBe(27205);
    expect(prisma.favorite.upsert).toHaveBeenCalledTimes(1);
  });

  test("POST /api/favorites/sync merges guest items and returns list", async () => {
    prisma.$transaction.mockResolvedValue([]);
    prisma.favorite.findMany.mockResolvedValue([
      {
        tmdbId: 101,
        mediaType: "movie",
        title: "Test Movie",
        posterPath: null,
        backdropPath: null,
        releaseDate: null,
        voteAverage: 7.5,
        runtime: null,
        overview: null,
      },
    ]);

    const res = await request(app)
      .post("/api/favorites/sync")
      .set("Authorization", `Bearer ${token}`)
      .send({ items: [{ id: 101, title: "Test Movie", vote_average: 7.5 }] });

    expect(res.status).toBe(200);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(res.body.favorites).toHaveLength(1);
  });

  test("DELETE /api/favorites/:tmdbId deletes matching item", async () => {
    prisma.favorite.deleteMany.mockResolvedValue({ count: 1 });

    const res = await request(app)
      .delete("/api/favorites/27205?mediaType=movie")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(prisma.favorite.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user_1", tmdbId: 27205, mediaType: "movie" },
    });
  });
});
