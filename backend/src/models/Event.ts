import { Schema, model } from "mongoose";

const eventSchema = new Schema({
  eventCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  venue: { type: String, required: true },
  category: { type: String, required: true },
  dateTime: { type: Date, required: true },
  price: { type: Number, required: true, min: 0 },
  seatsAvailable: { type: Number, required: true, min: 0 },
});

export const Event = model("Event", eventSchema);