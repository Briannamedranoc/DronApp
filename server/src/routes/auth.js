import { Router } from "express";
import { ROLES, User } from "../models/User.js";
import { Session } from "../models/Session.js";
import { validateLogin } from "../validators.js";
import { hashPassword, issueSessionToken, tokenHash, verifyPassword } from "../security.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/register", async (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  const email = String(req.body?.email ?? "").toLowerCase().trim();
  const password = String(req.body?.password ?? "");
  const role = String(req.body?.role ?? "usuario").trim() || "usuario";

  if (!name) return res.status(400).json({ error: "Nombre requerido" });
  if (!email) return res.status(400).json({ error: "Correo requerido" });
  if (password.length < 6) return res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" });
  if (!ROLES.includes(role)) return res.status(400).json({ error: "Rol inválido" });

  const existing = await User.findOne({ email }).lean();
  if (existing) return res.status(400).json({ error: "Email ya registrado" });

  const cred = hashPassword(password);
  const created = await User.create({
    email,
    name,
    role,
    passwordHash: cred.passwordHash,
    passwordSalt: cred.passwordSalt,
    passwordUpdatedAt: new Date(),
    disabled: false,
  });

  res.status(201).json({
    ok: true,
    user: { id: String(created._id), email: created.email, name: created.name, role: created.role },
  });
});

router.post("/login", async (req, res) => {
  const v = validateLogin(req.body);
  if (!v.ok) return res.status(400).json({ error: v.error });
  const user = await User.findOne({ email: v.email });
  if (!user || user.disabled) return res.status(401).json({ error: "Credenciales inválidas" });

  const validPassword = verifyPassword(v.password, user.passwordHash, user.passwordSalt);
  if (!validPassword) return res.status(401).json({ error: "Credenciales inválidas" });

  const plainToken = issueSessionToken();
  const session = await Session.create({
    userId: user._id,
    tokenHash: tokenHash(plainToken),
    ip: String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || ""),
    userAgent: String(req.headers["user-agent"] || ""),
    loggedInAt: new Date(),
    lastSeenAt: new Date(),
    isActive: true,
  });

  res.json({
    token: plainToken,
    user: { id: String(user._id), email: user.email, name: user.name, role: user.role },
    session: { id: String(session._id), loggedInAt: session.loggedInAt, isActive: session.isActive },
  });
});

router.get("/me", async (req, res) => {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return res.status(401).json({ error: "No autenticado" });
  const rawToken = h.slice(7).trim();
  const session = await Session.findOne({ tokenHash: tokenHash(rawToken), isActive: true }).lean();
  if (!session) return res.status(401).json({ error: "No autenticado" });
  const user = await User.findById(session.userId).lean();
  if (!user || user.disabled) return res.status(401).json({ error: "No autenticado" });
  await Session.updateOne({ _id: session._id }, { $set: { lastSeenAt: new Date() } });
  res.json({
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
    session: {
      id: String(session._id),
      loggedInAt: session.loggedInAt,
      lastSeenAt: new Date(),
      isActive: session.isActive,
    },
  });
});

router.post("/logout", requireAuth, async (req, res) => {
  const h = req.headers.authorization;
  const rawToken = h?.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!rawToken) return res.status(400).json({ error: "Token requerido" });
  const now = new Date();
  await Session.updateOne(
    { tokenHash: tokenHash(rawToken), isActive: true },
    { $set: { isActive: false, loggedOutAt: now, lastSeenAt: now } }
  );
  res.json({ ok: true, loggedOutAt: now });
});

router.get("/sessions", requireAuth, async (req, res) => {
  const filter = req.user.role === "administrador" ? {} : { userId: req.user._id };
  const sessions = await Session.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  res.json(
    sessions.map((s) => ({
      id: String(s._id),
      userId: String(s.userId),
      ip: s.ip,
      userAgent: s.userAgent,
      loggedInAt: s.loggedInAt,
      lastSeenAt: s.lastSeenAt,
      loggedOutAt: s.loggedOutAt,
      isActive: s.isActive,
    }))
  );
});

export default router;
