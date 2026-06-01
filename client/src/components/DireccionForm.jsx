import { useEffect, useState } from "react";
import { api } from "../api.js";
import { validateShipmentFields } from "../formRules.js";

const empty = {
  originStationId: "",
  destStationId: "",
  senderName: "",
  senderDepartment: "Dirección General",
  packageDescription: "",
  weightKg: 0.5,
};

export function DireccionForm() {
  const [stations, setStations] = useState([]);
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .stations()
      .then((list) => setStations(list.filter((s) => s.enabled !== false)))
      .catch((e) => setError(e.message));
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setMessage(null);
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
        priority: "institucional",
      });
      setMessage("Solicitud registrada. Estado: Solicitado. Sistemas preparará el paquete.");
      setForm(empty);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <section className="panel">
        <h2>Solicitud de envío — Dirección General</h2>
        <p className="hint">
          Envío de documentos entre departamentos. El paquete queda en estado <strong>Solicitado</strong> hasta
          que el área de Sistemas lo registre y prepare.
        </p>
        <form className="form-grid two" onSubmit={onSubmit}>
          <label>
            Origen
            <select
              value={form.originStationId}
              onChange={(e) => setForm((f) => ({ ...f, originStationId: e.target.value }))}
            >
              <option value="">— Estación —</option>
              {stations.map((s) => (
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
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nombre de quien solicita
            <input
              value={form.senderName}
              onChange={(e) => setForm((f) => ({ ...f, senderName: e.target.value }))}
              placeholder="Ej. Mtra. Ana López"
              maxLength={120}
            />
          </label>
          <label>
            Área
            <input
              value={form.senderDepartment}
              onChange={(e) => setForm((f) => ({ ...f, senderDepartment: e.target.value }))}
              maxLength={120}
            />
          </label>
          <label style={{ gridColumn: "1 / -1" }}>
            Descripción del contenido
            <textarea
              value={form.packageDescription}
              onChange={(e) => setForm((f) => ({ ...f, packageDescription: e.target.value }))}
              placeholder="Ej. Oficio firmado, acta de reunión…"
              maxLength={2000}
            />
          </label>
          <label>
            Peso estimado (kg, máx. 2)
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
              {loading ? "Enviando…" : "Enviar solicitud"}
            </button>
          </div>
        </form>
        {error && <p className="error">{error}</p>}
        {message && <p className="success-msg">{message}</p>}
      </section>
    </main>
  );
}
