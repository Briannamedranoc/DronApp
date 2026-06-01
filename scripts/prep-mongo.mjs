/**
 * Si server/.env usa Mongo local, intenta `docker compose up -d` y espera al puerto 27017.
 * Si usas Atlas (mongodb+srv), no hace nada.
 * Si tras el tiempo de espera no hay Mongo local, sale con código 1 y mensaje claro.
 */
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const repoRoot = path.join(__dirname, "..");

function hasDockerCompose() {
  return (
    spawnSync("docker", ["compose", "version"], { stdio: "ignore" }).status === 0 ||
    spawnSync("docker-compose", ["version"], { stdio: "ignore" }).status === 0
  );
}

function dockerComposeUp() {
  const r1 = spawnSync("docker", ["compose", "up", "-d"], { cwd: repoRoot, stdio: "inherit" });
  if (r1.status === 0) return true;
  const r2 = spawnSync("docker-compose", ["up", "-d"], { cwd: repoRoot, stdio: "inherit" });
  return r2.status === 0;
}

function readMongodbUri() {
  const envFile = path.join(__dirname, "../server/.env");
  try {
    const raw = fs.readFileSync(envFile, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*MONGODB_URI\s*=\s*(.+)\s*$/i);
      if (!m) continue;
      let v = m[1].trim().replace(/^["']|["']$/g, "");
      const hash = v.indexOf("#");
      if (hash >= 0) v = v.slice(0, hash).trim();
      return v;
    }
  } catch {
    /* sin .env */
  }
  return "mongodb://127.0.0.1:27017/aero-laguna";
}

function expectsLocalMongo(uri) {
  if (/^mongodb\+srv:/i.test(uri)) return false;
  return /127\.0\.0\.1|localhost/i.test(uri);
}

function waitForPort(host, port, { timeoutMs = 30000, intervalMs = 400 } = {}) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const socket = net.createConnection({ host, port }, () => {
        socket.end();
        resolve();
      });
      socket.on("error", () => {
        socket.destroy();
        if (Date.now() >= deadline) {
          reject(new Error("timeout"));
          return;
        }
        setTimeout(tryOnce, intervalMs);
      });
    };
    tryOnce();
  });
}

const uri = readMongodbUri();

if (!expectsLocalMongo(uri)) {
  console.log("[prep-mongo] MONGODB_URI no apunta a Mongo local; no se levanta contenedor aquí.");
  process.exit(0);
}

if (hasDockerCompose()) {
  if (!dockerComposeUp()) {
    console.warn("[prep-mongo] docker compose up -d falló. ¿Docker Desktop encendido?");
  }
} else {
  console.warn("[prep-mongo] Docker no está en el PATH. Si Mongo ya corre en 27017, se continúa.");
}

try {
  await waitForPort("127.0.0.1", 27017, { timeoutMs: 35000, intervalMs: 500 });
  console.log("[prep-mongo] MongoDB listo en 127.0.0.1:27017");
  process.exit(0);
} catch {
  console.error("\n[prep-mongo] No hay MongoDB escuchando en 127.0.0.1:27017.");
  console.error("  1) Abre Docker Desktop y en la raíz del proyecto ejecuta:  docker compose up -d");
  console.error("  2) O instala MongoDB local y deja el servicio en el puerto 27017.");
  console.error("  3) O cambia MONGODB_URI en server/.env a tu cluster (mongodb+srv://…).\n");
  process.exit(1);
}
