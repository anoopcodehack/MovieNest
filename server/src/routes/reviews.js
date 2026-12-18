const express = require("express");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const reviewSchema = z.object({
  tmdbId: z.coerce.number().int().positive(),
  mediaType: z.enum(["movie", "tv"]).default("movie"),
  rating: z.coerce.number().int().min(1, "Rating must be 1 to 10").max(10),
  comment: z
    .string()
    .trim()
    .min(3, "Review must be at least 3 characters")
    .max(1000, "Review must be under 1000 characters"),
});

function serializeReview(row) {
  return {
    id: row.id,
    tmdbId: row.tmdbId,
    mediaType: row.mediaType,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    user: row.user
      ? { id: row.user.id, name: row.user.name }
      : { id: row.userId, name: "MovieNest Member" },
  };
}

router.get("/:mediaType/:tmdbId", async (req, res, next) => {
  try {
    const mediaType = req.params.mediaType;
    if (mediaType !== "movie" && mediaType !== "tv") {
      return res.status(400).json({ error: "Invalid mediaType" });
    }
    const tmdbId = Number(req.params.tmdbId);
    if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
      return res.status(400).json({ error: "Invalid tmdbId" });
    }

    const rows = await prisma.review.findMany({
      where: { tmdbId, mediaType },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { updatedAt: "desc" },
    });

    const total = rows.length;
    const avgRating = total
      ? Number(
          (rows.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1)
        )
      : null;

    return res.json({
      reviews: rows.map(serializeReview),
      stats: { total, avgRating },
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const { tmdbId, mediaType, rating, comment } = parsed.data;
    const saved = await prisma.review.upsert({
      where: {
        userId_tmdbId_mediaType: {
          userId: req.user.id,
          tmdbId,
          mediaType,
        },
      },
      update: { rating, comment },
      create: {
        userId: req.user.id,
        tmdbId,
        mediaType,
        rating,
        comment,
      },
      include: { user: { select: { id: true, name: true } } },
    });

    return res.status(201).json({ review: serializeReview(saved) });
  } catch (err) {
    return next(err);
  }
});

router.delete("/:mediaType/:tmdbId", requireAuth, async (req, res, next) => {
  try {
    const mediaType = req.params.mediaType;
    if (mediaType !== "movie" && mediaType !== "tv") {
      return res.status(400).json({ error: "Invalid mediaType" });
    }
    const tmdbId = Number(req.params.tmdbId);
    if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
      return res.status(400).json({ error: "Invalid tmdbId" });
    }

    await prisma.review.deleteMany({
      where: { userId: req.user.id, tmdbId, mediaType },
    });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
