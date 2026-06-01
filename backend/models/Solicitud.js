import mongoose from "mongoose";

const solicitudSchema = new mongoose.Schema({
  origen: { type: String, required: true },
  destino: { type: String, required: true },
  estado: { 
    type: String, 
    enum: ["Solicitado", "Preparado", "En ruta", "Entregado"],
    default: "Solicitado"
  },
  fecha: { type: Date, default: Date.now }
});

export default mongoose.model("Solicitud", solicitudSchema);