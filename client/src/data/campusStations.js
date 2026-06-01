/** Mismos puntos que server/src/stations.js — geocoding local sin Google. */
export const CAMPUS_STATIONS = [
  { id: "dir", name: "Dirección", lat: 25.535284, lng: -103.434889 },
  { id: "sist", name: "Sistemas (Ed. 19)", lat: 25.53329, lng: -103.436044 },
  { id: "bib", name: "Biblioteca", lat: 25.529266, lng: -103.436096 },
  { id: "cc", name: "Créditos complementarios", lat: 25.530027, lng: -103.435825 },
  { id: "ed30", name: "Edificio 30", lat: 25.532824, lng: -103.436841 },
  { id: "exp", name: "Explanada", lat: 25.535141, lng: -103.435321 },
];

const ALIASES = [
  ["dir", ["direccion", "dirección", "direccion general"]],
  ["sist", ["sistemas", "ed 19", "ed. 19", "edificio 19", "edificio 19 sistemas", "edificio 19 - sistemas", "depto sistemas", "departamento de sistemas"]],
  ["bib", ["biblioteca", "biblio"]],
  ["cc", ["creditos", "créditos", "creditos complementarios", "créditos complementarios"]],
  ["ed30", ["edificio 30", "ed 30", "ed. 30"]],
  ["exp", ["explanada", "plaza", "entrada"]],
];

function normalize(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Si el texto coincide con un punto del campus ITL, devuelve coordenadas sin Geocoding API. */
export function matchCampusStation(address) {
  const q = normalize(address);
  if (!q) return null;

  for (const station of CAMPUS_STATIONS) {
    const name = normalize(station.name);
    if (q === name || q.includes(name) || name.includes(q)) {
      return {
        lat: station.lat,
        lng: station.lng,
        formatted: `${station.name} (campus ITL)`,
        source: "campus",
      };
    }
  }

  for (const [id, keys] of ALIASES) {
    const station = CAMPUS_STATIONS.find((s) => s.id === id);
    if (!station) continue;
    for (const key of keys) {
      const k = normalize(key);
      if (q === k || q.includes(k) || k.includes(q)) {
        return {
          lat: station.lat,
          lng: station.lng,
          formatted: `${station.name} (campus ITL)`,
          source: "campus",
        };
      }
    }
  }

  return null;
}
