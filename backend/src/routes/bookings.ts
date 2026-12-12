import { Router } from "express";
import { Booking } from "../models/Booking";
import { requireAuth } from "../middleware/auth";

export const bookingsRouter = Router();

// Logged-in user: see only their own bookings, newest first
bookingsRouter.get("/me", requireAuth, async (_req, res) => {
  const bookings = await Booking.find({ user: res.locals.user.id })
    .populate("event") // include the event details for each booking
    .sort({ bookedAt: -1 });

  res.status(200).json(bookings);
});