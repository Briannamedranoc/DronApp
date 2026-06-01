import { useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

const STATUS_OPTIONS = ["solicitado", "preparado", "en_ruta", "entregado"];

function normalizeId(value) {
  return String(value || "").trim();
}

export function Seguimiento() {
  const { user } = useAuth();
  const [shipmentId, setShipmentId] = useState("");
  const [shipment, setShipment] = useState(null);
  const [status, setStatus] = useState("solicitado");
  const [hour, setHour] = useState("");
  const [error, setError] = useState(null);
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  const canUpdate = user?.role === "administrador" || user?.role === "sistemas";

  async function searchShipment(e) {
    e.preventDefault();
    const id = normalizeId(shipmentId);
    if (!id) {
      setError("Ingresa un ID de paquete.");
      return;
    }
    setError(null);
    setMsg(null);
    setLoading(true);
    try {
      const data = await api.shipment(id);
      setShipment(data);
      setStatus(data.status || "solicitado");
      setHour(data.deliveredAt ? new Date(data.deliveredAt).toISOString().slice(11, 16) : "");
    } catch (err) {
      setShipment(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function updateShipment(e) {
    e.preventDefault();
    if (!shipment) return;
    setError(null);
    setMsg(null);
    setLoading(true);
    try {
      const payload = { status };
      if (status === "entregado" && hour) {
        const [hh, mm] = hour.split(":").map(Number);
        const d = new Date();
        d.setHours(hh || 0, mm || 0, 0, 0);
        payload.deliveredAt = d.toISOString();
      }
      const updated = await api.patchShipment(shipment._id, payload);
      setShipment(updated);
      setMsg("Seguimiento actualizado correctamente.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <section className="panel">
        <h2>Caso 11 - Seguimiento de paquete</h2>
        <p className="hint">Consulta por ID y actualiza estado/hora cuando corresponda.</p>
        <form className="form-grid two" onSubmit={searchShipment}>
          <label>
            ID del paquete
            <input
              value={shipmentId}
              onChange={(e) => setShipmentId(e.target.value)}
              placeholder="Ej. 680ecf..."
            />
          </label>
          <div style={{ alignSelf: "end" }}>
            <button className="btn" type="submit" disabled={loading}>
              Buscar
            </button>
          </div>
        </form>
        {error && <p className="error">{error}</p>}
        {msg && <p className="success-msg">{msg}</p>}
      </section>

      {shipment && (
        <section className="panel">
          <h2>Detalle del seguimiento</h2>
          <form className="form-grid two" onSubmit={updateShipment}>
            <label>
              Ubicación actual
              <input value={shipment.destStationId || "Sin ubicación"} readOnly />
            </label>
            <label>
              Estado
              <select value={status} disabled={!canUpdate} onChange={(e) => setStatus(e.target.value)}>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Hora
              <input type="time" value={hour} disabled={!canUpdate} onChange={(e) => setHour(e.target.value)} />
            </label>
            <label>
              ID
              <input value={shipment._id} readOnly />
            </label>
            {canUpdate && (
              <div style={{ alignSelf: "end" }}>
                <button className="btn" type="submit" disabled={loading}>
                  Actualizar
                </button>
              </div>
            )}
          </form>
        </section>
      )}
    </main>
  );
}
