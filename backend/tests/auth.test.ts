import "dotenv/config";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "../src/app";
import { User } from "../src/models/User";

jest.setTimeout(20000);

// Connect to the test database before the tests
beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI_TEST!);
  await User.init(); // wait until the unique email index is ready
});

// Start each test with no users
beforeEach(async () => {
  await User.deleteMany({});
});

// Close the connection after the tests
afterAll(async () => {
  await mongoose.disconnect();
});

describe("POST /api/auth/register", () => {
  it("registers a new user", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Test", email: "test@example.com", password: "Secret123" });

    expect(res.status).toBe(201);
  });

  it("rejects a duplicate email", async () => {
    const user = { name: "Test", email: "test@example.com", password: "Secret123" };
    await request(app).post("/api/auth/register").send(user);

    const res = await request(app).post("/api/auth/register").send(user);

    expect(res.status).toBe(409);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in a registered user and returns a token", async () => {
    const user = { name: "Test", email: "test@example.com", password: "Secret123" };
    await request(app).post("/api/auth/register").send(user);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: user.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });
});