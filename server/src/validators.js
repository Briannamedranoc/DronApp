import mongoose from "mongoose";
import { ACTOR_ROLES, SHIPMENT_KINDS } from "./models/Shipment.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidObjectId(id) {
  if (id == null || id === "") return false;
  return mongoose.Types.ObjectId.isValid(String(id));
}

export function isValidEmail(email) {
  const s = String(email ?? "").toLowerCase().trim();
  return s.length <= 120 && EMAIL.test(s);
}

export function trimField(v, maxLen, label) {
  const s = String(v ?? "").trim();
  if (s.length > maxLen) return { error: `${label}: máximo ${maxLen} caracteres` };
  return { value: s };
}

export function parseWeightKg(v) {
  const n = Number(v);
  if (Number.isNaN(n)) return { error: "Peso debe ser un número" };
  if (n < 0) return { error: "Peso no puede ser negativo" };
  if (n > 2) return { error: "Peso máximo permitido: 2 kg" };
  return { value: n };
}

export function validateLogin(body) {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Se espera un objeto JSON" };
  }
  const email = String(body?.email ?? "").trim();
  const password = body?.password;
  if (!email) return { ok: false, error: "Correo requerido" };
  if (!isValidEmail(email)) return { ok: false, error: "Formato de correo inválido" };
  if (password == null || String(password).length === 0) return { ok: false, error: "Contraseña requerida" };
  if (String(password).length < 6) return { ok: false, error: "La contraseña debe tener al menos 6 caracteres" };
  if (String(password).length > 128) return { ok: false, error: "Contraseña demasiado larga" };
  return { ok: true, email: email.toLowerCase(), password: String(password) };
}

export function validateShipmentCreate(body) {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Se espera un objeto JSON en el cuerpo" };
  }
  const allowedKeys = [
    "originStationId",
    "destStationId",
    "packageDescription",
    "weightKg",
    "senderName",
    "senderDepartment",
    "shipmentKind",
    "scheduledFor",
    "priority",
    "requestedByRole",
  ];
  const unknown = Object.keys(body).filter((k) => !allowedKeys.includes(k));
  if (unknown.length) {
    return { ok: false, error: `Campos no permitidos: ${unknown.join(", ")}` };
  }
  const errors = [];
  const originStationId = String(body?.originStationId ?? "").trim();
  const destStationId = String(body?.destStationId ?? "").trim();
  if (!originStationId) errors.push("Origen requerido");
  if (!destStationId) errors.push("Destino requerido");
  if (originStationId && destStationId && originStationId === destStationId) {
    errors.push("Origen y destino deben ser distintos");
  }

  const desc = trimField(body?.packageDescription, 2000, "Descripción");
  if (desc.error) errors.push(desc.error);

  const w = parseWeightKg(body?.weightKg ?? 0.5);
  if (w.error) errors.push(w.error);

  const sn = trimField(body?.senderName, 120, "Nombre");
  if (sn.error) errors.push(sn.error);

  const sd = trimField(body?.senderDepartment, 120, "Departamento/área");
  if (sd.error) errors.push(sd.error);

  let shipmentKind = "institucional";
  if (body?.shipmentKind != null && String(body.shipmentKind).trim() !== "") {
    if (!SHIPMENT_KINDS.includes(body.shipmentKind)) errors.push("Tipo de envío inválido");
    else shipmentKind = body.shipmentKind;
  }

  let priority = "normal";
  if (body?.priority != null && String(body.priority).trim() !== "") {
    if (!["normal", "urgente", "institucional"].includes(body.priority)) errors.push("Prioridad inválida");
    else priority = body.priority;
  }

  let scheduledFor = null;
  if (body?.scheduledFor) {
    const dt = new Date(body.scheduledFor);
    if (Number.isNaN(dt.getTime())) errors.push("Fecha/hora programada inválida");
    else scheduledFor = dt;
  }

  let requestedByRole = body?.requestedByRole;
  if (requestedByRole != null && requestedByRole !== "") {
    if (!ACTOR_ROLES.includes(requestedByRole)) errors.push("Rol de solicitante inválido");
  }

  if (errors.length) return { ok: false, error: errors.join(" ") };

  return {
    ok: true,
    data: {
      originStationId,
      destStationId,
      packageDescription: desc.value,
      weightKg: w.value,
      senderName: sn.value,
      senderDepartment: sd.value,
      shipmentKind,
      priority,
      scheduledFor,
      requestedByRole: requestedByRole || undefined,
    },
  };
}

export function validateShipmentPatch(body) {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Se espera un objeto JSON en el cuerpo" };
  }
  const allowedKeys = ["status", "packageDescription", "weightKg", "senderName", "senderDepartment"];
  const unknown = Object.keys(body).filter((k) => !allowedKeys.includes(k));
  if (unknown.length) {
    return { ok: false, error: `Campos no permitidos: ${unknown.join(", ")}` };
  }

  const errors = [];
  const out = {};

  if (body.packageDescription !== undefined) {
    const d = trimField(body.packageDescription, 2000, "Descripción");
    if (d.error) errors.push(d.error);
    else out.packageDescription = d.value;
  }
  if (body.weightKg !== undefined) {
    const w = parseWeightKg(body.weightKg);
    if (w.error) errors.push(w.error);
    else out.weightKg = w.value;
  }
  if (body.senderName !== undefined) {
    const s = trimField(body.senderName, 120, "Nombre");
    if (s.error) errors.push(s.error);
    else out.senderName = s.value;
  }
  if (body.senderDepartment !== undefined) {
    const s = trimField(body.senderDepartment, 120, "Departamento");
    if (s.error) errors.push(s.error);
    else out.senderDepartment = s.value;
  }
  if (body.status !== undefined) out.status = body.status;

  if (errors.length) return { ok: false, error: errors.join(" ") };
  if (Object.keys(out).length === 0) {
    return { ok: false, error: "Indica al menos un campo válido para actualizar" };
  }
  return { ok: true, data: out };
}

export function validateUserCreate(body) {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Se espera un objeto JSON" };
  }
  const errors = [];
  const email = String(body?.email ?? "").toLowerCase().trim();
  const name = String(body?.name ?? "").trim();
  const role = body?.role;
  const password = body?.password;

  if (!email) errors.push("Email requerido");
  else if (!isValidEmail(email)) errors.push("Email con formato inválido");

  if (!name) errors.push("Nombre requerido");
  else if (name.length > 120) errors.push("Nombre demasiado largo");

  if (!role) errors.push("Rol requerido");
  if (password == null || String(password).length === 0) errors.push("Contraseña requerida");
  else if (String(password).length < 6) errors.push("Contraseña mínimo 6 caracteres");
  else if (String(password).length > 128) errors.push("Contraseña demasiado larga");

  if (errors.length) return { ok: false, error: errors.join(" ") };
  return { ok: true, data: { email, name, role, password: String(password), disabled: Boolean(body?.disabled) } };
}

export function validateUserPatch(body) {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Se espera un objeto JSON" };
  }
  const allowed = ["name", "role", "password", "disabled"];
  const unk = Object.keys(body).filter((k) => !allowed.includes(k));
  if (unk.length) return { ok: false, error: `Campos no permitidos: ${unk.join(", ")}` };

  const out = {};
  const errors = [];

  if (body.name !== undefined) {
    const n = String(body.name).trim();
    if (!n) errors.push("Nombre no puede quedar vacío");
    else if (n.length > 120) errors.push("Nombre demasiado largo");
    else out.name = n;
  }
  if (body.role !== undefined) {
    if (!body.role) errors.push("Rol inválido");
    else out.role = body.role;
  }
  if (body.password !== undefined) {
    const p = String(body.password);
    if (p.length < 6) errors.push("Contraseña mínimo 6 caracteres");
    else if (p.length > 128) errors.push("Contraseña demasiado larga");
    else out.password = p;
  }
  if (body.disabled !== undefined) out.disabled = Boolean(body.disabled);

  if (errors.length) return { ok: false, error: errors.join(" ") };
  return { ok: true, data: out };
}

export function validateIncidentCreate(body) {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Se espera un objeto JSON" };
  }
  const allowed = ["title", "details", "type", "shipmentId"];
  const unk = Object.keys(body).filter((k) => !allowed.includes(k));
  if (unk.length) return { ok: false, error: `Campos no permitidos: ${unk.join(", ")}` };

  const errors = [];
  const title = String(body?.title ?? "").trim();
  const details = trimField(body?.details, 4000, "Detalles");
  if (details.error) errors.push(details.error);
  if (!title) errors.push("Título requerido");
  else if (title.length > 200) errors.push("Título máximo 200 caracteres");

  let type = body?.type ?? "otro";
  if (!["tecnico", "bloqueo_ruta", "flota", "otro"].includes(type)) type = "otro";

  let shipmentId = body?.shipmentId || null;
  if (shipmentId && !isValidObjectId(shipmentId)) errors.push("ID de envío inválido");

  if (errors.length) return { ok: false, error: errors.join(" ") };
  return { ok: true, data: { title, details: details.value, type, shipmentId: shipmentId || null } };
}

const DRONE_STATUSES = ["idle", "en_ruta", "mantenimiento", "descarga"];

export function validateDronePatch(body) {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Se espera un objeto JSON" };
  }
  const allowed = ["status", "battery", "mantenimiento"];
  const unk = Object.keys(body).filter((k) => !allowed.includes(k));
  if (unk.length) return { ok: false, error: `Campos no permitidos: ${unk.join(", ")}` };

  const out = {};
  if (body.status !== undefined) {
    if (!DRONE_STATUSES.includes(body.status)) return { ok: false, error: "Estado de dron inválido" };
    out.status = body.status;
  }
  if (body.battery !== undefined) {
    const b = Number(body.battery);
    if (Number.isNaN(b)) return { ok: false, error: "Batería debe ser número" };
    if (b < 0 || b > 100) return { ok: false, error: "Batería entre 0 y 100" };
    out.battery = b;
  }
  if (body.mantenimiento === true) out.mantenimiento = true;
  return { ok: true, data: out };
}
