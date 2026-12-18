const express = require("express");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const favoriteItemSchema = z.object({
  id: z.coerce.number().int().positive(),
  media_type: z.enum(["movie", "tv"]).optional(),
  title: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1).optional(),
  poster_path: z.string().nullable().optional(),
  backdrop_path: z.string().nullable().optional(),
  release_date: z.string().nullable().optional(),
  first_air_date: z.string().nullable().optional(),
  vote_average: z.coerce.number().nullable().optional(),
  runtime: z.coerce.number().int().positive().nullable().optional(),
  overview: z.string().nullable().optional(),
  watched: z.boolean().optional(),
});

const syncSchema = z.object({
  items: z.array(favoriteItemSchema).max(200),
});

function toDbFavorite(userId, item) {
  const isTv =
    item.media_type === "tv" ||
    Boolean(!item.media_type && (item.first_air_date || (!item.title && item.name)));
  const mediaType = isTv ? "tv" : "movie";

  return {
    userId,
    tmdbId: item.id,
    mediaType,
    title: item.title || item.name || "Untitled",
    posterPath: item.poster_path ?? null,
    backdropPath: item.backdrop_path ?? null,
    releaseDate: item.release_date || item.first_air_date || null,
    voteAverage: item.vote_average != null ? Number(item.vote_average) : null,
    runtime: item.runtime != null ? Number(item.runtime) : null,
    overview: item.overview ?? null,
    watched: Boolean(item.watched),
  };
}

function toClientFavorite(row) {
  const base = {
    id: row.tmdbId,
    media_type: row.mediaType,
    poster_path: row.posterPath,
    backdrop_path: row.backdropPath,
    vote_average: row.voteAverage,
    runtime: row.runtime,
    overview: row.overview,
    watched: Boolean(row.watched),
  };

  if (row.mediaType === "tv") {
    return {
      ...base,
      name: row.title,
      first_air_date: row.releaseDate,
    };
  }

  return {
    ...base,
    title: row.title,
    release_date: row.releaseDate,
  };
}

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const rows = await prisma.favorite.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ favorites: rows.map(toClientFavorite) });
  } catch (err) {
    return next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = favoriteItemSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const data = toDbFavorite(req.user.id, parsed.data);
    const saved = await prisma.favorite.upsert({
      where: {
        userId_tmdbId_mediaType: {
          userId: data.userId,
          tmdbId: data.tmdbId,
          mediaType: data.mediaType,
        },
      },
      update: {
        title: data.title,
        posterPath: data.posterPath,
        backdropPath: data.backdropPath,
        releaseDate: data.releaseDate,
        voteAverage: data.voteAverage,
        runtime: data.runtime,
        overview: data.overview,
        watched: data.watched,
      },
      create: data,
    });

    return res.status(201).json({ favorite: toClientFavorite(saved) });
  } catch (err) {
    return next(err);
  }
});

router.post("/sync", async (req, res, next) => {
  try {
    const parsed = syncSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const items = parsed.data.items.map((item) => toDbFavorite(req.user.id, item));

    if (items.length > 0) {
      await prisma.$transaction(
        items.map((data) =>
          prisma.favorite.upsert({
            where: {
              userId_tmdbId_mediaType: {
                userId: data.userId,
                tmdbId: data.tmdbId,
                mediaType: data.mediaType,
              },
            },
            update: {
              title: data.title,
              posterPath: data.posterPath,
              backdropPath: data.backdropPath,
              releaseDate: data.releaseDate,
              voteAverage: data.voteAverage,
              runtime: data.runtime,
              overview: data.overview,
            },
            create: data,
          })
        )
      );
    }

    const rows = await prisma.favorite.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ favorites: rows.map(toClientFavorite) });
  } catch (err) {
    return next(err);
  }
});

router.patch("/:tmdbId", async (req, res, next) => {
  try {
    const tmdbId = Number(req.params.tmdbId);
    if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
      return res.status(400).json({ error: "Invalid tmdbId" });
    }
    const watched = Boolean(req.body?.watched);
    const mediaType = req.body?.media_type === "tv" ? "tv" : "movie";

    const updated = await prisma.favorite.updateMany({
      where: { userId: req.user.id, tmdbId, mediaType },
      data: { watched },
    });

    if (updated.count === 0) {
      return res.status(404).json({ error: "Favorite item not found" });
    }

    return res.json({ ok: true, watched });
  } catch (err) {
    return next(err);
  }
});

router.delete("/:tmdbId", async (req, res, next) => {
  try {
    const tmdbId = Number(req.params.tmdbId);
    if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
      return res.status(400).json({ error: "Invalid tmdbId" });
    }

    const mediaType = req.query.mediaType;
    const where = { userId: req.user.id, tmdbId };
    if (mediaType === "movie" || mediaType === "tv") {
      where.mediaType = mediaType;
    }

    await prisma.favorite.deleteMany({ where });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
