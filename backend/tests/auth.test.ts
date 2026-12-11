import request from "supertest";
import { app } from "../src/app";

describe("POST /api/auth/register", () => {
  it("registers a new user", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Test", email: "test@example.com", password: "Secret123" });

    expect(res.status).toBe(201);
  });
});