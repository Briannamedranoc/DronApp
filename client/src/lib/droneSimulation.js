import { coordsForStation } from "./stationCoords.js";

/** Misma lógica que server/src/simulation.js para movimiento suave en el cliente. */
export function interpolateDronePosition(shipment, stations) {
  if (!shipment) return null;

  const origin = coordsForStation(stations, shipment.originStationId);
  const dest = coordsForStation(stations, shipment.destStationId);
  if (!origin || !dest) return null;

  if (shipment.status === "solicitado" || shipment.status === "preparado") {
    return {
      lat: origin.lat,
      lng: origin.lng,
      phase: shipment.status,
      progress: 0,
    };
  }

  if (shipment.status === "entregado") {
    return {
      lat: dest.lat,
      lng: dest.lng,
      phase: "entregado",
      progress: 1,
    };
  }

  if (shipment.status !== "en_ruta") return null;

  const start = shipment.simulationStartedAt
    ? new Date(shipment.simulationStartedAt).getTime()
    : Date.now();
  const duration = shipment.simulationDurationMs || 120_000;
  const elapsed = Date.now() - start;
  const t = Math.min(1, Math.max(0, elapsed / duration));

  return {
    lat: origin.lat + (dest.lat - origin.lat) * t,
    lng: origin.lng + (dest.lng - origin.lng) * t,
    phase: t >= 1 ? "llegada" : "en_ruta",
    progress: t,
  };
}
