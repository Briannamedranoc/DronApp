import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { DeliveryToast } from "./DeliveryToast.jsx";
import { formatMxDateTime } from "../format.js";
import { useMyDeliveryAlerts } from "../hooks/useMyDeliveryAlerts.js";
import { useShipmentDroneState } from "../hooks/useShipmentDroneState.js";
import { DeliveryEvidence, PickupEvidence } from "./DeliveryEvidence.jsx";
import { IconDrone } from "./icons/Icons.jsx";
import { ShipmentRouteMap } from "./ShipmentRouteMap.jsx";

const TRACKING_STEPS = [
  "Pedido solicitado",
  "Recibido en sucursal",
  "Preparando pedido",
  "Operador toma pedido",
  "Dron en ruta",
  "Pedido entregado",
];

function stationName(stations, id) {
  return stations.find((s) => s.id === id)?.name ?? id;
}

function simulatedStage(shipment, droneState) {
  if (!shipment) return { stepIndex: 0, lineProgress: 0 };
  if (shipment.status === "no_enviado") return { stepIndex: 2, lineProgress: 0.2 };
  if (shipment.status === "solicitado") return { stepIndex: 1, lineProgress: 0.2 };
  if (shipment.status === "preparado") return { stepIndex: 3, lineProgress: 0.55 };
  if (shipment.status === "en_ruta") {
    const routeProgress = Math.max(0, Math.min(1, droneState?.position?.progress ?? 0));
    return {
      stepIndex: routeProgress > 0.9 ? 5 : 4,
      lineProgress: 0.6 + routeProgress * 0.35,
    };
  }
  if (shipment.status === "entregado") return { stepIndex: 5, lineProgress: 1 };
  return { stepIndex: 0, lineProgress: 0 };
}

function rowHaystack(s, stations) {
  return [
    String(s._id),
    s.status ?? "",
    stationName(stations, s.originStationId),
    stationName(stations, s.destStationId),
  ]
    .join(" ")
    .toLowerCase();
}

export function Monitoring() {
  const { user } = useAuth();
  const [stations, setStations] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState(null);
  const [searchText, setSearchText] = useState("");
  const flightPanelRef = useRef(null);

  const { toast, dismissToast } = useMyDeliveryAlerts(shipments, user?.id);

  const selected = shipments.find((s) => String(s._id) === String(selectedId)) ?? null;
  const { droneState } = useShipmentDroneState(selected, stations);
  const stage = simulatedStage(selected, droneState);

  const filteredShipments = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return shipments;
    return shipments.filter((s) => rowHaystack(s, stations).includes(q));
  }, [shipments, searchText, stations]);

  const latestIncidentForSelected = useMemo(() => {
    if (!selectedId || !incidents.length) return null;
    const sid = String(selectedId);
    const list = incidents.filter((i) => i.shipmentId && String(i.shipmentId) === sid);
    return list.length ? list[0] : null;
  }, [incidents, selectedId]);

  const refreshList = useCallback(async () => {
    try {
      setError(null);
      const [st, sh, inc] = await Promise.all([
        api.stations(),
        api.shipments(),
        api.incidents("?mine=true"),
      ]);
      setStations(st);
      setShipments(sh);
      setIncidents(inc);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    refreshList();
    const t = setInterval(refreshList, 5000);
    return () => clearInterval(t);
  }, [refreshList]);

  useEffect(() => {
    if (!filteredShipments.length) {
      setSelectedId(null);
      return;
    }
    const still = filteredShipments.some((s) => String(s._id) === String(selectedId));
    if (!still) setSelectedId(filteredShipments[0]._id);
  }, [filteredShipments, selectedId]);

  const openFlightSimulation = useCallback((id) => {
    setSelectedId(id);
    requestAnimationFrame(() => {
      flightPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }, []);

  return (
    <main className="page page--wide">
      <DeliveryToast toast={toast} onDismiss={dismissToast} />

      <div className="monitor-layout">
        <section className="panel monitor-entregas">
          <h2>Entregas</h2>
          <label className="monitor-search-label">
            <span className="monitor-search-span">Buscar</span>
            <input
              type="search"
              placeholder="ID, estado o ruta…"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              autoComplete="off"
            />
          </label>
          {error && <p className="error">{error}</p>}
          <div className="table-wrap monitor-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID paquete</th>
                  <th>Estado</th>
                  <th>Ruta</th>
                  <th className="monitor-actions-col">Simulación</th>
                </tr>
              </thead>
              <tbody>
                {filteredShipments.map((s) => (
                  <tr
                    key={s._id}
                    role="button"
                    tabIndex={0}
                    className={String(selectedId) === String(s._id) ? "monitor-row-selected" : ""}
                    onClick={() => openFlightSimulation(s._id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openFlightSimulation(s._id);
                      }
                    }}
                  >
                    <td>
                      <code>{s._id}</code>
                    </td>
                    <td>
                      <span className={`badge ${s.status}`}>{s.status.replace("_", " ")}</span>
                    </td>
                    <td>
                      {stationName(stations, s.originStationId)} → {stationName(stations, s.destStationId)}
                    </td>
                    <td className="monitor-ver-vuelo-cell">
                      <button
                        type="button"
                        className="btn secondary small monitor-ver-vuelo-btn"
                        aria-label={`Ver simulación de vuelo del envío ${s._id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openFlightSimulation(s._id);
                        }}
                      >
                        Ver vuelo
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredShipments.length === 0 && (
                  <tr>
                    <td colSpan={4}>{shipments.length === 0 ? "No hay envíos." : "Nada coincide con la búsqueda."}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel monitor-vuelo" ref={flightPanelRef}>
          <h2>Simular vuelo</h2>
          {!selectedId ? (
            <p className="hint">Elige un envío en la tabla (clic en la fila o en «Ver vuelo») o ajusta la búsqueda.</p>
          ) : (
            <>
              {latestIncidentForSelected && (
                <div className="incident-banner" role="status">
                  <strong>Aviso del operador</strong>
                  <p className="incident-banner-title">{latestIncidentForSelected.title}</p>
                  <p className="incident-banner-details">{latestIncidentForSelected.details || "Sin detalle adicional."}</p>
                  <p className="hint incident-banner-meta">
                    {formatMxDateTime(latestIncidentForSelected.createdAt)}
                  </p>
                </div>
              )}

              <ShipmentRouteMap
                key={selectedId}
                shipment={selected}
                stations={stations}
                droneState={droneState}
              />

              {selected?.pickupPhotoFile &&
                ["preparado", "en_ruta", "entregado"].includes(selected?.status) && (
                  <PickupEvidence shipment={selected} />
                )}
              {selected?.status === "entregado" && <DeliveryEvidence shipment={selected} />}

              <section className="delivery-timeline">
                <h3>Seguimiento del pedido</h3>
                <div className="timeline-track">
                  <div className="timeline-progress" style={{ width: `${Math.round(stage.lineProgress * 100)}%` }} />
                  <div
                    className="timeline-drone"
                    style={{ left: `calc(${Math.round(stage.lineProgress * 100)}% - 14px)` }}
                  >
                    <IconDrone size={16} />
                  </div>
                </div>
                <div className="timeline-steps">
                  {TRACKING_STEPS.map((label, idx) => (
                    <div
                      key={label}
                      className={`timeline-step ${
                        idx < stage.stepIndex ? "done" : idx === stage.stepIndex ? "active" : ""
                      }`}
                    >
                      <span>{idx + 1}</span>
                      <p>{label}</p>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
