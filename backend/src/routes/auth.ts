import { Router } from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/User";

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  // Never store the real password, only its hash
  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashed });

  res.status(201).json({ id: user.id, name: user.name, email: user.email });
});