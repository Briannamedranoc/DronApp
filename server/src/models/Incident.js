import mongoose from "mongoose";

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, maxlength: 200, trim: true },
    details: { type: String, default: "", maxlength: 4000 },
    type: { type: String, enum: ["tecnico", "bloqueo_ruta", "flota", "otro"], default: "otro" },
    shipmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Shipment", default: null },
    resolved: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export const Incident = mongoose.model("Incident", incidentSchema);
