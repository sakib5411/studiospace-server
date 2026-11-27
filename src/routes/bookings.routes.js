import { Router } from "express";
import { ObjectId } from "mongodb";
import { collections } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { ApiError, asyncHandler } from "../utils/errors.js";

const router = Router();

function toObjectId(id) {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid booking id.");
  return new ObjectId(id);
}

function toMinutes(time) {
  if (typeof time !== "string" || !/^\d{2}:\d{2}$/.test(time)) {
    throw new ApiError(400, "Times must be in HH:MM format.");
  }
  const [h, m] = time.split(":").map(Number);
  if (h > 23 || m > 59) throw new ApiError(400, "Invalid time value.");
  return h * 60 + m;
}

/** POST /api/bookings - protected + double-booking prevention (Challenge 2). */
router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { studioId, date, startTime, endTime, note } = req.body || {};

    if (!studioId || !date || !startTime || !endTime) {
      throw new ApiError(400, "Studio, date, start time and end time are required.");
    }
    const startMinutes = toMinutes(startTime);
    const endMinutes = toMinutes(endTime);
    if (endMinutes <= startMinutes) {
      throw new ApiError(400, "End time must be later than start time.");
    }

    const studio = await collections.studios().findOne({ _id: new ObjectId(studioId) }).catch(() => null);
    if (!studio) throw new ApiError(404, "Studio not found.");

    // Overlap check against confirmed reservations for the same studio and date.
    const collision = await collections.bookings().findOne({
      studioId,
      date,
      status: "Confirmed",
      $and: [{ startTime: { $lt: endTime } }, { endTime: { $gt: startTime } }],
    });

    if (collision) {
      throw new ApiError(
        409,
        `This studio is already booked from ${collision.startTime} to ${collision.endTime} on ${date}. Please choose another slot.`
      );
    }

    const booking = {
      studioId,
      studioTitle: studio.title,
      studioImage: studio.imageUrl,
      hourlyRate: studio.hourlyRate,
      userEmail: req.user.email,
      userName: req.user.name,
      ownerEmail: studio.ownerEmail,
      date,
      startTime,
      endTime,
      note: typeof note === "string" ? note.trim() : "",
      status: "Pending",
      createdAt: new Date(),
    };

    const result = await collections.bookings().insertOne(booking);
    res.status(201).json({
      message: "Booking request sent. Waiting for host confirmation.",
      booking: { ...booking, _id: result.insertedId },
    });
  })
);

/** GET /api/bookings/me - my reservations. */
router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const bookings = await collections
      .bookings()
      .find({ userEmail: req.user.email })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ bookings });
  })
);

/** GET /api/bookings/host - reservations for studios owned by the signed-in host. */
router.get(
  "/host",
  requireAuth,
  asyncHandler(async (req, res) => {
    const bookings = await collections
      .bookings()
      .find({ ownerEmail: req.user.email })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ bookings });
  })
);

/** GET /api/bookings/:id */
router.get(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const booking = await collections.bookings().findOne({ _id: toObjectId(req.params.id) });
    if (!booking) throw new ApiError(404, "Booking not found.");
    if (booking.userEmail !== req.user.email && booking.ownerEmail !== req.user.email) {
      throw new ApiError(403, "You are not allowed to view this booking.");
    }
    res.json({ booking });
  })
);

/** PATCH /api/bookings/:id/cancel - only pending bookings, by the customer. */
router.patch(
  "/:id/cancel",
  requireAuth,
  asyncHandler(async (req, res) => {
    const booking = await collections.bookings().findOne({ _id: toObjectId(req.params.id) });
    if (!booking) throw new ApiError(404, "Booking not found.");
    if (booking.userEmail !== req.user.email) {
      throw new ApiError(403, "You can only cancel your own bookings.");
    }
    if (booking.status !== "Pending") {
      throw new ApiError(400, "Only pending bookings can be cancelled.");
    }

    await collections.bookings().updateOne(
      { _id: booking._id },
      { $set: { status: "Cancelled", cancelledAt: new Date() } }
    );
    res.json({ message: "Booking cancelled.", booking: { ...booking, status: "Cancelled" } });
  })
);

/** PATCH /api/bookings/:id/status - host confirms/completes a booking. */
router.patch(
  "/:id/status",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { status } = req.body || {};
    if (!["Confirmed", "Completed", "Cancelled"].includes(status)) {
      throw new ApiError(400, "Invalid status value.");
    }

    const booking = await collections.bookings().findOne({ _id: toObjectId(req.params.id) });
    if (!booking) throw new ApiError(404, "Booking not found.");
    if (booking.ownerEmail !== req.user.email) {
      throw new ApiError(403, "Only the studio host can change booking status.");
    }

    await collections.bookings().updateOne({ _id: booking._id }, { $set: { status } });
    res.json({ message: `Booking marked ${status}.`, booking: { ...booking, status } });
  })
);

export default router;
