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