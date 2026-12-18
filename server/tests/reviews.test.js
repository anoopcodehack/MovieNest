process.env.JWT_SECRET = "test-jwt-secret-key";
process.env.NODE_ENV = "test";

const request = require("supertest");
const { signAuthToken } = require("../src/middleware/auth");

jest.mock("../src/lib/prisma", () => ({
  review: {
    findMany: jest.fn(),
    upsert: jest.fn(),
    deleteMany: jest.fn(),
  },
}));

const prisma = require("../src/lib/prisma");
const createApp = require("../src/app");

describe("Reviews API", () => {
  const app = createApp();
  const token = signAuthToken({ id: "user_1", email: "anoop@example.com" });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("GET /api/reviews/:mediaType/:tmdbId returns reviews and average stats", async () => {
    prisma.review.findMany.mockResolvedValue([
      {
        id: "r1",
        tmdbId: 27205,
        mediaType: "movie",
        rating: 9,
        comment: "Mind-bending heist classic.",
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
        user: { id: "user_1", name: "Anoop" },
      },
      {
        id: "r2",
        tmdbId: 27205,
        mediaType: "movie",
        rating: 7,
        comment: "Great score by Hans Zimmer.",
        createdAt: new Date("2026-01-02"),
        updatedAt: new Date("2026-01-02"),
        user: { id: "user_2", name: "Sam" },
      },
    ]);

    const res = await request(app).get("/api/reviews/movie/27205");
    expect(res.status).toBe(200);
    expect(res.body.stats).toEqual({ total: 2, avgRating: 8 });
    expect(res.body.reviews).toHaveLength(2);
  });

  test("POST /api/reviews requires auth and upserts valid review", async () => {
    const unauth = await request(app).post("/api/reviews").send({
      tmdbId: 27205,
      mediaType: "movie",
      rating: 9,
      comment: "Great film",
    });
    expect(unauth.status).toBe(401);

    prisma.review.upsert.mockResolvedValue({
      id: "r1",
      tmdbId: 27205,
      mediaType: "movie",
      rating: 9,
      comment: "Great film!",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
      user: { id: "user_1", name: "Anoop" },
    });

    const res = await request(app)
      .post("/api/reviews")
      .set("Authorization", `Bearer ${token}`)
      .send({
        tmdbId: 27205,
        mediaType: "movie",
        rating: 9,
        comment: "Great film!",
      });

    expect(res.status).toBe(201);
    expect(res.body.review.rating).toBe(9);
  });

  test("DELETE /api/reviews/:mediaType/:tmdbId removes user review", async () => {
    prisma.review.deleteMany.mockResolvedValue({ count: 1 });

    const res = await request(app)
      .delete("/api/reviews/movie/27205")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(prisma.review.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user_1", tmdbId: 27205, mediaType: "movie" },
    });
  });
});
