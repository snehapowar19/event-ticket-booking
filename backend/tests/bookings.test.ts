import "dotenv/config";
import mongoose from "mongoose";
import request from "supertest";
import jwt from "jsonwebtoken";
import { app } from "../src/app";
import { Event } from "../src/models/Event";

jest.setTimeout(20000);

const userToken = jwt.sign(
  { id: new mongoose.Types.ObjectId().toString(), role: "user" },
  process.env.JWT_SECRET!
);

const eventData = {
  eventCode: "EVT001",
  name: "Music Night",
  venue: "Kolhapur Hall",
  category: "concert",
  dateTime: "2030-01-15T18:00:00.000Z",
  price: 500,
  seatsAvailable: 100,
};

const book = (eventId: string, body: object) =>
  request(app)
    .post(`/api/events/${eventId}/book`)
    .set("Authorization", `Bearer ${userToken}`)
    .send(body);

const seatsOf = async (eventId: string) =>
  (await Event.findById(eventId))!.seatsAvailable;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI_TEST!);
});
beforeEach(async () => {
  await mongoose.connection.collection("events").deleteMany({});
  await mongoose.connection.collection("bookings").deleteMany({});
});
afterAll(async () => {
  await mongoose.disconnect();
});

describe("POST /api/events/:id/book", () => {
  it("books tickets and reduces the seats available", async () => {
    const saved = await Event.create(eventData);

    const res = await book(saved.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body.totalPrice).toBe(1000);
    expect(res.body.status).toBe("confirmed");
    expect(await seatsOf(saved.id)).toBe(98);
  });

  it.each([[0], [-1], [2.5], ["2"], [null]])(
    "rejects %j tickets and keeps the seats unchanged",
    async (tickets) => {
      const saved = await Event.create(eventData);

      const res = await book(saved.id, { tickets });

      expect(res.status).toBe(400);
      expect(await seatsOf(saved.id)).toBe(100);
    }
  );

  it("rejects more tickets than the seats available", async () => {
    const saved = await Event.create({ ...eventData, seatsAvailable: 3 });

    const res = await book(saved.id, { tickets: 5 });

    expect(res.status).toBe(400);
    expect(await seatsOf(saved.id)).toBe(3);
  });

  it("rejects booking an event that has already passed", async () => {
    const saved = await Event.create({
      ...eventData,
      dateTime: "2020-01-01T10:00:00.000Z",
    });

    const res = await book(saved.id, { tickets: 1 });

    expect(res.status).toBe(400);
    expect(await seatsOf(saved.id)).toBe(100);
  });
});


describe("POST /api/events/:id/add-seats", () => {
  const tokenFor = (role: "user" | "admin") =>
    jwt.sign(
      { id: new mongoose.Types.ObjectId().toString(), role },
      process.env.JWT_SECRET!
    );

  const addSeats = (eventId: string, body: object, role: "user" | "admin") =>
    request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${tokenFor(role)}`)
      .send(body);

  it("lets an admin add seats", async () => {
    const saved = await Event.create(eventData);

    const res = await addSeats(saved.id, { seats: 50 }, "admin");

    expect(res.status).toBe(200);
    expect(await seatsOf(saved.id)).toBe(150);
  });

  it("rejects a normal user", async () => {
    const saved = await Event.create(eventData);

    const res = await addSeats(saved.id, { seats: 50 }, "user");

    expect(res.status).toBe(403);
    expect(await seatsOf(saved.id)).toBe(100);
  });

  it.each([[0], [-5], [2.5], ["50"]])(
    "rejects %j seats and keeps the seats unchanged",
    async (seats) => {
      const saved = await Event.create(eventData);

      const res = await addSeats(saved.id, { seats }, "admin");

      expect(res.status).toBe(400);
      expect(await seatsOf(saved.id)).toBe(100);
    }
  );
});


describe("GET /api/bookings/me", () => {
  it("returns only the logged-in user's bookings", async () => {
    const saved = await Event.create(eventData);
    const me = new mongoose.Types.ObjectId();
    const someoneElse = new mongoose.Types.ObjectId();

    await mongoose.model("Booking").create([
      { user: me, event: saved._id, tickets: 2, totalPrice: 1000 },
      { user: someoneElse, event: saved._id, tickets: 1, totalPrice: 500 },
    ]);

    const token = jwt.sign(
      { id: me.toString(), role: "user" },
      process.env.JWT_SECRET!
    );

    const res = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].tickets).toBe(2);
  });

  it("rejects a request without a token", async () => {
    const res = await request(app).get("/api/bookings/me");

    expect(res.status).toBe(401);
  });
});


describe("POST /api/bookings/:id/cancel", () => {
  const Booking = mongoose.model("Booking");
  const owner = new mongoose.Types.ObjectId();

  const cancel = (bookingId: string, userId: mongoose.Types.ObjectId) =>
    request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set(
        "Authorization",
        `Bearer ${jwt.sign({ id: userId.toString(), role: "user" }, process.env.JWT_SECRET!)}`
      );

  // An event where 2 of the 100 seats are already booked
  const setup = async (dateTime = eventData.dateTime) => {
    const saved = await Event.create({ ...eventData, dateTime, seatsAvailable: 98 });
    const booking = await Booking.create({
      user: owner,
      event: saved._id,
      tickets: 2,
      totalPrice: 1000,
    });
    return { saved, booking };
  };

  it("cancels the booking and returns the tickets to the seats", async () => {
    const { saved, booking } = await setup();

    const res = await cancel(booking.id, owner);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("cancelled");
    expect(await seatsOf(saved.id)).toBe(100);
  });

  it("rejects cancelling someone else's booking", async () => {
    const { saved, booking } = await setup();

    const res = await cancel(booking.id, new mongoose.Types.ObjectId());

    expect(res.status).toBe(403);
    expect(await seatsOf(saved.id)).toBe(98);
  });

  it("rejects cancelling the same booking twice", async () => {
    const { saved, booking } = await setup();
    await cancel(booking.id, owner);

    const res = await cancel(booking.id, owner);

    expect(res.status).toBe(400);
    expect(await seatsOf(saved.id)).toBe(100); // not 102
  });

  it("rejects cancelling after the event has started", async () => {
    const { saved, booking } = await setup("2020-01-01T10:00:00.000Z");

    const res = await cancel(booking.id, owner);

    expect(res.status).toBe(400);
    expect(await seatsOf(saved.id)).toBe(98);
  });
});