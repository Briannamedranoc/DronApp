import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";
import { ShipmentTrackingPanel } from "../components/ShipmentTrackingPanel.jsx";
import { formatMxDateTime, shipmentRequestedAt } from "../format.js";
import { useShipmentDroneState } from "../hooks/useShipmentDroneState.js";

function stationName(stations, id) {
  return stations.find((s) => s.id === id)?.name ?? id;
}

/** Texto que identifica la solicitud para el usuario. */
function nombreSolicitud(s) {
  const desc = String(s.packageDescription ?? "").trim();
  if (desc) return desc.length > 80 ? `${desc.slice(0, 77)}…` : desc;
  const name = String(s.senderName ?? "").trim();
  return name || "—";
}

const TRACKABLE = new Set(["entregado", "en_ruta", "preparado"]);

export function UsuarioHistorial() {
  const [stations, setStations] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const detailRef = useRef(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [st, sh, inc] = await Promise.all([
        api.stations(),
        api.shipments("?mine=true"),
        api.incidents("?mine=true"),
      ]);
      setStations(st.filter((x) => x.enabled !== false));
      setShipments(sh);
      setIncidents(inc);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  const incidentsByShipment = useMemo(() => {
    const m = {};
    for (const inc of incidents) {
      if (!inc.shipmentId) continue;
      const sid = String(inc.shipmentId);
      if (!m[sid]) m[sid] = [];
      m[sid].push(inc);
    }
    for (const sid of Object.keys(m)) {
      m[sid].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }
    return m;
  }, [incidents]);

  const sortedShipments = useMemo(() => {
    return [...shipments].sort((a, b) => {
      const ta = new Date(a.createdAt ?? 0).getTime();
      const tb = new Date(b.createdAt ?? 0).getTime();
      return tb - ta;
    });
  }, [shipments]);

  const trackableRows = useMemo(
    () => sortedShipments.filter((s) => TRACKABLE.has(s.status)),
    [sortedShipments]
  );

  const selected = trackableRows.find((s) => String(s._id) === String(selectedId)) ?? null;
  const { droneState } = useShipmentDroneState(selected, stations);

  useEffect(() => {
    if (!trackableRows.length) {
      setSelectedId(null);
      return;
    }
    const still = trackableRows.some((s) => String(s._id) === String(selectedId));
    if (!still) setSelectedId(trackableRows[0]._id);
  }, [trackableRows, selectedId]);

  function selectRow(id) {
    setSelectedId(id);
    requestAnimationFrame(() => {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  return (
    <main className="page">
      <section className="panel">
        <h2>Mi historial de pedidos</h2>
        <p className="hint">
          Envíos registrados con tu cuenta. Selecciona un pedido entregado o en curso para ver el mapa del recorrido,
          Street View en destino y la foto de entrega cuando aplique.
        </p>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="panel">
        <div className="table-wrap">
          <table className="usuario-historial-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre / descripción</th>
                <th>Ruta</th>
                <th>Estado</th>
                <th>Solicitado</th>
                <th>Llegada</th>
                <th>Motivo (no envío)</th>
                <th>Incidentes</th>
              </tr>
            </thead>
            <tbody>
              {sortedShipments.map((s) => {
                const sid = String(s._id);
                const incs = incidentsByShipment[sid] ?? [];
                const clickable = TRACKABLE.has(s.status);
                return (
                  <tr
                    key={sid}
                    role={clickable ? "button" : undefined}
                    tabIndex={clickable ? 0 : undefined}
                    className={
                      clickable && String(selectedId) === sid
                        ? "monitor-row-selected"
                        : clickable
                          ? "historial-row-clickable"
                          : ""
                    }
                    onClick={clickable ? () => selectRow(s._id) : undefined}
                    onKeyDown={
                      clickable
                        ? (e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              selectRow(s._id);
                            }
                          }
                        : undefined
                    }
                  >
                    <td>
                      <code className="mono">{sid}</code>
                    </td>
                    <td>
                      <div className="usuario-historial-nombre">{nombreSolicitud(s)}</div>
                      {String(s.senderName ?? "").trim() ? (
                        <div className="hint usuario-historial-sub">{s.senderName}</div>
                      ) : null}
                    </td>
                    <td>
                      {stationName(stations, s.originStationId)} → {stationName(stations, s.destStationId)}
                    </td>
                    <td>
                      <span className={`badge ${s.status}`}>{String(s.status ?? "").replace("_", " ")}</span>
                    </td>
                    <td>{formatMxDateTime(shipmentRequestedAt(s))}</td>
                    <td>{s.deliveredAt ? formatMxDateTime(s.deliveredAt) : "—"}</td>
                    <td className="usuario-historial-motivo-cell">
                      {s.status === "no_enviado" && String(s.notDeliveredReason ?? "").trim() ? (
                        <>
                          <span className="usuario-historial-motivo-text">{String(s.notDeliveredReason).trim()}</span>
                          {s.notDeliveredAt ? (
                            <div className="usuario-historial-inc-meta">{formatMxDateTime(s.notDeliveredAt)}</div>
                          ) : null}
                        </>
                      ) : (
                        <span className="hint">—</span>
                      )}
                    </td>
                    <td className="usuario-historial-inc-cell">
                      {incs.length === 0 ? (
                        <span className="hint">—</span>
                      ) : (
                        <ul className="usuario-historial-incidents">
                          {incs.map((inc) => (
                            <li key={String(inc._id)}>
                              <span className="usuario-historial-inc-title">{inc.title}</span>
                              {inc.details ? (
                                <span className="usuario-historial-inc-details">{inc.details}</span>
                              ) : null}
                              <span className="usuario-historial-inc-meta">{formatMxDateTime(inc.createdAt)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                );
              })}
              {sortedShipments.length === 0 && (
                <tr>
                  <td colSpan={8}>Aún no tienes pedidos registrados.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {selected && (
          <section className="panel historial-detail usuario-historial-detail" ref={detailRef}>
            <h3>Seguimiento del pedido</h3>
            <ShipmentTrackingPanel shipment={selected} stations={stations} droneState={droneState} />
          </section>
        )}
      </section>
    </main>
  );
}
