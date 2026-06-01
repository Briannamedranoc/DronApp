import mongoose from "mongoose";

const droneSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    label: { type: String, required: true },
    status: { type: String, enum: ["idle", "en_ruta", "mantenimiento", "descarga"], default: "idle" },
    battery: { type: Number, default: 100, min: 0, max: 100 },
    loadKg: { type: Number, default: 0, min: 0, max: 2 },
    currentShipmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Shipment", default: null },
  },
  { timestamps: true }
);

export const Drone = mongoose.model("Drone", droneSchema);
