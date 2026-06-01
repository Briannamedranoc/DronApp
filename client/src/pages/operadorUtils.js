import { formatMxDateTime, shipmentRequestedAt } from "../format.js";

export function stationName(stations, id) {
  return stations.find((s) => s.id === id)?.name ?? id;
}

/** Etiqueta legible para badges de estado de envío. */
export function formatShipmentStatus(status) {
  const key = String(status ?? "");
  const labels = {
    solicitado: "Solicitado",
    preparado: "Preparado",
    en_ruta: "En ruta",
    entregado: "Entregado",
    no_enviado: "No enviado",
  };
  return labels[key] || key.replace(/_/g, " ") || "—";
}

/** Cuenta que registró el envío (si la API envía userId poblado). */
export function formatAccountUser(s) {
  const u = s.userId;
  if (u && typeof u === "object" && (u.name || u.email)) {
    const parts = [String(u.name || "").trim(), String(u.email || "").trim()].filter(Boolean);
    return parts.join(" · ") || "—";
  }
  return "—";
}

export function haystackForSearch(s, stations) {
  const u = s.userId;
  const account =
    u && typeof u === "object" ? [u.name ?? "", u.email ?? ""].join(" ") : String(u ?? "");
  return [
    String(s._id ?? ""),
    account,
    s.senderName ?? "",
    s.senderDepartment ?? "",
    s.packageDescription ?? "",
    s.requestedByRole ?? "",
    s.notDeliveredReason ?? "",
    formatMxDateTime(shipmentRequestedAt(s)),
    formatMxDateTime(s.deliveredAt),
    formatMxDateTime(s.notDeliveredAt),
    stationName(stations, s.originStationId),
    stationName(stations, s.destStationId),
    s.status ?? "",
    String(s.weightKg ?? ""),
  ]
    .join(" ")
    .toLowerCase();
}

export function dayStart(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

export function dayEnd(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x.getTime();
}

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
