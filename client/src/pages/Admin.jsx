import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { validateEmail, validatePassword } from "../formRules.js";


export function Admin() {
  const [stations, setStations] = useState([]);
  const [drones, setDrones] = useState([]);
  const [users, setUsers] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [err, setErr] = useState(null);
  const [newUser, setNewUser] = useState({ email: "", name: "", role: "estudiante", password: "demo123" });
  const [incidentForm, setIncidentForm] = useState({ title: "", details: "", type: "mantenimiento" });

  const load = useCallback(async () => {
    const [st, dr, us, inc] = await Promise.all([
      api.stations(),
      api.drones(),
      api.users(),
      api.incidents(),
    ]);
    setStations(st);
    setDrones(dr);
    setUsers(us);
    setIncidents(inc);
  }, []);

  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, [load]);

  async function toggleStation(id, enabled) {
    setErr(null);
    try {
      const list = await api.patchStation(id, { enabled: !enabled });
      setStations(list);
    } catch (e) {
      setErr(e.message);
    }
  }

  async function addUser(e) {
    e.preventDefault();
    setErr(null);
    const em = validateEmail(newUser.email);
    if (em) {
      setErr(em);
      return;
    }
    const pw = validatePassword(newUser.password);
    if (pw) {
      setErr(pw);
      return;
    }
    if (!String(newUser.name ?? "").trim()) {
      setErr("Nombre requerido.");
      return;
    }
    try {
      await api.createUser(newUser);
      setNewUser({ email: "", name: "", role: "estudiante", password: "demo123" });
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function resolveIncident(id) {
    setErr(null);
    try {
      await api.patchIncident(id, { resolved: true });
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function reportIncident(e) {
    e.preventDefault();
    setErr(null);
    try {
      await api.createIncident(incidentForm);
      setIncidentForm({ title: "", details: "", type: "mantenimiento" });
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function fixDrone(id) {
    setErr(null);
    try {
      await api.patchDrone(id, { status: "idle", battery: 95 });
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <main className="page">
      {err && <p className="error">{err}</p>}

      <section className="panel">
        <h2>Caso 6 - Flota y estado</h2>
        <p className="hint">Ubicación simulada cuando el dron tiene envío asignado.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Estado</th>
                <th>Batería</th>
                <th>Carga kg</th>
                <th>Posición</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {drones.map((d) => (
                <tr key={d._id}>
                  <td>{d.code}</td>
                  <td>{d.status}</td>
                  <td>{d.battery}%</td>
                  <td>{d.loadKg}</td>
                  <td>
                    {d.position ? `${d.position.lat.toFixed(5)}, ${d.position.lng.toFixed(5)}` : "—"}
                  </td>
                  <td>
                    {d.status === "mantenimiento" && (
                      <button type="button" className="btn secondary small" onClick={() => fixDrone(d._id)}>
                        Marcar operativo
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Caso 7 - Gestión de zonas</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Estación</th>
                <th>Activa</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {stations.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.enabled === false ? "No" : "Sí"}</td>
                  <td>
                    <button type="button" className="btn secondary small" onClick={() => toggleStation(s.id, s.enabled !== false)}>
                      {s.enabled === false ? "Habilitar" : "Restringir"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Caso 8 - Gestión de usuarios</h2>
        <form className="form-grid two" onSubmit={addUser}>
          <label>
            Email
            <input
              type="email"
              required
              maxLength={120}
              value={newUser.email}
              onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))}
            />
          </label>
          <label>
            Nombre
            <input
              required
              minLength={2}
              maxLength={120}
              value={newUser.name}
              onChange={(e) => setNewUser((u) => ({ ...u, name: e.target.value }))}
            />
          </label>
          <label>
            Rol
            <select value={newUser.role} onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}>
              <option value="estudiante">estudiante</option>
              <option value="docente">docente</option>
              <option value="administrador">administrador</option>
              <option value="direccion">direccion</option>
              <option value="sistemas">sistemas</option>
              <option value="operador">operador</option>
            </select>
          </label>
          <label>
            Contraseña inicial
            <input
              type="password"
              minLength={6}
              maxLength={128}
              value={newUser.password}
              onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
            />
          </label>
          <div style={{ alignSelf: "end" }}>
            <button className="btn" type="submit">
              Alta usuario
            </button>
          </div>
        </form>
        <div className="table-wrap" style={{ marginTop: "1rem" }}>
          <table>
            <thead>
              <tr>
                <th>Email</th>
                <th>Nombre</th>
                <th>Rol</th>
                <th>Activo</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.email}</td>
                  <td>{u.name}</td>
                  <td>{u.role}</td>
                  <td>{u.disabled ? "No" : "Sí"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Caso 9 - Reporte de incidencias</h2>
        <p className="hint">Alertas automáticas (flota/batería) y cierre manual.</p>
        <form className="form-grid two" onSubmit={reportIncident} style={{ marginBottom: "1rem" }}>
          <label>
            Tipo de fallo
            <input
              required
              value={incidentForm.title}
              onChange={(e) => setIncidentForm((s) => ({ ...s, title: e.target.value }))}
            />
          </label>
          <label>
            Categoría
            <select value={incidentForm.type} onChange={(e) => setIncidentForm((s) => ({ ...s, type: e.target.value }))}>
              <option value="mantenimiento">mantenimiento</option>
              <option value="bateria">bateria</option>
              <option value="sistema">sistema</option>
            </select>
          </label>
          <label style={{ gridColumn: "1 / -1" }}>
            Descripción
            <textarea
              required
              value={incidentForm.details}
              onChange={(e) => setIncidentForm((s) => ({ ...s, details: e.target.value }))}
            />
          </label>
          <div style={{ alignSelf: "end" }}>
            <button className="btn" type="submit">
              Reportar
            </button>
          </div>
        </form>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Título</th>
                <th>Tipo</th>
                <th>Resuelto</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((i) => (
                <tr key={i._id}>
                  <td>{i.title}</td>
                  <td>{i.type}</td>
                  <td>{i.resolved ? "Sí" : "No"}</td>
                  <td>
                    {!i.resolved && (
                      <button type="button" className="btn secondary small" onClick={() => resolveIncident(i._id)}>
                        Cerrar
                      </button>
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
