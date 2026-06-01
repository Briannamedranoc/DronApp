import mongoose from "mongoose";

const STATUSES = ["solicitado", "preparado", "en_ruta", "entregado", "no_enviado"];
const ACTOR_ROLES = ["direccion", "sistemas", "estudiante", "docente", "administrador"];
const SHIPMENT_KINDS = ["envio_oficina", "recepcion_oficial", "material_evaluacion", "institucional"];

const shipmentSchema = new mongoose.Schema(
  {
    originStationId: { type: String, required: true, maxlength: 64, trim: true },
    destStationId: { type: String, required: true, maxlength: 64, trim: true },
    packageDescription: { type: String, default: "", maxlength: 2000 },
    weightKg: { type: Number, min: 0, max: 2, default: 0.5 },
    senderName: { type: String, default: "", maxlength: 120 },
    senderDepartment: { type: String, default: "", maxlength: 120 },
    requestedByRole: { type: String, enum: ACTOR_ROLES, required: true },
    shipmentKind: { type: String, enum: SHIPMENT_KINDS, default: "institucional" },
    scheduledFor: { type: Date, default: null },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    assignedDroneId: { type: mongoose.Schema.Types.ObjectId, ref: "Drone", default: null },
    receiverConfirmedAt: { type: Date, default: null },
    priority: { type: String, enum: ["normal", "urgente", "institucional"], default: "normal" },
    status: { type: String, enum: STATUSES, default: "solicitado" },
    /** Hora en que el usuario registró la solicitud (explícito en BD; en documentos viejos usar createdAt). */
    requestedAt: { type: Date, default: null },
    simulationStartedAt: { type: Date, default: null },
    simulationDurationMs: { type: Number, default: 120_000 },
    /** Hora en que el envío quedó entregado (operador o simulación automática). */
    deliveredAt: { type: Date, default: null },
    /** Foto al recoger el paquete en origen (operador). */
    pickupPhotoFile: { type: String, default: "", maxlength: 256 },
    pickupPhotoUploadedAt: { type: Date, default: null },
    pickupPhotoBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    /** Archivo en server/uploads/deliveries (ej. {id}.jpg). */
    deliveryPhotoFile: { type: String, default: "", maxlength: 256 },
    deliveryPhotoUploadedAt: { type: Date, default: null },
    deliveryPhotoBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    /** Operador rechaza envío antes de ruta (peso, etc.). */
    notDeliveredReason: { type: String, default: "", maxlength: 2000 },
    notDeliveredAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Shipment = mongoose.model("Shipment", shipmentSchema);
export { STATUSES, ACTOR_ROLES, SHIPMENT_KINDS };
