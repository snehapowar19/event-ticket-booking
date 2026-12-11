import express from "express";
import { authRouter } from "./routes/auth";
import { eventsRouter } from "./routes/events";

export const app = express();
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/events", eventsRouter);