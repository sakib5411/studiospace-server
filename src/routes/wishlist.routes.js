import { Router } from "express";
import { collections } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/errors.js";

const router = Router();

/** GET /api/wishlist/me - ids of saved studios. */
router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await collections
      .wishlist()
      .find({ userEmail: req.user.email })
      .project({ studioId: 1, _id: 0 })
      .toArray();
    res.json({ studioIds: items.map((item) => item.studioId) });
  })
);

/** POST /api/wishlist/:studioId - save a studio. */
router.post(
  "/:studioId",
  requireAuth,
  asyncHandler(async (req, res) => {
    await collections.wishlist().updateOne(
      { userEmail: req.user.email, studioId: req.params.studioId },
      { $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    res.json({ message: "Studio saved to your wishlist." });
  })
);

/** DELETE /api/wishlist/:studioId - remove a saved studio. */
router.delete(
  "/:studioId",
  requireAuth,
  asyncHandler(async (req, res) => {
    await collections.wishlist().deleteOne({
      userEmail: req.user.email,
      studioId: req.params.studioId,
    });
    res.json({ message: "Studio removed from your wishlist." });
  })
);

export default router;
