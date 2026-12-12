import "dotenv/config";
import mongoose from "mongoose";
import request from "supertest";
import jwt from "jsonwebtoken";
import { app } from "../src/app";

jest.setTimeout(20000);

const tokenFor = (role: "user" | "admin") =>
  jwt.sign(
    { id: new mongoose.Types.ObjectId().toString(), role },
    process.env.JWT_SECRET!
  );

const event = {
  eventCode: "EVT001",
  name: "Music Night",
  venue: "Kolhapur Hall",
  category: "concert",
  dateTime: "2030-01-15T18:00:00.000Z",
  price: 500,
  seatsAvailable: 100,
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI_TEST!);
});
beforeEach(async () => {
  await mongoose.connection.collection("events").deleteMany({});
});
afterAll(async () => {
  await mongoose.disconnect();
});

describe("POST /api/events", () => {
  it("rejects a request without a token", async () => {
    const res = await request(app).post("/api/events").send(event);
    expect(res.status).toBe(401);
  });

  it("rejects a normal user", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${tokenFor("user")}`)
      .send(event);
    expect(res.status).toBe(403);
  });

  it("lets an admin add an event", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send(event);
    expect(res.status).toBe(201);
  });
});

describe("Unique event code", () => {
  beforeAll(async () => {
    await mongoose.connection.collection("events").deleteMany({});
    await mongoose.model("Event").syncIndexes(); // create the unique index
  });

  it("rejects a duplicate event code", async () => {
    const admin = `Bearer ${tokenFor("admin")}`;
    await request(app).post("/api/events").set("Authorization", admin).send(event);

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", admin)
      .send(event);

    expect(res.status).toBe(409);
  });
});


describe("GET /api/events", () => {
  it("lists only upcoming events", async () => {
    await mongoose.model("Event").create([
      event,
      { ...event, eventCode: "OLD001", dateTime: "2020-01-01T10:00:00.000Z" },
    ]);

    const res = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${tokenFor("user")}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].eventCode).toBe("EVT001");
  });
});

describe("GET /api/events/search", () => {
  const search = (query: string) =>
    request(app)
      .get(`/api/events/search?${query}`)
      .set("Authorization", `Bearer ${tokenFor("user")}`);

  beforeEach(async () => {
    await mongoose.model("Event").create([
      event,
      {
        ...event,
        eventCode: "EVT002",
        name: "Tech Summit",
        venue: "Pune Centre",
        category: "conference",
        dateTime: "2030-06-20T10:00:00.000Z",
        price: 2000,
      },
    ]);
  });

  it.each([
    ["name=music", "EVT001"],
    ["venue=pune", "EVT002"],
    ["category=conference", "EVT002"],
    ["from=2030-06-01&to=2030-06-30", "EVT002"],
    ["minPrice=100&maxPrice=600", "EVT001"],
  ])("filters by %s", async (query, code) => {
    const res = await search(query);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].eventCode).toBe(code);
  });
});


describe("PUT and DELETE /api/events/:id", () => {
  const Event = mongoose.model("Event");
  const admin = () => `Bearer ${tokenFor("admin")}`;

  it("lets an admin update an event", async () => {
    const saved = await Event.create(event);

    const res = await request(app)
      .put(`/api/events/${saved.id}`)
      .set("Authorization", admin())
      .send({ name: "New Name" });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe("New Name");
  });

  it("rejects an update to a code another event uses", async () => {
    await Event.create(event);
    const other = await Event.create({ ...event, eventCode: "EVT002" });

    const res = await request(app)
      .put(`/api/events/${other.id}`)
      .set("Authorization", admin())
      .send({ eventCode: "EVT001" });

    expect(res.status).toBe(409);
  });

  it("lets an admin delete an event", async () => {
    const saved = await Event.create(event);

    const res = await request(app)
      .delete(`/api/events/${saved.id}`)
      .set("Authorization", admin());

    expect(res.status).toBe(204);
  });

  it("rejects a normal user deleting an event", async () => {
    const saved = await Event.create(event);

    const res = await request(app)
      .delete(`/api/events/${saved.id}`)
      .set("Authorization", `Bearer ${tokenFor("user")}`);

    expect(res.status).toBe(403);
  });
});