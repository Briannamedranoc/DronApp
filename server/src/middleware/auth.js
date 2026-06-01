import mongoose from "mongoose";
import { User } from "../models/User.js";
import { Session } from "../models/Session.js";
import { tokenHash } from "../security.js";

async function userFromBearer(req) {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return null;
  const rawToken = h.slice(7).trim();
  if (!rawToken) return null;
  const session = await Session.findOne({ tokenHash: tokenHash(rawToken), isActive: true }).lean();
  if (session) {
    const user = await User.findById(session.userId).lean();
    if (!user || user.disabled) return null;
    await Session.updateOne({ _id: session._id }, { $set: { lastSeenAt: new Date() } });
    return { ...user, sessionId: String(session._id) };
  }

  // Compatibilidad con tokens legacy (Bearer = userId)
  if (mongoose.Types.ObjectId.isValid(rawToken)) {
    const legacyUser = await User.findById(rawToken).lean();
    if (legacyUser && !legacyUser.disabled) return legacyUser;
  }
  return null;
}

export async function optionalAuth(req, _res, next) {
  req.user = null;
  const user = await userFromBearer(req);
  if (user) req.user = user;
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Sesión requerida" });
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "administrador") {
    return res.status(403).json({ error: "Solo administrador" });
  }
  next();
}

export function requireSistemas(req, res, next) {
  if (!req.user || !["sistemas", "administrador", "operador"].includes(req.user.role)) {
    return res.status(403).json({ error: "Solo operador, sistemas o administrador" });
  }
  next();
}
