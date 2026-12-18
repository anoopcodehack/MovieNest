const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/auth");
const favoritesRoutes = require("./routes/favorites");
const tmdbRoutes = require("./routes/tmdb");
const reviewsRoutes = require("./routes/reviews");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

function getAllowedOrigins() {
  const origins = new Set(["http://localhost:3000"]);
  if (process.env.CLIENT_ORIGIN) {
    process.env.CLIENT_ORIGIN.split(",")
      .map((o) => o.trim())
      .filter(Boolean)
      .forEach((o) => origins.add(o));
  }
  if (process.env.VERCEL_URL) {
    origins.add(`https://${process.env.VERCEL_URL}`);
  }
  return origins;
}

function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  const allowedOrigins = getAllowedOrigins();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin) || origin.endsWith(".vercel.app")) {
          return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  if (process.env.NODE_ENV !== "test") {
    const apiLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Too many requests, please try again later." },
    });

    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 30,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Too many authentication attempts, please try again later." },
    });

    app.use("/api", apiLimiter);
    app.use("/api/auth", authLimiter);
  }

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/favorites", favoritesRoutes);
  app.use("/api/tmdb", tmdbRoutes);
  app.use("/api/reviews", reviewsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
