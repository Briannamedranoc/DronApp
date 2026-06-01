import { User } from "./models/User.js";
import { StationConfig } from "./models/StationConfig.js";
import { Drone } from "./models/Drone.js";
import { STATIONS } from "./stations.js";
import { hashPassword } from "./security.js";

const DEMO_PASSWORD = "demo123";

export async function seedDatabase() {
  for (const s of STATIONS) {
    await StationConfig.updateOne({ stationId: s.id }, { $setOnInsert: { stationId: s.id, enabled: true } }, { upsert: true });
  }

  const drones = [
    { code: "D1", label: "Aero-Laguna 1", status: "idle", battery: 94, loadKg: 0 },
    { code: "D2", label: "Aero-Laguna 2", status: "idle", battery: 88, loadKg: 0 },
    { code: "D3", label: "Aero-Laguna 3", status: "mantenimiento", battery: 40, loadKg: 0 },
  ];
  for (const d of drones) {
    await Drone.updateOne({ code: d.code }, { $setOnInsert: d }, { upsert: true });
  }

  const users = [
    { email: "admin@itl.edu.mx", name: "Admin Sistema", role: "administrador" },
    { email: "estudiante@itl.edu.mx", name: "María Estudiante", role: "estudiante" },
    { email: "docente@itl.edu.mx", name: "Prof. López", role: "docente" },
    { email: "direccion@itl.edu.mx", name: "Dirección General", role: "direccion" },
    { email: "sistemas@itl.edu.mx", name: "Coord. Sistemas", role: "sistemas" },
    { email: "operador@itl.edu.mx", name: "Operador Dron ITL", role: "operador" },
  ];
  const customAdminEmail = String(process.env.APP_ADMIN_EMAIL || "").toLowerCase().trim();
  const customAdminName = String(process.env.APP_ADMIN_NAME || "Brianna").trim();
  const customAdminPassword = String(process.env.APP_ADMIN_PASSWORD || DEMO_PASSWORD);
  if (customAdminEmail) {
    users.push({ email: customAdminEmail, name: customAdminName, role: "administrador", password: customAdminPassword });
  }

  for (const u of users) {
    const plain = u.password || DEMO_PASSWORD;
    const cred = hashPassword(plain);
    await User.updateOne(
      { email: u.email },
      {
        $set: {
          name: u.name,
          role: u.role,
          passwordHash: cred.passwordHash,
          passwordSalt: cred.passwordSalt,
          passwordUpdatedAt: new Date(),
          disabled: false,
        },
      },
      { upsert: true }
    );
  }

  console.log("Seed: usuarios listos (incluye admin configurable por .env), estaciones y drones.");
}
