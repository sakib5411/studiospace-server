import { Router } from "express";
import { ObjectId } from "mongodb";
import { collections } from "../config/db.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { ApiError, asyncHandler } from "../utils/errors.js";

const router = Router();

function toObjectId(id) {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid studio id.");
  return new ObjectId(id);
}

function numberOr(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** GET /api/studios/:id/availability?date=YYYY-MM-DD */
router.get(
  "/:id/availability",
  asyncHandler(async (req, res) => {
    const id = toObjectId(req.params.id);
    const studio = await collections.studios().findOne({ _id: id });
    if (!studio) throw new ApiError(404, "Studio not found.");

    const date = req.query.date || new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new ApiError(400, "Date must be in YYYY-MM-DD format.");
    }

    const slots = await collections
      .bookings()
      .find(
        { studioId: req.params.id, date, status: { $in: ["Pending", "Confirmed"] } },
        { projection: { startTime: 1, endTime: 1, status: 1, _id: 0 } }
      )
      .sort({ startTime: 1 })
      .toArray();

    res.json({ date, slots });
  })
);

/** GET /api/studios - filtering, search, sorting and featured limit(6). */
router.get(
  "/",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const {
      category,
      q,
      minPrice,
      maxPrice,
      sort = "newest",
      featured,
      limit,
      ownerEmail,
    } = req.query;

    const filter = {};
    if (category && category !== "All") filter.category = category;
    if (ownerEmail) filter.ownerEmail = ownerEmail;
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.hourlyRate = {};
      if (minPrice !== undefined) filter.hourlyRate.$gte = numberOr(minPrice, 0);
      if (maxPrice !== undefined) filter.hourlyRate.$lte = numberOr(maxPrice, Number.MAX_SAFE_INTEGER);
    }
    if (q?.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ title: regex }, { location: regex }, { category: regex }, { overview: regex }];
    }

    const sortOptions = {
      newest: { createdAt: -1 },
      rating: { rating: -1, createdAt: -1 },
      priceAsc: { hourlyRate: 1 },
      priceDesc: { hourlyRate: -1 },
    };

    let cursor = collections.studios().find(filter);
    if (featured === "true") {
      // Featured section: top rated / newest, limited to 6.
      cursor = cursor.sort({ rating: -1, createdAt: -1 }).limit(6);
    } else {
      cursor = cursor.sort(sortOptions[sort] || sortOptions.newest);
      if (limit) cursor = cursor.limit(Math.min(numberOr(limit, 50), 100));
    }

    const studios = await cursor.toArray();
    res.json({ studios });
  })
);

/** GET /api/studios/owner/me - private: listings owned by the signed-in user. */
router.get(
  "/owner/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const studios = await collections
      .studios()
      .find({ ownerEmail: req.user.email })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ studios });
  })
);

/** GET /api/studios/:id/reviews */
router.get(
  "/:id/reviews",
  asyncHandler(async (req, res) => {
    const studio = await collections.studios().findOne(
      { _id: toObjectId(req.params.id) },
      { projection: { reviews: 1, _id: 0 } }
    );
    if (!studio) throw new ApiError(404, "Studio not found.");
    res.json({ reviews: studio.reviews || [] });
  })
);

/** POST /api/studios/:id/reviews - protected. */
router.post(
  "/:id/reviews",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rating, comment } = req.body || {};
    const value = Number(rating);
    if (!Number.isFinite(value) || value < 1 || value > 5) {
      throw new ApiError(400, "Rating must be a number between 1 and 5.");
    }
    if (typeof comment !== "string" || !comment.trim()) {
      throw new ApiError(400, "A review comment is required.");
    }

    const id = toObjectId(req.params.id);
    const studio = await collections.studios().findOne({ _id: id });
    if (!studio) throw new ApiError(404, "Studio not found.");
    if (studio.ownerEmail === req.user.email) {
      throw new ApiError(400, "You cannot review your own studio.");
    }

    const review = {
      id: new Date().getTime().toString(),
      userName: req.user.name,
      userEmail: req.user.email,
      rating: value,
      comment: comment.trim(),
      createdAt: new Date(),
    };

    const reviews = [...(studio.reviews || []), review];
    const average =
      reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / reviews.length;

    await collections.studios().updateOne(
      { _id: id },
      { $set: { reviews, rating: Math.round(average * 10) / 10 } }
    );

    res.status(201).json({ message: "Review added.", review, rating: Math.round(average * 10) / 10 });
  })
);

/** GET /api/studios/:id */
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const studio = await collections.studios().findOne({ _id: toObjectId(req.params.id) });
    if (!studio) throw new ApiError(404, "Studio not found.");
    res.json({ studio });
  })
);

function studioPayload(body, user) {
  const required = ["title", "category", "hourlyRate", "location", "imageUrl", "overview"];
  for (const field of required) {
    if (body[field] === undefined || body[field] === "") {
      throw new ApiError(400, `${field} is required.`);
    }
  }
  return {
    title: body.title.trim(),
    category: body.category,
    hourlyRate: numberOr(body.hourlyRate, 0),
    securityDeposit: numberOr(body.securityDeposit, 0),
    maxCapacity: numberOr(body.maxCapacity, 1),
    location: body.location.trim(),
    imageUrl: body.imageUrl.trim(),
    gallery: Array.isArray(body.gallery) ? body.gallery.filter(Boolean) : [body.imageUrl.trim()],
    amenities: Array.isArray(body.amenities) ? body.amenities : [],
    overview: body.overview.trim(),
    rating: numberOr(body.rating, 4.8),
    ownerEmail: user.email,
    ownerName: user.name,
    updatedAt: new Date(),
  };
}

/** POST /api/studios - protected by JWT HTTPOnly cookie. */
router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const studio = {
      ...studioPayload(req.body || {}, req.user),
      createdAt: new Date(),
    };
    const result = await collections.studios().insertOne(studio);
    res.status(201).json({
      message: "Studio listed successfully.",
      studio: { ...studio, _id: result.insertedId },
    });
  })
);

/** PUT /api/studios/:id - protected + owner only. */
router.put(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = toObjectId(req.params.id);
    const existing = await collections.studios().findOne({ _id: id });
    if (!existing) throw new ApiError(404, "Studio not found.");
    if (existing.ownerEmail !== req.user.email) {
      throw new ApiError(403, "You are not the owner of this studio.");
    }

    const updated = studioPayload(req.body || {}, req.user);
    await collections.studios().updateOne({ _id: id }, { $set: updated });
    res.json({ message: "Studio updated successfully.", studio: { ...existing, ...updated } });
  })
);

/** DELETE /api/studios/:id - protected + owner only. */
router.delete(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = toObjectId(req.params.id);
    const existing = await collections.studios().findOne({ _id: id });
    if (!existing) throw new ApiError(404, "Studio not found.");
    if (existing.ownerEmail !== req.user.email) {
      throw new ApiError(403, "You are not the owner of this studio.");
    }

    await collections.studios().deleteOne({ _id: id });
    await collections.bookings().deleteMany({ studioId: req.params.id });
    await collections.wishlist().deleteMany({ studioId: req.params.id });
    res.json({ message: "Studio deleted successfully." });
  })
);

export default router;
