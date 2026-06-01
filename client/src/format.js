/** Fecha/hora legible para México (UI). */
export function formatMxDateTime(value) {
  if (value == null || value === "") return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
}

/** Hora de solicitud: campo explícito o createdAt en documentos antiguos. */
export function shipmentRequestedAt(s) {
  return s?.requestedAt ?? s?.createdAt ?? null;
}

/** ID corto para tablas y tarjetas (últimos 8 caracteres). */
export function shortShipmentId(id) {
  const s = String(id ?? "");
  if (s.length <= 10) return s;
  return s.slice(-8);
}

/** Porcentaje de ruta con un decimal. */
export function formatRouteProgress(progress) {
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  return (p * 100).toFixed(1);
}
