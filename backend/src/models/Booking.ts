import { Schema, model } from "mongoose";

const bookingSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
  tickets: { type: Number, required: true, min: 1 },
  // ticket price at the time of booking x number of tickets
  totalPrice: { type: Number, required: true },
  bookedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed" },
});

export const Booking = model("Booking", bookingSchema);