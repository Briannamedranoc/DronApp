import mongoose from "mongoose";
import { Router } from "express";
import { Shipment, STATUSES, ACTOR_ROLES } from "../models/Shipment.js";
import { getStation } from "../stations.js";
import { interpolateDronePosition } from "../simulation.js";
import { isStationEnabled } from "../stationsMerge.js";
import { Drone } from "../models/Drone.js";
import { Incident } from "../models/Incident.js";
import { requireAuth, requireSistemas } from "../middleware/auth.js";
import { validateShipmentCreate, validateShipmentPatch } from "../validators.js";
import { removeStoredPhoto, saveDeliveryPhoto, savePickupPhoto } from "../evidencePhoto.js";

const router = Router();

router.use(requireAuth);

router.param("id", (req, res, next, id) => {
  if (!mongoose.Types.ObjectId.isValid(String(id))) {
    return res.status(400).json({ error: "Identificador de envío inválido" });
  }
  next();
});

function shipmentFilter(user) {
  if (["administrador", "sistemas", "operador"].includes(user.role)) return {};
  if (user.role === "direccion") {
    return { $or: [{ userId: user._id }, { requestedByRole: "direccion" }] };
  }
  return { userId: user._id };
}

async function releaseDroneIfDelivered(doc) {
  if (doc.status !== "entregado" || !doc.assignedDroneId) return;
  const d = await Drone.findById(doc.assignedDroneId);
  if (!d) return;
  d.status = "idle";
  d.loadKg = 0;
  d.currentShipmentId = null;
  d.battery = Math.max(0, (d.battery || 0) - 6);
  await d.save();
}

router.get("/", async (req, res) => {
  const mine = req.query.mine === "true";
  const base = mine ? { userId: req.user._id } : shipmentFilter(req.user);
  const q = { ...base };
  const st = String(req.query.status ?? "").trim();
  if (st && STATUSES.includes(st)) q.status = st;

  const list = await Shipment.find(q).sort({ createdAt: -1 }).populate("userId", "name email").lean();
  res.json(list);
});

router.post("/:id/rechazar", requireSistemas, async (req, res) => {
  const reason = String(req.body?.reason ?? "").trim();
  if (!reason) return res.status(400).json({ error: "Indica el motivo por el que no se enviará el pedido." });
  if (reason.length > 2000) return res.status(400).json({ error: "Motivo demasiado largo (máx. 2000 caracteres)." });

  const doc = await Shipment.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: "Envío no encontrado" });
  if (!["solicitado", "preparado"].includes(doc.status)) {
    return res.status(400).json({ error: "Solo se puede cancelar antes de iniciar la ruta (estado solicitado o preparado)." });
  }

  doc.status = "no_enviado";
  doc.notDeliveredReason = reason;
  doc.notDeliveredAt = new Date();
  await doc.save();

  await Incident.create({
    title: "Envío no realizado",
    details: reason,
    type: "otro",
    shipmentId: doc._id,
    createdBy: req.user._id,
  });

  res.json(doc);
});

router.get("/:id/drone-state", async (req, res) => {
  const doc = await Shipment.findOne({ _id: req.params.id, ...shipmentFilter(req.user) });
  if (!doc) return res.status(404).json({ error: "Envío no encontrado" });

  const shipmentObj = doc.toObject();
  const position = interpolateDronePosition(shipmentObj);
  const atDestination =
    doc.status === "en_ruta" && position?.progress != null && position.progress >= 1;
  const drone = doc.assignedDroneId ? await Drone.findById(doc.assignedDroneId).lean() : null;

  res.json({
    shipmentId: doc._id,
    status: doc.status,
    position,
    atDestination,
    assignedDrone: drone,
    origin: getStation(doc.originStationId),
    destination: getStation(doc.destStationId),
  });
});

router.get("/:id", async (req, res) => {
  const doc = await Shipment.findOne({ _id: req.params.id, ...shipmentFilter(req.user) }).lean();
  if (!doc) return res.status(404).json({ error: "Envío no encontrado" });
  res.json(doc);
});

router.post("/", async (req, res) => {
  const role = req.user.role;
  if (!["estudiante", "docente", "direccion", "sistemas", "administrador"].includes(role)) {
    return res.status(403).json({ error: "Rol no autorizado para crear envíos" });
  }

  const v = validateShipmentCreate(req.body);
  if (!v.ok) return res.status(400).json({ error: v.error });
  const b = v.data;

  if (!getStation(b.originStationId) || !getStation(b.destStationId)) {
    return res.status(400).json({ error: "Origen o destino no existen en el campus configurado" });
  }
  if (!(await isStationEnabled(b.originStationId)) || !(await isStationEnabled(b.destStationId))) {
    return res.status(400).json({ error: "Una de las estaciones está deshabilitada por administración" });
  }

  const initialStatus = ["sistemas", "administrador"].includes(role) ? "preparado" : "solicitado";

  let requestedByRole = role;
  if (role === "administrador") {
    requestedByRole =
      b.requestedByRole && ACTOR_ROLES.includes(b.requestedByRole) ? b.requestedByRole : "administrador";
  }

  const senderName = b.senderName || req.user.name;

  const now = new Date();
  const created = await Shipment.create({
    originStationId: b.originStationId,
    destStationId: b.destStationId,
    packageDescription: b.packageDescription,
    weightKg: b.weightKg,
    senderName,
    senderDepartment: b.senderDepartment,
    requestedByRole,
    shipmentKind: b.shipmentKind,
    scheduledFor: b.scheduledFor,
    userId: req.user._id,
    priority: b.priority,
    status: initialStatus,
    requestedAt: now,
  });
  res.status(201).json(created);
});

router.patch("/:id", requireSistemas, async (req, res) => {
  const pv = validateShipmentPatch(req.body);
  if (!pv.ok) return res.status(400).json({ error: pv.error });
  const patch = pv.data;
  if (patch.status === "en_ruta") {
    return res.status(400).json({ error: "Para poner en ruta use POST /shipments/:id/start-route" });
  }
  if (patch.status === "no_enviado") {
    return res.status(400).json({ error: "Para marcar como no enviado use POST /shipments/:id/rechazar con el motivo." });
  }
  if (patch.status === "entregado") {
    return res.status(400).json({
      error: "Para marcar entregado sube la foto con POST /shipments/:id/complete-delivery",
    });
  }
  if (patch.status === "preparado") {
    return res.status(400).json({
      error: "Para marcar preparado sube la foto de recogida con POST /shipments/:id/confirm-pickup",
    });
  }
  const doc = await Shipment.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: "Envío no encontrado" });
  if (doc.status === "no_enviado") {
    return res.status(400).json({ error: "Este pedido ya fue marcado como no enviado." });
  }

  if (patch.packageDescription !== undefined) doc.packageDescription = patch.packageDescription;
  if (patch.weightKg !== undefined) doc.weightKg = patch.weightKg;
  if (patch.senderName !== undefined) doc.senderName = patch.senderName;
  if (patch.senderDepartment !== undefined) doc.senderDepartment = patch.senderDepartment;

  if (patch.status !== undefined) {
    const status = patch.status;
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: `Estado inválido. Use: ${STATUSES.join(", ")}` });
    }
    const order = STATUSES.indexOf(doc.status);
    const nextOrder = STATUSES.indexOf(status);
    if (nextOrder === order) {
      /* noop */
    } else {
      if (nextOrder < order) {
        return res.status(400).json({ error: "No se puede retroceder el estado del envío" });
      }
      if (nextOrder > order + 1) {
        return res.status(400).json({ error: "Avance de estado inválido (un paso a la vez)" });
      }
      doc.status = status;
      if (status === "entregado" && order < STATUSES.indexOf("entregado")) {
        doc.deliveredAt = new Date();
        await releaseDroneIfDelivered(doc);
      }
    }
  }

  await doc.save();
  res.json(doc);
});

router.delete("/:id", requireSistemas, async (req, res) => {
  const doc = await Shipment.findOne({ _id: req.params.id, ...shipmentFilter(req.user) });
  if (!doc) return res.status(404).json({ error: "Envío no encontrado" });
  if (doc.status !== "entregado" && doc.status !== "no_enviado") {
    return res.status(400).json({
      error: "Solo se pueden borrar pedidos cerrados del historial (entregados o marcados como no enviados).",
    });
  }
  await Shipment.deleteOne({ _id: doc._id });
  res.json({ ok: true });
});

router.post("/:id/start-route", requireSistemas, async (req, res) => {
  const doc = await Shipment.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: "Envío no encontrado" });
  if (doc.status !== "preparado") {
    return res.status(400).json({ error: "Solo envíos en estado preparado pueden iniciar ruta" });
  }
  if (!doc.pickupPhotoFile) {
    return res.status(400).json({
      error: "Registra primero la evidencia de recogida del paquete (foto en origen).",
    });
  }
  if (doc.scheduledFor && new Date(doc.scheduledFor) > new Date()) {
    if (req.user.role !== "administrador") {
      return res.status(400).json({
        error: "Envío programado: aún no es la hora. Un administrador puede forzar el envío.",
      });
    }
  }

  const drone = await Drone.findOne({
    status: "idle",
    battery: { $gte: 12 },
    currentShipmentId: null,
  }).sort({ battery: -1 });

  if (!drone) {
    await Incident.create({
      title: "Sin drones disponibles",
      details: "No hay unidades idle con batería suficiente para asignar la ruta.",
      type: "flota",
      shipmentId: doc._id,
      createdBy: req.user._id,
    });
    return res.status(503).json({ error: "Sin drones disponibles; se registró una incidencia automática." });
  }

  doc.status = "en_ruta";
  doc.simulationStartedAt = new Date();
  doc.assignedDroneId = drone._id;
  await doc.save();

  drone.status = "en_ruta";
  drone.currentShipmentId = doc._id;
  drone.loadKg = doc.weightKg || 0;
  await drone.save();

  if (drone.battery < 20) {
    await Incident.create({
      title: "Alerta de batería baja",
      details: `Dron ${drone.code} inició ruta con batería ${drone.battery}%.`,
      type: "tecnico",
      shipmentId: doc._id,
      createdBy: req.user._id,
    });
  }

  res.json(doc);
});

router.post("/:id/confirm-pickup", requireSistemas, async (req, res) => {
  const doc = await Shipment.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: "Envío no encontrado" });

  const dataUrl = String(req.body?.imageDataUrl ?? req.body?.photo ?? "").trim();
  if (!dataUrl) {
    return res.status(400).json({ error: "Sube una foto del paquete al recogerlo en origen." });
  }
  if (doc.status !== "solicitado") {
    return res.status(400).json({
      error: "Solo puedes confirmar recogida con foto cuando el pedido está en estado solicitado.",
    });
  }

  try {
    if (doc.pickupPhotoFile) await removeStoredPhoto(doc.pickupPhotoFile);
    const saved = await savePickupPhoto(doc._id, dataUrl);
    doc.pickupPhotoFile = saved.url;
    doc.pickupPhotoUploadedAt = new Date();
    doc.pickupPhotoBy = req.user._id;
    doc.status = "preparado";
    await doc.save();
    res.json(doc.toObject());
  } catch (err) {
    return res.status(400).json({ error: err?.message || "No se pudo guardar la foto de recogida" });
  }
});

router.post("/:id/pickup-evidence", requireSistemas, async (req, res) => {
  const doc = await Shipment.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: "Envío no encontrado" });

  const dataUrl = String(req.body?.imageDataUrl ?? req.body?.photo ?? "").trim();
  if (!dataUrl) {
    return res.status(400).json({ error: "Sube una foto del paquete recogido." });
  }
  if (!["solicitado", "preparado"].includes(doc.status)) {
    return res.status(400).json({
      error: "La evidencia de recogida solo aplica antes de iniciar la ruta.",
    });
  }

  try {
    if (doc.pickupPhotoFile) await removeStoredPhoto(doc.pickupPhotoFile);
    const saved = await savePickupPhoto(doc._id, dataUrl);
    doc.pickupPhotoFile = saved.url;
    doc.pickupPhotoUploadedAt = new Date();
    doc.pickupPhotoBy = req.user._id;
    await doc.save();
    res.json(doc.toObject());
  } catch (err) {
    return res.status(400).json({ error: err?.message || "No se pudo guardar la foto" });
  }
});

router.post("/:id/complete-delivery", requireSistemas, async (req, res) => {
  const doc = await Shipment.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: "Envío no encontrado" });

  const dataUrl = String(req.body?.imageDataUrl ?? req.body?.photo ?? "").trim();
  if (!dataUrl) {
    return res.status(400).json({ error: "Sube una foto de evidencia en el punto de entrega." });
  }

  if (!["en_ruta", "entregado"].includes(doc.status)) {
    return res.status(400).json({
      error: "Solo se puede registrar entrega con foto cuando el dron está en ruta o pendiente de evidencia.",
    });
  }

  const pos = doc.status === "en_ruta" ? interpolateDronePosition(doc.toObject()) : null;
  if (doc.status === "en_ruta" && (pos?.progress ?? 0) < 0.85) {
    return res.status(400).json({
      error: "El dron aún no ha llegado al destino. Espera a que el progreso de ruta sea mayor al 85%.",
    });
  }

  try {
    if (doc.deliveryPhotoFile) await removeStoredPhoto(doc.deliveryPhotoFile);
    const saved = await saveDeliveryPhoto(doc._id, dataUrl);
    doc.deliveryPhotoFile = saved.url;
    doc.deliveryPhotoUploadedAt = new Date();
    doc.deliveryPhotoBy = req.user._id;
    if (doc.status !== "entregado") {
      doc.status = "entregado";
      doc.deliveredAt = new Date();
    }
    await doc.save();
    await releaseDroneIfDelivered(doc);
    res.json(doc.toObject());
  } catch (err) {
    return res.status(400).json({ error: err?.message || "No se pudo guardar la foto" });
  }
});

router.post("/:id/confirm-receipt", async (req, res) => {
  const doc = await Shipment.findOne({ _id: req.params.id, ...shipmentFilter(req.user) });
  if (!doc) return res.status(404).json({ error: "Envío no encontrado" });
  if (doc.receiverConfirmedAt) {
    return res.status(400).json({ error: "La recepción ya fue confirmada anteriormente" });
  }
  if (doc.status !== "entregado") {
    return res.status(400).json({ error: "Solo se puede confirmar cuando el envío está entregado" });
  }
  if (doc.userId && !doc.userId.equals(req.user._id) && req.user.role !== "administrador") {
    return res.status(403).json({ error: "Solo el solicitante puede confirmar recepción" });
  }
  if (!doc.userId && req.user.role !== "administrador") {
    return res.status(403).json({ error: "Solo el solicitante puede confirmar recepción" });
  }
  doc.receiverConfirmedAt = new Date();
  await doc.save();
  res.json({
    ok: true,
    message: "Entrega confirmada. Evidencia digital registrada.",
    shipment: doc,
    receipt: {
      id: String(doc._id),
      confirmedAt: doc.receiverConfirmedAt,
      deliveredAt: doc.deliveredAt,
    },
  });
});

export default router;
