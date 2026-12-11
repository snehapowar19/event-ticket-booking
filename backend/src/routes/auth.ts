import jwt from "jsonwebtoken";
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

authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email) });

  // Same message for both mistakes, so nobody can guess which emails exist
  if (!user || !(await bcrypt.compare(String(password), user.password))) {
    res.status(401).json({ message: "Invalid email or password" });
    return;
  }

  // The token proves who the user is on later requests
  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: "1d" }
  );

  res.status(200).json({ token });
});