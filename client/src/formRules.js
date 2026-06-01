const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  const s = String(email ?? "").trim();
  if (!s) return "Correo requerido";
  if (!EMAIL.test(s)) return "Formato de correo inválido";
  return null;
}

export function validatePassword(pw) {
  const s = String(pw ?? "");
  if (s.length < 6) return "Mínimo 6 caracteres";
  if (s.length > 128) return "Contraseña demasiado larga";
  return null;
}

/** Origen/destino y peso antes de llamar a la API */
export function validateShipmentFields({ originStationId, destStationId, weightKg }) {
  if (!originStationId || !destStationId) return "Selecciona origen y destino.";
  if (originStationId === destStationId) return "Origen y destino deben ser distintos.";
  const w = Number(weightKg);
  if (Number.isNaN(w) || w < 0) return "Peso inválido.";
  if (w > 2) return "El peso no puede superar 2 kg.";
  return null;
}
