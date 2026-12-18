process.env.JWT_SECRET = "test-jwt-secret-key";
process.env.NODE_ENV = "test";

const request = require("supertest");
const bcrypt = require("bcryptjs");

jest.mock("../src/lib/prisma", () => ({
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  favorite: {
    findMany: jest.fn(),
    upsert: jest.fn(),
    deleteMany: jest.fn(),
  },
  $transaction: jest.fn(),
}));

const prisma = require("../src/lib/prisma");
const createApp = require("../src/app");

describe("Auth & Health API", () => {
  const app = createApp();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("GET /api/health returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  test("POST /api/auth/register creates user and sets httpOnly cookie", async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: "user_1",
      name: "Anoop",
      email: "anoop@example.com",
      passwordHash: "hashed",
    });

    const res = await request(app).post("/api/auth/register").send({
      name: "Anoop",
      email: "Anoop@Example.com",
      password: "password123",
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: "user_1",
      name: "Anoop",
      email: "anoop@example.com",
    });
    expect(res.headers["set-cookie"]).toBeDefined();
    expect(res.headers["set-cookie"][0]).toContain("movienest_token=");
    expect(res.headers["set-cookie"][0]).toContain("HttpOnly");
  });

  test("POST /api/auth/register returns 409 for duplicate email", async () => {
    prisma.user.findUnique.mockResolvedValue({ id: "user_1", email: "anoop@example.com" });

    const res = await request(app).post("/api/auth/register").send({
      name: "Anoop",
      email: "anoop@example.com",
      password: "password123",
    });

    expect(res.status).toBe(409);
  });

  test("POST /api/auth/login validates password and sets cookie", async () => {
    const passwordHash = await bcrypt.hash("secret123", 10);
    prisma.user.findUnique.mockResolvedValue({
      id: "user_1",
      name: "Anoop",
      email: "anoop@example.com",
      passwordHash,
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "anoop@example.com",
      password: "secret123",
    });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("anoop@example.com");
    expect(res.headers["set-cookie"][0]).toContain("movienest_token=");

    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Cookie", res.headers["set-cookie"]);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.id).toBe("user_1");
  });

  test("POST /api/auth/login returns 404 USER_NOT_FOUND for unregistered email", async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    const res = await request(app).post("/api/auth/login").send({
      email: "newuser@example.com",
      password: "secret123",
    });

    expect(res.status).toBe(404);
    expect(res.body.code).toBe("USER_NOT_FOUND");
  });

  test("POST /api/auth/login rejects invalid password", async () => {
    const passwordHash = await bcrypt.hash("secret123", 10);
    prisma.user.findUnique.mockResolvedValue({
      id: "user_1",
      name: "Anoop",
      email: "anoop@example.com",
      passwordHash,
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "anoop@example.com",
      password: "wrong-password",
    });

    expect(res.status).toBe(401);
  });

  test("GET /api/auth/me requires authentication", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });
});
