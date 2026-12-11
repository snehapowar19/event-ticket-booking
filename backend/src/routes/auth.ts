import { Router } from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/User";

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  // Never store the real password, only its hash
  const hashed = await bcrypt.hash(password, 10);

  try {
    const user = await User.create({ name, email, password: hashed });
    res.status(201).json({ id: user.id, name: user.name, email: user.email });
  } catch (err) {
    // 11000 is MongoDB's "duplicate value" error
    if ((err as { code?: number }).code === 11000) {
      res.status(409).json({ message: "Email is already registered" });
      return;
    }
    throw err;
  }
});