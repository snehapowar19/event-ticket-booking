import { RequestHandler } from "express";
import jwt from "jsonwebtoken";

// Allows the request only if it has a valid token
export const requireAuth: RequestHandler = (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  try {
    res.locals.user = jwt.verify(token ?? "", process.env.JWT_SECRET!);
    next();
  } catch {
    res.status(401).json({ message: "Please log in" });
  }
};

// Allows the request only for admins
export const requireAdmin: RequestHandler = (req, res, next) => {
  if (res.locals.user.role !== "admin") {
    res.status(403).json({ message: "Admins only" });
    return;
  }
  next();
};