import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { optionalAuth } from "./middleware/auth.js";
import shipmentsRouter from "./routes/shipments.js";
import stationsRouter from "./routes/stations.js";
import authRouter from "./routes/auth.js";
import usersRouter from "./routes/users.js";
import dronesRouter from "./routes/drones.js";
import incidentsRouter from "./routes/incidents.js";
import { seedDatabase } from "./seed.js";

const PORT = Number(process.env.PORT) || 5002;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/aero-laguna";

const MAX_CONNECT_ATTEMPTS = 20;
const CONNECT_RETRY_MS = 1500;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsRoot = path.join(__dirname, "../uploads");

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: "6mb" }));
app.use("/uploads", express.static(uploadsRoot));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "Aero-Laguna Drones API" });
});

app.use("/api/auth", authRouter);
app.use(optionalAuth);
app.use("/api/stations", stationsRouter);
app.use("/api/shipments", shipmentsRouter);
app.use("/api/users", usersRouter);
app.use("/api/drones", dronesRouter);
app.use("/api/incidents", incidentsRouter);

mongoose.set("strictQuery", true);

async function connectMongo() {
  let lastErr;
  for (let i = 1; i <= MAX_CONNECT_ATTEMPTS; i++) {
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect().catch(() => {});
      }
      await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10_000 });
      return;
    } catch (err) {
      lastErr = err;
      console.error(`[MongoDB] intento ${i}/${MAX_CONNECT_ATTEMPTS}: ${err.message}`);
      if (i < MAX_CONNECT_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, CONNECT_RETRY_MS));
      }
    }
  }
  console.error(
    "\nNo se pudo conectar a MongoDB. Comprueba:\n" +
      "  • En la raíz del proyecto: `docker compose up -d` (Mongo en el puerto 27017)\n" +
      "  • O que `MONGODB_URI` en server/.env sea correcta (Atlas con red accesible).\n"
  );
  throw lastErr;
}

connectMongo()
  .then(async () => {
    await seedDatabase();
    app.listen(PORT, () => {
      console.log(`API Aero-Laguna en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Error conectando a MongoDB:", err?.message || err);
    process.exit(1);
  });
