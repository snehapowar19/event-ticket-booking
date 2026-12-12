import { Router } from "express";
import mongoose from "mongoose";
import { Booking } from "../models/Booking";
import { Event } from "../models/Event";
import { requireAuth } from "../middleware/auth";

export const bookingsRouter = Router();

// Logged-in user: see only their own bookings, newest first
bookingsRouter.get("/me", requireAuth, async (_req, res) => {
  const bookings = await Booking.find({ user: res.locals.user.id })
    .populate("event") // include the event details for each booking
    .sort({ bookedAt: -1 });

  res.status(200).json(bookings);
});

// Logged-in user: cancel their own booking before the event starts
bookingsRouter.post("/:id/cancel", requireAuth, async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ message: "Booking not found" });
    return;
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    res.status(404).json({ message: "Booking not found" });
    return;
  }

  // Only the user who made the booking can cancel it
  if (String(booking.user) !== res.locals.user.id) {
    res.status(403).json({ message: "You can only cancel your own bookings" });
    return;
  }

  if (booking.status === "cancelled") {
    res.status(400).json({ message: "Booking is already cancelled" });
    return;
  }

  // Cancelling is only allowed before the event starts
  const event = await Event.findById(booking.event);
  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  if (event.dateTime <= new Date()) {
    res.status(400).json({ message: "This event has already started" });
    return;
  }

  // Mark as cancelled only if it is still confirmed, so two quick
  // cancel requests can never return the tickets twice
  const cancelled = await Booking.findOneAndUpdate(
    { _id: id, status: "confirmed" },
    { status: "cancelled" },
    { new: true }
  );
  if (!cancelled) {
    res.status(400).json({ message: "Booking is already cancelled" });
    return;
  }

  try {
    // Give the tickets back to the seats available
    await Event.updateOne(
      { _id: event._id },
      { $inc: { seatsAvailable: booking.tickets } }
    );
  } catch (err) {
    // Returning the seats failed, so undo the cancellation
    await Booking.updateOne({ _id: id }, { status: "confirmed" });
    throw err;
  }

  res.status(200).json(cancelled);
});