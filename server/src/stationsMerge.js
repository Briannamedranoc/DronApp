import { STATIONS } from "./stations.js";
import { StationConfig } from "./models/StationConfig.js";

export async function listStationsMerged() {
  const configs = await StationConfig.find().lean();
  const map = new Map(configs.map((c) => [c.stationId, c.enabled]));
  return STATIONS.map((s) => ({
    ...s,
    enabled: map.has(s.id) ? map.get(s.id) : true,
  }));
}

export async function isStationEnabled(stationId) {
  const c = await StationConfig.findOne({ stationId });
  if (!c) return true;
  return c.enabled;
}
