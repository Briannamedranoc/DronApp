import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";
import { ShipmentTrackingPanel } from "../components/ShipmentTrackingPanel.jsx";
import { formatMxDateTime, shipmentRequestedAt } from "../format.js";
import { useOperadorShipments } from "../hooks/useOperadorShipments.js";
import {
  dayEnd,
  dayStart,
  escapeHtml,
  formatAccountUser,
  formatShipmentStatus,
  haystackForSearch,
  stationName,
} from "./operadorUtils.js";
import { IconAlertTriangle, IconPrinter, IconTrash } from "../components/icons/Icons.jsx";

/** Fecha de cierre para orden y filtros: entrega o registro de no envío. */
function historialCierreEn(s) {
  if (s.status === "entregado") return s.deliveredAt ? new Date(s.deliveredAt).getTime() : 0;
  if (s.status === "no_enviado") return s.notDeliveredAt ? new Date(s.notDeliveredAt).getTime() : 0;
  return 0;
}

export function OperadorHistorial() {
  const { stations, shipments, error, load, setError } = useOperadorShipments();
  const [busyId, setBusyId] = useState(null);
  const [ok, setOk] = useState(null);

  const [searchText, setSearchText] = useState("");
  const [filterDest, setFilterDest] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const detailRef = useRef(null);

  const historialTerminal = useMemo(
    () => shipments.filter((s) => s.status === "entregado" || s.status === "no_enviado"),
    [shipments]
  );

  const historialFiltered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    let rows = historialTerminal;

    if (filterDest) rows = rows.filter((s) => s.destStationId === filterDest);

    if (dateFrom) {
      const fromT = dayStart(dateFrom);
      rows = rows.filter((s) => historialCierreEn(s) >= fromT);
    }
    if (dateTo) {
      const toT = dayEnd(dateTo);
      rows = rows.filter((s) => historialCierreEn(s) <= toT);
    }

    if (q) {
      rows = rows.filter((s) => haystackForSearch(s, stations).includes(q));
    }

    return [...rows].sort((a, b) => historialCierreEn(b) - historialCierreEn(a));
  }, [historialTerminal, searchText, filterDest, dateFrom, dateTo, stations]);

  const entregadosFiltered = useMemo(
    () => historialFiltered.filter((s) => s.status === "entregado"),
    [historialFiltered]
  );

  const selected = entregadosFiltered.find((s) => String(s._id) === String(selectedId)) ?? null;

  useEffect(() => {
    if (!entregadosFiltered.length) {
      setSelectedId(null);
      return;
    }
    const still = entregadosFiltered.some((s) => String(s._id) === String(selectedId));
    if (!still) setSelectedId(entregadosFiltered[0]._id);
  }, [entregadosFiltered, selectedId]);

  function selectEntregado(id) {
    setSelectedId(id);
    requestAnimationFrame(() => {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  function printRow(s) {
    const origin = stationName(stations, s.originStationId);
    const dest = stationName(stations, s.destStationId);
    const w = window.open("", "_blank", "width=720,height=640");
    if (!w) {
      setError("Permite ventanas emergentes para imprimir.");
      return;
    }
    const cuenta = formatAccountUser(s);
    const esNoEnviado = s.status === "no_enviado";
    const titulo = esNoEnviado ? "Registro — no enviado" : "Comprobante de entrega — Aero-Laguna";
    const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"/><title>Envío ${s._id}</title>
<style>
  body{font-family:system-ui,sans-serif;padding:1.5rem;max-width:640px;margin:auto;}
  h1{font-size:1.1rem;}
  table{width:100%;border-collapse:collapse;margin-top:1rem;}
  th,td{text-align:left;padding:.4rem;border-bottom:1px solid #e2e8f0;font-size:.9rem;}
  th{color:#64748b;width:38%;}
  @media print{button{display:none}}
</style></head><body>
  <h1>${escapeHtml(titulo)}</h1>
  <table>
    <tr><th>ID envío</th><td>${String(s._id)}</td></tr>
    <tr><th>Estado</th><td>${escapeHtml(formatShipmentStatus(s.status))}</td></tr>
    <tr><th>Usuario (cuenta)</th><td>${escapeHtml(cuenta)}</td></tr>
    <tr><th>Solicitante (formulario)</th><td>${escapeHtml(s.senderName || "—")}</td></tr>
    <tr><th>De (origen)</th><td>${escapeHtml(origin)}</td></tr>
    <tr><th>A (destino)</th><td>${escapeHtml(dest)}</td></tr>
    <tr><th>Solicitado</th><td>${escapeHtml(formatMxDateTime(shipmentRequestedAt(s)))}</td></tr>
    ${
      esNoEnviado
        ? `<tr><th>Motivo no envío</th><td>${escapeHtml(s.notDeliveredReason?.trim() || "—")}</td></tr>
    <tr><th>Fecha registro no envío</th><td>${escapeHtml(formatMxDateTime(s.notDeliveredAt))}</td></tr>`
        : `<tr><th>Llegada / entrega</th><td>${escapeHtml(formatMxDateTime(s.deliveredAt))}</td></tr>`
    }
    <tr><th>Descripción</th><td>${escapeHtml(s.packageDescription || "—")}</td></tr>
  </table>
  <p style="margin-top:1.5rem;color:#64748b;font-size:.85rem;">Documento generado desde panel operador.</p>
  <button onclick="window.print()" style="margin-top:1rem;padding:.5rem 1rem;">Imprimir</button>
</body></html>`;
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 250);
  }

  async function reportIncidentRow(s) {
    const details =
      typeof window !== "undefined"
        ? window.prompt("Describe la incidencia u observación (opcional):", "") ?? ""
        : "";
    setBusyId(s._id);
    setError(null);
    setOk(null);
    try {
      await api.createIncident({
        title: `Incidencia — envío ${String(s._id).slice(-6)}`,
        details: details.trim() || `Reportado desde historial operador. Envío ${s._id}.`,
        type: "otro",
        shipmentId: String(s._id),
      });
      setOk("Incidencia registrada.");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  async function deleteRow(s) {
    if (!window.confirm(`¿Eliminar del historial el pedido ${s._id}? Esta acción no se puede deshacer.`)) return;
    setBusyId(s._id);
    setError(null);
    setOk(null);
    try {
      await api.deleteShipment(s._id);
      setOk("Pedido eliminado del historial.");
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="page">
      <section className="panel historial-panel">
        <h2>Historial del operador</h2>
        <p className="hint">
          Pedidos cerrados: entregados y los marcados como no enviados (con motivo). Actualización automática cada
          pocos segundos. Para la cola activa usa la pestaña <strong>Operador</strong>.
        </p>
        {error && <p className="error">{error}</p>}
        {ok && <p className="success-msg">{ok}</p>}

        <div className="historial-toolbar form-grid two">
          <label className="historial-search-wide">
            Búsqueda
            <input
              type="search"
              placeholder="ID, nombre, estaciones, fechas, texto del paquete…"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              autoComplete="off"
            />
          </label>
          <label>
            Destino (entrega)
            <select value={filterDest} onChange={(e) => setFilterDest(e.target.value)}>
              <option value="">Todos</option>
              {stations.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cierre desde (entrega o no envío)
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </label>
          <label>
            Cierre hasta
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </label>
        </div>

        <div className="table-wrap historial-table-wrap">
          <table className="historial-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Estado</th>
                <th>Fecha solicitud</th>
                <th>Usuario (cuenta)</th>
                <th>Solicitó</th>
                <th>Entrega en</th>
                <th>Llegada / cierre</th>
                <th>Motivo</th>
                <th className="historial-actions-col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {historialFiltered.map((s) => (
                <tr
                  key={s._id}
                  role={s.status === "entregado" ? "button" : undefined}
                  tabIndex={s.status === "entregado" ? 0 : undefined}
                  className={
                    s.status === "entregado" && String(selectedId) === String(s._id)
                      ? "monitor-row-selected"
                      : s.status === "entregado"
                        ? "historial-row-clickable"
                        : ""
                  }
                  onClick={s.status === "entregado" ? () => selectEntregado(s._id) : undefined}
                  onKeyDown={
                    s.status === "entregado"
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            selectEntregado(s._id);
                          }
                        }
                      : undefined
                  }
                >
                  <td>
                    <code className="mono">{String(s._id)}</code>
                  </td>
                  <td>
                    <span className={`badge ${s.status}`}>{formatShipmentStatus(s.status)}</span>
                  </td>
                  <td>{formatMxDateTime(shipmentRequestedAt(s))}</td>
                  <td>{formatAccountUser(s)}</td>
                  <td>{s.senderName?.trim() || "—"}</td>
                  <td>{stationName(stations, s.destStationId)}</td>
                  <td>
                    {s.status === "entregado"
                      ? formatMxDateTime(s.deliveredAt)
                      : s.status === "no_enviado"
                        ? formatMxDateTime(s.notDeliveredAt)
                        : "—"}
                  </td>
                  <td className="historial-motivo-cell">
                    {s.status === "no_enviado" ? s.notDeliveredReason?.trim() || "—" : "—"}
                  </td>
                  <td>
                    <div className="historial-icon-actions">
                      <button
                        type="button"
                        className="btn secondary small btn-icon"
                        title="Registrar incidencia"
                        aria-label="Registrar incidencia"
                        disabled={busyId === s._id}
                        onClick={() => reportIncidentRow(s)}
                      >
                        <IconAlertTriangle size={18} />
                      </button>
                      <button
                        type="button"
                        className="btn secondary small btn-icon"
                        title="Eliminar del historial"
                        aria-label="Eliminar del historial"
                        disabled={busyId === s._id}
                        onClick={() => deleteRow(s)}
                      >
                        <IconTrash size={18} />
                      </button>
                      <button
                        type="button"
                        className="btn secondary small btn-icon"
                        title="Imprimir"
                        aria-label="Imprimir comprobante"
                        disabled={busyId === s._id}
                        onClick={() => printRow(s)}
                      >
                        <IconPrinter size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {historialFiltered.length === 0 && (
                <tr>
                  <td colSpan={9}>No hay registros que coincidan con los filtros.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {selected && (
          <section className="panel historial-detail" ref={detailRef}>
            <h3>Recorrido y entrega · <code className="mono">{String(selected._id)}</code></h3>
            <p className="hint">
              Mapa del trayecto, Street View en destino y foto tomada por el operador al entregar.
            </p>
            <ShipmentTrackingPanel shipment={selected} stations={stations} />
          </section>
        )}
      </section>
    </main>
  );
}
