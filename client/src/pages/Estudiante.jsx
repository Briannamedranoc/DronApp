import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { DeliveryToast } from "../components/DeliveryToast.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { formatMxDateTime, shipmentRequestedAt } from "../format.js";
import { useMyDeliveryAlerts } from "../hooks/useMyDeliveryAlerts.js";
import { validateShipmentFields } from "../formRules.js";

function stationName(list, id) {
  return list.find((s) => s.id === id)?.name ?? id;
}

export function Estudiante() {
  const { user } = useAuth();
  const [stations, setStations] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  const [hu01, setHu01] = useState({
    originStationId: "",
    destStationId: "",
    packageDescription: "",
    weightKg: 0.3,
  });
  const [hu02, setHu02] = useState({
    originStationId: "",
    destStationId: "",
    packageDescription: "",
    weightKg: 0.2,
  });

  const { toast, dismissToast } = useMyDeliveryAlerts(shipments, user?.id);

  const load = useCallback(async () => {
    try {
      const [st, sh] = await Promise.all([api.stations(), api.shipments("?mine=true")]);
      setStations(st.filter((s) => s.enabled !== false));
      setShipments(sh);
    } catch (e) {
      setErr(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function send(kind, form, setForm, emptyDest) {
    setErr(null);
    setMsg(null);
    const v = validateShipmentFields(form);
    if (v) {
      setErr(v);
      return;
    }
    setLoading(true);
    try {
      await api.createShipment({
        ...form,
        weightKg: Number(form.weightKg) || 0,
        shipmentKind: kind,
        priority: "normal",
      });
      setMsg(kind === "envio_oficina" ? "Solicitud enviada (HU01)." : "Solicitud de recepción registrada (HU02).");
      setForm((f) => ({ ...f, packageDescription: "", destStationId: emptyDest ? "" : f.destStationId }));
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function confirm(id) {
    setErr(null);
    setMsg(null);
    setLoading(true);
    try {
      const r = await api.confirmReceipt(id);
      setMsg(r.message || "Confirmación registrada (HU03).");
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <DeliveryToast toast={toast} onDismiss={dismissToast} />
      <section className="panel">
        <h2>Caso 1 - Solicitud de envío</h2>
        <p className="hint">De tu ubicación (o módulo) hacia una oficina del tecnológico.</p>
        <div className="form-grid two">
          <label>
            Desde (origen)
            <select value={hu01.originStationId} onChange={(e) => setHu01((f) => ({ ...f, originStationId: e.target.value }))}>
              <option value="">—</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Hacia oficina (destino)
            <select value={hu01.destStationId} onChange={(e) => setHu01((f) => ({ ...f, destStationId: e.target.value }))}>
              <option value="">—</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label style={{ gridColumn: "1 / -1" }}>
            Descripción
            <textarea value={hu01.packageDescription} onChange={(e) => setHu01((f) => ({ ...f, packageDescription: e.target.value }))} />
          </label>
          <label>
            Peso (kg)
            <input type="number" step="0.1" min="0" max="2" value={hu01.weightKg} onChange={(e) => setHu01((f) => ({ ...f, weightKg: e.target.value }))} />
          </label>
          <div style={{ alignSelf: "end" }}>
            <button type="button" className="btn" disabled={loading} onClick={() => send("envio_oficina", hu01, setHu01, false)}>
              Solicitar envío
            </button>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Caso 2 - Recepción</h2>
        <p className="hint">La oficina envía hacia tu punto de recogida en campus (biblioteca, módulo, etc.).</p>
        <div className="form-grid two">
          <label>
            Oficina que envía (origen)
            <select value={hu02.originStationId} onChange={(e) => setHu02((f) => ({ ...f, originStationId: e.target.value }))}>
              <option value="">—</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tu punto autorizado (destino)
            <select value={hu02.destStationId} onChange={(e) => setHu02((f) => ({ ...f, destStationId: e.target.value }))}>
              <option value="">—</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label style={{ gridColumn: "1 / -1" }}>
            Qué esperas recibir
            <textarea value={hu02.packageDescription} onChange={(e) => setHu02((f) => ({ ...f, packageDescription: e.target.value }))} />
          </label>
          <label>
            Peso (kg)
            <input type="number" step="0.1" min="0" max="2" value={hu02.weightKg} onChange={(e) => setHu02((f) => ({ ...f, weightKg: e.target.value }))} />
          </label>
          <div style={{ alignSelf: "end" }}>
            <button type="button" className="btn" disabled={loading} onClick={() => send("recepcion_oficial", hu02, setHu02, true)}>
              Solicitar recepción
            </button>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Caso 3 - Evidencia de entrega</h2>
        <p className="hint">Cuando el estado sea Entregado, confirma para guardar evidencia digital.</p>
        {msg && <p className="success-msg">{msg}</p>}
        {err && <p className="error">{err}</p>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Estado</th>
                <th>Ruta</th>
                <th>Tipo</th>
                <th>Solicitado</th>
                <th>Entregado</th>
                <th>Confirmación</th>
              </tr>
            </thead>
            <tbody>
              {shipments.map((s) => (
                <tr key={s._id}>
                  <td>
                    <span className={`badge ${s.status}`}>{s.status.replace("_", " ")}</span>
                  </td>
                  <td>
                    {stationName(stations, s.originStationId)} → {stationName(stations, s.destStationId)}
                  </td>
                  <td>{s.shipmentKind?.replace("_", " ")}</td>
                  <td>{formatMxDateTime(shipmentRequestedAt(s))}</td>
                  <td>{formatMxDateTime(s.deliveredAt)}</td>
                  <td>
                    {s.receiverConfirmedAt ? (
                      <span className="success-msg" style={{ fontSize: "0.8rem" }}>
                        ✓ {new Date(s.receiverConfirmedAt).toLocaleString("es-MX")}
                      </span>
                    ) : s.status === "entregado" ? (
                      <button type="button" className="btn small" disabled={loading} onClick={() => confirm(s._id)}>
                        Confirmar recepción
                      </button>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
