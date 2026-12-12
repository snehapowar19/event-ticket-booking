import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth";
import { eventsRouter } from "./routes/events";
import { bookingsRouter } from "./routes/bookings";

export const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/events", eventsRouter);
app.use("/api/bookings", bookingsRouter);