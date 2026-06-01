import { Router } from "express";
import { Incident } from "../models/Incident.js";
import { Shipment } from "../models/Shipment.js";
import { optionalAuth, requireAuth, requireAdmin } from "../middleware/auth.js";
import { validateObjectIdParam } from "../middleware/validateObjectIdParam.js";
import { validateIncidentCreate } from "../validators.js";

const router = Router();

router.use(optionalAuth);

/** Misma visibilidad de envíos que en shipments (para avisos del operador al solicitante). */
function shipmentVisibilityFilter(user) {
  if (["administrador", "sistemas", "operador"].includes(user.role)) return {};
  if (user.role === "direccion") {
    return { $or: [{ userId: user._id }, { requestedByRole: "direccion" }] };
  }
  return { userId: user._id };
}

router.get("/", requireAuth, async (req, res) => {
  if (req.query.mine === "true") {
    if (["administrador", "sistemas", "operador"].includes(req.user.role)) {
      const list = await Incident.find().sort({ createdAt: -1 }).limit(200).lean();
      return res.json(list);
    }
    const ids = await Shipment.find(shipmentVisibilityFilter(req.user)).distinct("_id");
    const list = await Incident.find({ shipmentId: { $in: ids } })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    return res.json(list);
  }
  if (req.user.role === "administrador") {
    const list = await Incident.find().sort({ createdAt: -1 }).limit(200).lean();
    return res.json(list);
  }
  const list = await Incident.find({ resolved: false }).sort({ createdAt: -1 }).limit(50).lean();
  res.json(list);
});

router.post("/", requireAuth, async (req, res) => {
  const v = validateIncidentCreate(req.body);
  if (!v.ok) return res.status(400).json({ error: v.error });
  const { title, details, type, shipmentId } = v.data;
  const inc = await Incident.create({
    title,
    details,
    type,
    shipmentId,
    createdBy: req.user._id,
  });
  res.status(201).json(inc);
});

router.patch("/:id", validateObjectIdParam("id"), requireAuth, requireAdmin, async (req, res) => {
  if (req.body == null || typeof req.body !== "object") {
    return res.status(400).json({ error: "Cuerpo JSON requerido" });
  }
  const extra = Object.keys(req.body).filter((k) => k !== "resolved");
  if (extra.length) {
    return res.status(400).json({ error: "Solo se permite el campo resolved" });
  }
  const { resolved } = req.body;
  const doc = await Incident.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: "Incidencia no encontrada" });
  if (resolved === undefined) {
    return res.status(400).json({ error: "Se requiere resolved (true o false)" });
  }
  if (typeof resolved !== "boolean") {
    return res.status(400).json({ error: "resolved debe ser true o false" });
  }
  doc.resolved = resolved;
  await doc.save();
  res.json(doc);
});

export default router;
