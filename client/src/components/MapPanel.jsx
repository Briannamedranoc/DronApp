import { useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, Rectangle } from "react-leaflet";
import L from "leaflet";

const centerDefault = [25.532639, -103.435836];
const itlBounds = [
  [25.5278, -103.4381],
  [25.5368, -103.4335],
];

function stationName(stations, id) {
  return stations.find((s) => s.id === id)?.name ?? id;
}

export function MapPanel({ stations, droneState, shipment }) {
  const origin = droneState?.origin;
  const dest = droneState?.destination;
  const pos = droneState?.position;

  const line = useMemo(() => {
    if (origin && dest) return [[origin.lat, origin.lng], [dest.lat, dest.lng]];
    return [];
  }, [origin, dest]);

  const center = pos ? [pos.lat, pos.lng] : origin ? [origin.lat, origin.lng] : centerDefault;

  return (
    <MapContainer
      center={center}
      zoom={17}
      className="map-wrap"
      scrollWheelZoom
      minZoom={16}
      maxZoom={19}
      maxBounds={itlBounds}
      maxBoundsViscosity={1.0}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Rectangle
        bounds={itlBounds}
        pathOptions={{ color: "#1d4ed8", weight: 1.5, fillColor: "#dbeafe", fillOpacity: 0.15 }}
      >
        <Popup>Instituto Tecnologico de La Laguna - zona de operacion simulada</Popup>
      </Rectangle>
      {stations.map((s) => (
        <Marker key={s.id} position={[s.lat, s.lng]} icon={stationIcon}>
          <Popup>{s.name}</Popup>
        </Marker>
      ))}
      {line.length === 2 && <Polyline positions={line} pathOptions={{ color: "#38bdf8", weight: 3, dashArray: "8 6" }} />}
      {pos && (
        <CircleMarker
          center={[pos.lat, pos.lng]}
          radius={10}
          pathOptions={{ color: "#0f172a", fillColor: "#22d3ee", fillOpacity: 0.95, weight: 2 }}
        >
          <Popup>
            Dron simulado
            <br />
            Progreso: {Math.round((pos.progress ?? 0) * 100)}%
            <br />
            Envío: {shipment ? stationName(stations, shipment.originStationId) : ""} →{" "}
            {shipment ? stationName(stations, shipment.destStationId) : ""}
          </Popup>
        </CircleMarker>
      )}
    </MapContainer>
  );
}

const stationIcon = L.divIcon({
  className: "station-dot",
  html: '<span style="display:block;width:14px;height:14px;border-radius:50%;background:#2563eb;border:2px solid #ffffff;box-shadow:0 0 0 2px rgba(37,99,235,0.35)"></span>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});
