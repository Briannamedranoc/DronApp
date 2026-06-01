import User from "../models/User.js";
import { hashPassword, verifyPassword } from "../utils/security.js";

function sanitizeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    lastLoginAt: user.lastLoginAt,
    lastLogoutAt: user.lastLogoutAt,
    createdAt: user.createdAt,
  };
}

export async function register(req, res) {
  try {
    const name = String(req.body?.name ?? "").trim();
    const email = String(req.body?.email ?? "").toLowerCase().trim();
    const password = String(req.body?.password ?? "");
    const role = String(req.body?.role ?? "usuario").trim() || "usuario";

    if (!name) return res.status(400).json({ error: "Nombre requerido" });
    if (!email) return res.status(400).json({ error: "Email requerido" });
    if (password.length < 6) return res.status(400).json({ error: "Contraseña mínima de 6 caracteres" });

    const exists = await User.findOne({ email }).lean();
    if (exists) return res.status(400).json({ error: "Ese email ya está registrado" });

    const cred = hashPassword(password);
    const created = await User.create({
      name,
      email,
      role,
      passwordHash: cred.passwordHash,
      passwordSalt: cred.passwordSalt,
      active: true,
    });

    return res.status(201).json({
      ok: true,
      message: "Cuenta creada correctamente",
      user: sanitizeUser(created),
    });
  } catch (error) {
    return res.status(500).json({ error: "No se pudo registrar el usuario" });
  }
}

export async function login(req, res) {
  try {
    const email = String(req.body?.email ?? "").toLowerCase().trim();
    const password = String(req.body?.password ?? "");
    if (!email || !password) return res.status(400).json({ error: "Email y contraseña requeridos" });

    const user = await User.findOne({ email });
    if (!user || user.active === false) return res.status(401).json({ error: "Credenciales inválidas" });

    const valid = verifyPassword(password, user.passwordHash, user.passwordSalt);
    if (!valid) return res.status(401).json({ error: "Credenciales inválidas" });

    user.lastLoginAt = new Date();
    await user.save();

    return res.json({
      ok: true,
      token: String(user._id),
      user: sanitizeUser(user),
    });
  } catch {
    return res.status(500).json({ error: "No se pudo iniciar sesión" });
  }
}

export async function me(req, res) {
  if (!req.user) return res.status(401).json({ error: "No autenticado" });
  return res.json(sanitizeUser(req.user));
}

export async function logout(req, res) {
  if (!req.user) return res.status(401).json({ error: "No autenticado" });
  await User.updateOne({ _id: req.user._id }, { $set: { lastLogoutAt: new Date() } });
  return res.json({ ok: true, message: "Sesión cerrada" });
}
