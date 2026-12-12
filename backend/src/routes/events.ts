import { Booking } from "../models/Booking";
import mongoose from "mongoose";
import { Router } from "express";
import { Event } from "../models/Event";
import { requireAuth, requireAdmin } from "../middleware/auth";

export const eventsRouter = Router();

eventsRouter.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const event = await Event.create(req.body);
    res.status(201).json(event);
  } catch (err) {
    // 11000 is MongoDB's "duplicate value" error
    if ((err as { code?: number }).code === 11000) {
      res.status(409).json({ message: "Event code already exists" });
      return;
    }
    throw err;
  }
});


// Any logged-in user can see events that have not started yet
eventsRouter.get("/", requireAuth, async (_req, res) => {
  const events = await Event.find({ dateTime: { $gt: new Date() } }).sort({
    dateTime: 1,
  });
  res.status(200).json(events);
});


// Makes user text safe to use inside a regular expression
const escapeRegex = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Search by name, venue, category, date range and price range
eventsRouter.get("/search", requireAuth, async (req, res) => {
  const { name, venue, category, from, to, minPrice, maxPrice } = req.query;
  const filter: Record<string, unknown> = {};

  // Partial, case-insensitive matches
  if (name) filter.name = new RegExp(escapeRegex(String(name)), "i");
  if (venue) filter.venue = new RegExp(escapeRegex(String(venue)), "i");
  if (category) filter.category = new RegExp(`^${escapeRegex(String(category))}$`, "i");

  // Date range: "to" includes the whole last day
  if (from || to) {
    const dateTime: Record<string, Date> = {};
    if (from) dateTime.$gte = new Date(String(from));
    if (to) {
      const end = new Date(String(to));
      end.setUTCHours(23, 59, 59, 999);
      dateTime.$lte = end;
    }
    filter.dateTime = dateTime;
  }

  // Price range
  if (minPrice || maxPrice) {
    const price: Record<string, number> = {};
    if (minPrice) price.$gte = Number(minPrice);
    if (maxPrice) price.$lte = Number(maxPrice);
    filter.price = price;
  }

  const events = await Event.find(filter).sort({ dateTime: 1 });
  res.status(200).json(events);
});


// Admin: update an event's details
eventsRouter.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: "Event not found" });
    return;
  }

  try {
    const event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true, // return the updated event
      runValidators: true,
    });

    if (!event) {
      res.status(404).json({ message: "Event not found" });
      return;
    }
    res.status(200).json(event);
  } catch (err) {
    // 11000 is MongoDB's "duplicate value" error
    if ((err as { code?: number }).code === 11000) {
      res.status(409).json({ message: "Event code already exists" });
      return;
    }
    throw err;
  }
});

// Admin: delete an event
eventsRouter.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: "Event not found" });
    return;
  }

  const event = await Event.findByIdAndDelete(req.params.id);
  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  res.status(204).send();
});


// Logged-in user: book tickets for an event
eventsRouter.post("/:id/book", requireAuth, async (req, res) => {
  const { id } = req.params;
  const { tickets } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ message: "Event not found" });
    return;
  }

  // Must be a whole number of at least 1 (strings, decimals and null fail)
  if (!Number.isInteger(tickets) || tickets < 1) {
    res.status(400).json({ message: "Tickets must be a whole number of at least 1" });
    return;
  }

  // Check and reduce the seats in ONE step, so two people
  // can never take the same last seats
  const event = await Event.findOneAndUpdate(
    {
      _id: id,
      dateTime: { $gt: new Date() },
      seatsAvailable: { $gte: tickets },
    },
    { $inc: { seatsAvailable: -tickets } },
    { new: true }
  );

  // Booking was not possible: find out why, to give a clear message
  if (!event) {
    const existing = await Event.findById(id);
    if (!existing) {
      res.status(404).json({ message: "Event not found" });
      return;
    }
    if (existing.dateTime <= new Date()) {
      res.status(400).json({ message: "This event has already started" });
      return;
    }
    res.status(400).json({ message: "Not enough seats available" });
    return;
  }

  try {
    const booking = await Booking.create({
      user: res.locals.user.id,
      event: event._id,
      tickets,
      totalPrice: event.price * tickets,
    });
    res.status(201).json(booking);
  } catch (err) {
    // Saving the booking failed, so give the seats back
    await Event.updateOne({ _id: event._id }, { $inc: { seatsAvailable: tickets } });
    throw err;
  }
});


// Admin: add seats to an event
eventsRouter.post("/:id/add-seats", requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { seats } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ message: "Event not found" });
    return;
  }

  // Must be a whole number of at least 1
  if (!Number.isInteger(seats) || seats < 1) {
    res.status(400).json({ message: "Seats must be a whole number of at least 1" });
    return;
  }

  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { seatsAvailable: seats } },
    { new: true }
  );

  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  res.status(200).json(event);
});