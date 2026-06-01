/** Puntos del campus ITL (Torreón) — coordenadas marcadas a mano para la simulación. */
export const STATIONS = [
  { id: "dir", name: "Dirección", lat: 25.535284, lng: -103.434889 },
  { id: "sist", name: "Sistemas (Ed. 19)", lat: 25.53329, lng: -103.436044 },
  { id: "bib", name: "Biblioteca", lat: 25.529266, lng: -103.436096 },
  { id: "cc", name: "Créditos complementarios", lat: 25.530027, lng: -103.435825 },
  { id: "ed30", name: "Edificio 30", lat: 25.532824, lng: -103.436841 },
  { id: "exp", name: "Explanada", lat: 25.535141, lng: -103.435321 },
];

export function getStation(id) {
  return STATIONS.find((s) => s.id === id) ?? null;
}
