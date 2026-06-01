const API_BASE = "/api";

function token() {
  return localStorage.getItem("token");
}

function httpHint(status) {
  if (status === 500 || status === 502 || status === 503) {
    return "La API no está disponible (¿corre el servidor?). En `client`: `npm run dev`; o una terminal con `npm run dev --prefix server`. Espera el mensaje \"API Aero-Laguna\" antes de iniciar sesión.";
  }
  if (status === 404) {
    return "No se encontró la API en /api. En desarrollo usa `npm run dev` dentro de `client` (Vite hace de proxy) o revisa VITE_API_PROXY en `client/.env`.";
  }
  if (status === 0) return "";
  return "";
}

async function request(path, opts = {}) {
  const headers = new Headers(opts.headers || {});
  if (!headers.has("Content-Type") && opts.body) headers.set("Content-Type", "application/json");
  const t = token();
  if (t) headers.set("Authorization", `Bearer ${t}`);

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  } catch (e) {
    const name = e?.name || "";
    const msg = String(e?.message || "");
    if (name === "TypeError" && (msg.includes("fetch") || msg.includes("Load failed") || msg.includes("NetworkError"))) {
      throw new Error(
        "No se pudo conectar con el servidor. Comprueba que la API esté en marcha y que el puerto coincida con el proxy de Vite (variable VITE_API_PROXY en client/.env si no usas el predeterminado)."
      );
    }
    throw e;
  }

  const ct = (res.headers.get("content-type") || "").toLowerCase();
  let data = {};
  if (ct.includes("application/json")) {
    data = await res.json().catch(() => ({}));
  } else {
    const text = await res.text().catch(() => "");
    if (!res.ok && text) data = { _nonJsonBody: text.trim().slice(0, 240) };
  }

  if (!res.ok) {
    const hint = httpHint(res.status);
    const fromJson = typeof data.error === "string" && data.error.trim();
    const fromBody = data._nonJsonBody ? `El servidor devolvió HTML u otro formato (${res.status}).` : "";
    const msg =
      fromJson ||
      (hint && `${hint} (${res.status})`) ||
      fromBody ||
      `Error HTTP ${res.status}`;
    throw new Error(msg);
  }

  return data;
}

export const api = {
  login(email, password) {
    return request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
  register(body) {
    return request("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  me() {
    return request("/auth/me");
  },
  logout() {
    return request("/auth/logout", { method: "POST" });
  },
  sessions() {
    return request("/auth/sessions");
  },
  stations() {
    return request("/stations");
  },
  patchStation(stationId, body) {
    return request(`/stations/${stationId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },
  shipments(query = "") {
    return request(`/shipments${query}`);
  },
  shipment(id) {
    return request(`/shipments/${id}`);
  },
  createShipment(body) {
    return request("/shipments", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  patchShipment(id, body) {
    return request(`/shipments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },
  deleteShipment(id) {
    return request(`/shipments/${id}`, { method: "DELETE" });
  },
  startRoute(id) {
    return request(`/shipments/${id}/start-route`, { method: "POST" });
  },
  rechazarShipment(id, body) {
    return request(`/shipments/${id}/rechazar`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  confirmReceipt(id) {
    return request(`/shipments/${id}/confirm-receipt`, { method: "POST" });
  },
  completeDelivery(id, body) {
    return request(`/shipments/${id}/complete-delivery`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  confirmPickup(id, body) {
    return request(`/shipments/${id}/confirm-pickup`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  pickupEvidence(id, body) {
    return request(`/shipments/${id}/pickup-evidence`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  droneState(id) {
    return request(`/shipments/${id}/drone-state`);
  },
  incidents(query = "") {
    return request(`/incidents${query}`);
  },
  createIncident(body) {
    return request("/incidents", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  patchIncident(id, body) {
    return request(`/incidents/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },
  drones() {
    return request("/drones");
  },
  patchDrone(id, body) {
    return request(`/drones/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },
  users() {
    return request("/users");
  },
  createUser(body) {
    return request("/users", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  patchUser(id, body) {
    return request(`/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },
};
