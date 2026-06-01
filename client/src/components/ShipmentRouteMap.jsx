import { useMemo } from "react";
import { getGoogleMapsApiKey } from "../lib/googleMapsLoader.js";
import { formatRouteProgress } from "../format.js";
import { coordsForStation, stationLabel } from "../lib/stationCoords.js";
import { MapPanel } from "./MapPanel.jsx";
import { MapView } from "./MapView.jsx";
import { StreetView } from "./StreetView.jsx";

/**
 * Mapa del envío seleccionado: origen/destino de la solicitud + posición del dron en monitoreo.
 */
export function ShipmentRouteMap({ shipment, stations, droneState }) {
  const hasGoogleKey = Boolean(getGoogleMapsApiKey());

  const origin = useMemo(() => {
    if (droneState?.origin) return droneState.origin;
    return coordsForStation(stations, shipment?.originStationId);
  }, [droneState?.origin, stations, shipment?.originStationId]);

  const destination = useMemo(() => {
    if (droneState?.destination) return droneState.destination;
    return coordsForStation(stations, shipment?.destStationId);
  }, [droneState?.destination, stations, shipment?.destStationId]);

  const dronePosition = useMemo(() => {
    const p = droneState?.position;
    if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return null;
    return { lat: p.lat, lng: p.lng };
  }, [droneState?.position?.lat, droneState?.position?.lng]);

  if (!shipment) return null;

  const originName = stationLabel(stations, shipment.originStationId);
  const destName = stationLabel(stations, shipment.destStationId);

  if (!hasGoogleKey) {
    return (
      <>
        <p className="hint monitor-route-meta">
          Ruta del envío: <strong>{originName}</strong> → <strong>{destName}</strong> (mapa OpenStreetMap; agrega{" "}
          <code>VITE_GOOGLE_MAPS_API_KEY</code> para Google Maps).
        </p>
        <MapPanel stations={stations} droneState={droneState} shipment={shipment} />
      </>
    );
  }

  return (
    <div className="shipment-route-map">
      <p className="monitor-route-meta">
        Ruta del envío solicitado: <strong>{originName}</strong> → <strong>{destName}</strong>
        {dronePosition != null && (
          <span className="monitor-route-progress">
            {" "}
            · Dron {formatRouteProgress(droneState.position.progress)}%
          </span>
        )}
      </p>

      <MapView
        key={String(shipment._id)}
        origin={origin}
        destination={destination}
        dronePosition={dronePosition}
        className="map-view--monitor"
      />

      <div className="monitor-street-grid">
        <StreetView
          position={origin}
          label="Origen"
          place={originName}
          className="street-view--origen"
          title={`Origen · ${originName}`}
        />
        <StreetView
          position={destination}
          label="Destino"
          place={destName}
          className="street-view--destino"
          title={`Destino · ${destName}`}
        />
      </div>
    </div>
  );
}
