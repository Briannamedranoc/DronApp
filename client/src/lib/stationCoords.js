import { CAMPUS_STATIONS } from "../data/campusStations.js";

/** Coordenadas de una estación por id (API /api/stations o respaldo local). */
export function coordsForStation(stations, stationId) {
  if (!stationId) return null;
  const fromApi = stations?.find((s) => s.id === stationId);
  if (fromApi && Number.isFinite(fromApi.lat) && Number.isFinite(fromApi.lng)) {
    return { lat: fromApi.lat, lng: fromApi.lng };
  }
  const local = CAMPUS_STATIONS.find((s) => s.id === stationId);
  if (local) return { lat: local.lat, lng: local.lng };
  return null;
}

export function stationLabel(stations, stationId) {
  return stations?.find((s) => s.id === stationId)?.name ?? stationId ?? "—";
}
