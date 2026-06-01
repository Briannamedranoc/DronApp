import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS = path.join(__dirname, "../uploads");

export const PICKUP_UPLOAD_DIR = path.join(UPLOADS, "pickups");
export const DELIVERY_UPLOAD_DIR = path.join(UPLOADS, "deliveries");

function parseImageDataUrl(dataUrl) {
  const raw = String(dataUrl ?? "").trim();
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(raw);
  if (!match) {
    throw new Error("Formato de imagen inválido. Usa una foto JPG o PNG desde el dispositivo.");
  }
  const ext = match[1].toLowerCase() === "png" ? "png" : match[1].toLowerCase() === "webp" ? "webp" : "jpg";
  const buf = Buffer.from(match[2], "base64");
  if (buf.length > 4_000_000) throw new Error("Imagen demasiado grande (máximo 4 MB).");
  if (buf.length < 100) throw new Error("Archivo de imagen vacío o corrupto.");
  return { ext, buf };
}

async function saveToDir(dir, shipmentId, dataUrl, label) {
  const { ext, buf } = parseImageDataUrl(dataUrl);
  await fs.mkdir(dir, { recursive: true });
  const filename = `${String(shipmentId)}.${ext}`;
  await fs.writeFile(path.join(dir, filename), buf);
  const folder = path.basename(dir);
  return { filename, url: `/uploads/${folder}/${filename}` };
}

export async function savePickupPhoto(shipmentId, dataUrl) {
  return saveToDir(PICKUP_UPLOAD_DIR, shipmentId, dataUrl, "pickup");
}

export async function saveDeliveryPhoto(shipmentId, dataUrl) {
  return saveToDir(DELIVERY_UPLOAD_DIR, shipmentId, dataUrl, "delivery");
}

export async function removeStoredPhoto(fileRef) {
  if (!fileRef) return;
  const raw = String(fileRef).trim();
  const safe = path.basename(raw.includes("/") ? raw.split("/").pop() : raw);
  const inPickup = raw.includes("pickups");
  const inDelivery = raw.includes("deliveries");
  const base = inPickup ? PICKUP_UPLOAD_DIR : inDelivery ? DELIVERY_UPLOAD_DIR : DELIVERY_UPLOAD_DIR;
  try {
    await fs.unlink(path.join(base, safe));
  } catch {
    try {
      await fs.unlink(path.join(PICKUP_UPLOAD_DIR, safe));
    } catch {
      try {
        await fs.unlink(path.join(DELIVERY_UPLOAD_DIR, safe));
      } catch {
        /* no existe */
      }
    }
  }
}
