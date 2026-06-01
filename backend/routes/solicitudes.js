import express from "express";
import { crearSolicitud, obtenerSolicitudes, actualizarEstado } from "../controllers/solicitudesController.js";

const router = express.Router();

router.post("/", crearSolicitud);
router.get("/", obtenerSolicitudes);
router.put("/:id", actualizarEstado);

export default router;