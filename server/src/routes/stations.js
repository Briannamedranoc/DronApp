import { Router } from "express";
import { StationConfig } from "../models/StationConfig.js";
import { listStationsMerged } from "../stationsMerge.js";
import { STATIONS } from "../stations.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/", async (_req, res) => {
  const list = await listStationsMerged();
  res.json(list);
});

router.patch("/:stationId", requireAuth, requireAdmin, async (req, res) => {
  const sid = String(req.params.stationId || "").trim();
  if (!STATIONS.some((s) => s.id === sid)) {
    return res.status(400).json({ error: "Identificador de estación inválido" });
  }
  const { enabled } = req.body;
  if (typeof enabled !== "boolean") return res.status(400).json({ error: "enabled debe ser true o false" });
  await StationConfig.findOneAndUpdate(
    { stationId: sid },
    { $set: { stationId: sid, enabled } },
    { upsert: true, new: true }
  );
  res.json(await listStationsMerged());
});

export default router;
