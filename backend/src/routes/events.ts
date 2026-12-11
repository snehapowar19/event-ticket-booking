import { Router } from "express";
import { Event } from "../models/Event";
import { requireAuth, requireAdmin } from "../middleware/auth";

export const eventsRouter = Router();

eventsRouter.post("/", requireAuth, requireAdmin, async (req, res) => {
  const event = await Event.create(req.body);
  res.status(201).json(event);
});