import { Router } from "express";
import { Drone } from "../models/Drone.js";
import { Shipment } from "../models/Shipment.js";
import { interpolateDronePosition } from "../simulation.js";
import { requireAuth, requireAdmin, optionalAuth } from "../middleware/auth.js";
import { validateObjectIdParam } from "../middleware/validateObjectIdParam.js";
import { validateDronePatch } from "../validators.js";

const router = Router();

router.use(optionalAuth);
router.use(requireAuth);

router.get("/", async (_req, res) => {
  const drones = await Drone.find().sort({ code: 1 }).lean();
  const enriched = await Promise.all(
    drones.map(async (d) => {
      let position = null;
      if (d.currentShipmentId) {
        const sh = await Shipment.findById(d.currentShipmentId).lean();
        if (sh) position = interpolateDronePosition(sh);
      }
      return { ...d, position };
    })
  );
  res.json(enriched);
});

router.patch("/:id", validateObjectIdParam("id"), requireAdmin, async (req, res) => {
  const v = validateDronePatch(req.body);
  if (!v.ok) return res.status(400).json({ error: v.error });
  if (Object.keys(v.data).length === 0) {
    return res.status(400).json({ error: "Envía status, battery o mantenimiento: true" });
  }
  const doc = await Drone.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: "Dron no encontrado" });
  if (v.data.status !== undefined) doc.status = v.data.status;
  if (v.data.battery !== undefined) doc.battery = v.data.battery;
  if (v.data.mantenimiento) doc.status = "mantenimiento";
  await doc.save();
  res.json(doc);
});

export default router;
