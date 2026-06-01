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

export function Docente() {
  const { user } = useAuth();
  const [stations, setStations] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [err, setErr] = useState(null);
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    originStationId: "",
    destStationId: "",
    packageDescription: "",
    weightKg: 0.5,
    scheduledFor: "",
    priority: "normal",
  });

  const { toast, dismissToast } = useMyDeliveryAlerts(shipments, user?.id);

  const load = useCallback(async () => {
    const [st, sh] = await Promise.all([api.stations(), api.shipments("?mine=true")]);
    setStations(st.filter((s) => s.enabled !== false));
    setShipments(sh);
  }, []);

  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, [load]);

  async function onSubmit(e) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const v = validateShipmentFields(form);
    if (v) {
      setErr(v);
      return;
    }
    if (form.scheduledFor) {
      const t = new Date(form.scheduledFor).getTime();
      if (Number.isNaN(t)) {
        setErr("Fecha y hora programada inválida.");
        return;
      }
    }
    setLoading(true);
    try {
      const body = {
        originStationId: form.originStationId,
        destStationId: form.destStationId,
        packageDescription: form.packageDescription,
        weightKg: Number(form.weightKg) || 0,
        shipmentKind: "material_evaluacion",
        priority: form.priority,
      };
      if (form.scheduledFor) body.scheduledFor = new Date(form.scheduledFor).toISOString();
      await api.createShipment(body);
      setMsg("Envío registrado (HU04). Programación aplicada si indicaste fecha (HU05).");
      setForm((f) => ({
        ...f,
        packageDescription: "",
        scheduledFor: "",
      }));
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
        <h2>Caso 4 - Traslado de material</h2>
        <p className="hint">Exámenes, actas o formularios entre edificios.</p>
        <form className="form-grid two" onSubmit={onSubmit}>
          <label>
            Origen
            <select value={form.originStationId} onChange={(e) => setForm((f) => ({ ...f, originStationId: e.target.value }))}>
              <option value="">—</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Destino
            <select value={form.destStationId} onChange={(e) => setForm((f) => ({ ...f, destStationId: e.target.value }))}>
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
            <textarea value={form.packageDescription} onChange={(e) => setForm((f) => ({ ...f, packageDescription: e.target.value }))} />
          </label>
          <label>
            Caso 5 - Programación (opcional)
            <input
              type="datetime-local"
              value={form.scheduledFor}
              onChange={(e) => setForm((f) => ({ ...f, scheduledFor: e.target.value }))}
            />
          </label>
          <label>
            Prioridad
            <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
              <option value="normal">Normal</option>
              <option value="urgente">Urgente</option>
              <option value="institucional">Institucional</option>
            </select>
          </label>
          <label>
            Peso (kg)
            <input type="number" step="0.1" min="0" max="2" value={form.weightKg} onChange={(e) => setForm((f) => ({ ...f, weightKg: e.target.value }))} />
          </label>
          <div style={{ alignSelf: "end" }}>
            <button className="btn" type="submit" disabled={loading}>
              Registrar envío
            </button>
          </div>
        </form>
        {err && <p className="error">{err}</p>}
        {msg && <p className="success-msg">{msg}</p>}
      </section>

      <section className="panel">
        <h2>Mis envíos programados / en curso</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Estado</th>
                <th>Ruta</th>
                <th>Programado</th>
                <th>Solicitado</th>
                <th>Entregado</th>
                <th>Prioridad</th>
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
                  <td>{s.scheduledFor ? new Date(s.scheduledFor).toLocaleString("es-MX") : "—"}</td>
                  <td>{formatMxDateTime(shipmentRequestedAt(s))}</td>
                  <td>{formatMxDateTime(s.deliveredAt)}</td>
                  <td>{s.priority}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
