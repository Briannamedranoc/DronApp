import { Router } from "express";
import { User, ROLES } from "../models/User.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { validateObjectIdParam } from "../middleware/validateObjectIdParam.js";
import { validateUserCreate, validateUserPatch } from "../validators.js";
import { hashPassword } from "../security.js";

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

router.get("/", async (_req, res) => {
  const list = await User.find().select("-password").sort({ email: 1 }).lean();
  res.json(list);
});

router.post("/", async (req, res) => {
  const v = validateUserCreate(req.body);
  if (!v.ok) return res.status(400).json({ error: v.error });
  const { email, name, role, password, disabled } = v.data;
  if (!ROLES.includes(role)) return res.status(400).json({ error: "Rol inválido" });
  try {
    const cred = hashPassword(password);
    const created = await User.create({
      email,
      name,
      role,
      passwordHash: cred.passwordHash,
      passwordSalt: cred.passwordSalt,
      passwordUpdatedAt: new Date(),
      disabled,
    });
    const u = created.toObject();
    delete u.password;
    res.status(201).json(u);
  } catch (e) {
    if (e.code === 11000) return res.status(400).json({ error: "Email ya registrado" });
    throw e;
  }
});

router.patch("/:id", validateObjectIdParam("id"), async (req, res) => {
  const v = validateUserPatch(req.body);
  if (!v.ok) return res.status(400).json({ error: v.error });
  if (Object.keys(v.data).length === 0) {
    return res.status(400).json({ error: "No hay campos válidos para actualizar" });
  }
  const doc = await User.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: "Usuario no encontrado" });
  if (v.data.name !== undefined) doc.name = v.data.name;
  if (v.data.role !== undefined) {
    if (!ROLES.includes(v.data.role)) return res.status(400).json({ error: "Rol inválido" });
    doc.role = v.data.role;
  }
  if (v.data.password !== undefined) {
    const cred = hashPassword(v.data.password);
    doc.passwordHash = cred.passwordHash;
    doc.passwordSalt = cred.passwordSalt;
    doc.passwordUpdatedAt = new Date();
  }
  if (v.data.disabled !== undefined) doc.disabled = v.data.disabled;
  await doc.save();
  const u = doc.toObject();
  delete u.password;
  res.json(u);
});

export default router;
