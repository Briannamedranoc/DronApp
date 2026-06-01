import Solicitud from "../models/Solicitud.js";

// Crear una solicitud
export const crearSolicitud = async (req, res) => {
  try {
    const solicitud = new Solicitud(req.body);
    await solicitud.save();
    res.json(solicitud);
  } catch (error) {
    res.status(500).json({ error: "Error al crear la solicitud" });
  }
};

// Obtener todas las solicitudes
export const obtenerSolicitudes = async (req, res) => {
  const solicitudes = await Solicitud.find();
  res.json(solicitudes);
};

// Actualizar estado (Preparado, En ruta, Entregado)
export const actualizarEstado = async (req, res) => {
  try {
    const solicitud = await Solicitud.findByIdAndUpdate(
      req.params.id,
      { estado: req.body.estado },
      { new: true }
    );
    res.json(solicitud);
  } catch (error) {
    res.status(500).json({ error: "Error al actualizar el estado" });
  }
};