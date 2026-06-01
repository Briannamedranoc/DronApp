import mongoose from "mongoose";
import User from "../models/User.js";

export async function optionalAuth(req, _res, next) {
  req.user = null;
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return next();
  const token = h.slice(7).trim();
  if (!mongoose.Types.ObjectId.isValid(token)) return next();
  const user = await User.findById(token).lean();
  if (user && user.active !== false) req.user = user;
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Sesión requerida" });
  next();
}
