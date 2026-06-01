import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { formatMxDateTime, shipmentRequestedAt } from "../format.js";
import { validateShipmentFields } from "../formRules.js";

function stationName(stations, id) {
  return stations.find((s) => s.id === id)?.name ?? id;
}

export function SistemasModule() {
  const [stations, setStations] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    originStationId: "",
    destStationId: "",
    senderName: "",
    senderDepartment: "Departamento de Sistemas",
    packageDescription: "",
    weightKg: 0.5,
  });

  const load = useCallback(async () => {
    setError(null);
    try {
      const [st, sh] = await Promise.all([api.stations(), api.shipments()]);
      setStations(st);
      setShipments(sh);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function registerPrepared(e) {
    e.preventDefault();
    const v = validateShipmentFields(form);
    if (v) {
      setError(v);
      return;
    }
    setLoading(true);
    try {
      await api.createShipment({
        ...form,
        weightKg: Number(form.weightKg) || 0,
        shipmentKind: "institucional",
        priority: "normal",
      });
      setForm({
        originStationId: "",
        destStationId: "",
        senderName: "",
        senderDepartment: "Departamento de Sistemas",
        packageDescription: "",
        weightKg: 0.5,
      });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function toPreparado(id) {
    setLoading(true);
    try {
      await api.patchShipment(id, { status: "preparado" });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function startDrone(id) {
    setLoading(true);
    try {
      await api.startRoute(id);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const enabledStations = stations.filter((s) => s.enabled !== false);

  return (
    <main className="page">
      <section className="panel">
        <h2>Registro de paquetes — Departamento de Sistemas</h2>
        <p className="hint">
          Puedes registrar un envío ya preparado (estado <strong>Preparado</strong>) o avanzar solicitudes de
          Dirección: <strong>Solicitado → Preparado</strong> y luego iniciar la ruta simulada del dron.
        </p>
        <form className="form-grid two" onSubmit={registerPrepared}>
          <label>
            Origen
            <select
              value={form.originStationId}
              onChange={(e) => setForm((f) => ({ ...f, originStationId: e.target.value }))}
            >
              <option value="">— Estación —</option>
              {enabledStations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Destino
            <select
              value={form.destStationId}
              onChange={(e) => setForm((f) => ({ ...f, destStationId: e.target.value }))}
            >
              <option value="">— Estación —</option>
              {enabledStations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Responsable registro
            <input
              value={form.senderName}
              onChange={(e) => setForm((f) => ({ ...f, senderName: e.target.value }))}
            />
          </label>
          <label>
            Área
            <input
              value={form.senderDepartment}
              onChange={(e) => setForm((f) => ({ ...f, senderDepartment: e.target.value }))}
            />
          </label>
          <label style={{ gridColumn: "1 / -1" }}>
            Contenido / etiqueta interna
            <textarea
              value={form.packageDescription}
              onChange={(e) => setForm((f) => ({ ...f, packageDescription: e.target.value }))}
            />
          </label>
          <label>
            Peso (kg)
            <input
              type="number"
              step="0.1"
              min="0"
              max="2"
              value={form.weightKg}
              onChange={(e) => setForm((f) => ({ ...f, weightKg: e.target.value }))}
            />
          </label>
          <div style={{ alignSelf: "end" }}>
            <button className="btn" type="submit" disabled={loading}>
              Registrar paquete preparado
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <h2>Cola de envíos</h2>
        {error && <p className="error">{error}</p>}
        {loading && shipments.length === 0 ? (
          <p className="hint">Cargando…</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Estado</th>
                  <th>Ruta</th>
                  <th>Contenido</th>
                  <th>Rol</th>
                  <th>Programado</th>
                  <th>Solicitado</th>
                  <th>Entregado</th>
                  <th>Prioridad</th>
                  <th>Acciones</th>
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
                    <td>{s.packageDescription || "—"}</td>
                    <td>{s.requestedByRole}</td>
                    <td>{s.scheduledFor ? new Date(s.scheduledFor).toLocaleString("es-MX") : "—"}</td>
                    <td>{formatMxDateTime(shipmentRequestedAt(s))}</td>
                    <td>{formatMxDateTime(s.deliveredAt)}</td>
                    <td>{s.priority}</td>
                    <td>
                      <div className="row-actions">
                        {s.status === "solicitado" && (
                          <button type="button" className="btn secondary small" disabled={loading} onClick={() => toPreparado(s._id)}>
                            Marcar preparado
                          </button>
                        )}
                        {s.status === "preparado" && (
                          <button type="button" className="btn small" disabled={loading} onClick={() => startDrone(s._id)}>
                            Iniciar ruta (dron)
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
