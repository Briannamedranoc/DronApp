import express from "express";
import cors from "cors";
import "./config/db.js";
import solicitudRoutes from "./routes/solicitudes.js";
import authRoutes from "./routes/auth.js";
import { optionalAuth } from "./middleware/auth.js";

const app = express();

app.use(cors());
app.use(express.json());

// Rutas
app.use("/api/auth", authRoutes);
app.use(optionalAuth);
app.use("/api/solicitudes", solicitudRoutes);

const PORT = 4000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});