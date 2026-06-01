import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Lee PORT desde server/.env para alinear el proxy sin duplicar números a mano. */
function readServerPort() {
  const envFile = path.resolve(__dirname, "../server/.env");
  try {
    const raw = fs.readFileSync(envFile, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*PORT\s*=\s*(\d+)\s*$/i);
      if (m) return Number(m[1]);
    }
  } catch {
    /* sin archivo */
  }
  return null;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const port = env.VITE_API_PORT ? Number(env.VITE_API_PORT) : readServerPort() ?? 5002;
  const apiTarget = env.VITE_API_PROXY || `http://127.0.0.1:${port}`;

  // Una sola línea al arrancar Vite; ayuda a ver si el proxy apunta al puerto correcto.
  process.stdout.write(`[vite] /api -> ${apiTarget}\n`);

  return {
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: false,
      proxy: {
        "/api": {
          target: apiTarget,
          changeOrigin: true,
        },
        "/uploads": {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
    preview: {
      port: 4173,
      proxy: {
        "/api": {
          target: apiTarget,
          changeOrigin: true,
        },
        "/uploads": {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
