const express = require("express");
const { TtlCache } = require("../lib/cache");

const router = express.Router();
const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const tmdbCache = new TtlCache({ ttlMs: 5 * 60 * 1000, maxEntries: 250 });

const ALLOWED_SORT_BY = new Set([
  "popularity.desc",
  "popularity.asc",
  "vote_average.desc",
  "vote_average.asc",
  "primary_release_date.desc",
  "primary_release_date.asc",
  "revenue.desc",
]);

function parsePositiveInt(value, fallback = null) {
  if (value === undefined || value === null || value === "") return fallback;
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

async function fetchFromTmdb(endpoint, params = {}, cacheTtlMs) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    const err = new Error("TMDB_API_KEY is not configured on the server");
    err.status = 500;
    throw err;
  }

  const searchParams = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      searchParams.set(k, String(v));
    }
  }

  const cacheKey = `${endpoint}?${searchParams.toString()}`;
  const cached = tmdbCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  searchParams.set("api_key", apiKey);
  const url = `${TMDB_BASE_URL}${endpoint}?${searchParams.toString()}`;

  const response = await fetch(url);
  if (!response.ok) {
    const err = new Error(`TMDB upstream error (${response.status})`);
    err.status = response.status === 404 ? 404 : 502;
    throw err;
  }

  const data = await response.json();
  tmdbCache.set(cacheKey, data, cacheTtlMs);
  return data;
}

router.get("/trending/movie", async (req, res, next) => {
  try {
    const data = await fetchFromTmdb("/trending/movie/week");
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get("/movie/popular", async (req, res, next) => {
  try {
    const page = parsePositiveInt(req.query.page, 1);
    if (!page || page > 500) {
      return res.status(400).json({ error: "Invalid page parameter" });
    }
    const data = await fetchFromTmdb("/movie/popular", { page });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get("/movie/top-rated", async (req, res, next) => {
  try {
    const data = await fetchFromTmdb("/movie/top_rated");
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get("/movie/upcoming", async (req, res, next) => {
  try {
    const data = await fetchFromTmdb("/movie/upcoming");
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get("/movie/:id", async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid movie ID" });
    }
    const data = await fetchFromTmdb(`/movie/${id}`, {
      append_to_response: "credits,videos,similar,watch/providers",
    });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get("/movie/:id/videos", async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid movie ID" });
    }
    const data = await fetchFromTmdb(`/movie/${id}/videos`);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get("/trending/tv", async (req, res, next) => {
  try {
    const data = await fetchFromTmdb("/trending/tv/week");
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get("/tv/popular", async (req, res, next) => {
  try {
    const page = parsePositiveInt(req.query.page, 1);
    if (!page || page > 500) {
      return res.status(400).json({ error: "Invalid page parameter" });
    }
    const data = await fetchFromTmdb("/tv/popular", { page });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get("/tv/top-rated", async (req, res, next) => {
  try {
    const data = await fetchFromTmdb("/tv/top_rated");
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get("/tv/on-the-air", async (req, res, next) => {
  try {
    const data = await fetchFromTmdb("/tv/on_the_air");
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get("/tv/:id", async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid TV ID" });
    }
    const data = await fetchFromTmdb(`/tv/${id}`, {
      append_to_response: "credits,videos,similar,watch/providers",
    });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get("/tv/:id/videos", async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid TV ID" });
    }
    const data = await fetchFromTmdb(`/tv/${id}/videos`);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get("/person/:id", async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid person ID" });
    }
    const data = await fetchFromTmdb(`/person/${id}`, {
      append_to_response: "movie_credits",
    });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get("/genres", async (req, res, next) => {
  try {
    const data = await fetchFromTmdb("/genre/movie/list", {}, 60 * 60 * 1000);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get("/discover/movie", async (req, res, next) => {
  try {
    const page = parsePositiveInt(req.query.page, 1);
    if (!page || page > 500) {
      return res.status(400).json({ error: "Invalid page parameter" });
    }

    const sortBy = req.query.sortBy || "popularity.desc";
    if (!ALLOWED_SORT_BY.has(sortBy)) {
      return res.status(400).json({ error: "Invalid sortBy parameter" });
    }

    const params = {
      sort_by: sortBy,
      page,
    };

    if (req.query.genreId) {
      if (!/^\d+(,\d+)*$/.test(String(req.query.genreId))) {
        return res.status(400).json({ error: "Invalid genreId parameter" });
      }
      params.with_genres = req.query.genreId;
    }

    if (req.query.year) {
      if (!/^\d{4}$/.test(String(req.query.year))) {
        return res.status(400).json({ error: "Invalid year parameter" });
      }
      params.primary_release_year = req.query.year;
    }

    const data = await fetchFromTmdb("/discover/movie", params);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get("/search", async (req, res, next) => {
  try {
    const query = String(req.query.query || "").trim();
    if (!query) {
      return res.status(400).json({ error: "Search query is required" });
    }

    const page = parsePositiveInt(req.query.page, 1);
    if (!page || page > 500) {
      return res.status(400).json({ error: "Invalid page parameter" });
    }

    const data = await fetchFromTmdb(
      "/search/multi",
      { query, page },
      2 * 60 * 1000
    );
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router._cache = tmdbCache;
module.exports = router;
