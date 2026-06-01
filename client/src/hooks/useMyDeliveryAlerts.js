import { useCallback, useEffect, useRef, useState } from "react";

/** Sonido corto tipo “notificación de llegada” (no requiere archivos). */
function playArrivalSound() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    const beep = (freq, t0, dur) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t0);
      osc.connect(gain);
      osc.start(t0);
      osc.stop(t0 + dur);
    };

    beep(784, now, 0.12);
    beep(988, now + 0.14, 0.15);

    ctx.resume?.().catch(() => {});
    setTimeout(() => {
      try {
        ctx.close();
      } catch {
        /* ignore */
      }
    }, 800);
  } catch {
    /* autoplay u otro bloqueo: el aviso visual sigue */
  }
}

/**
 * Avisa (visual + sonido) cuando un envío del usuario pasa a `entregado`.
 * Solo aplica si `shipment.userId` coincide con el usuario logueado.
 */
export function useMyDeliveryAlerts(shipments, userId) {
  const prevStatusByShipment = useRef({});
  const [toast, setToast] = useState(null);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!userId || !Array.isArray(shipments)) return;
    const uid = String(userId);
    const next = { ...prevStatusByShipment.current };

    for (const s of shipments) {
      const sid =
        s?.userId && typeof s.userId === "object" && s.userId._id != null
          ? String(s.userId._id)
          : String(s?.userId ?? "");
      if (!sid || sid !== uid) continue;
      const id = String(s._id);
      const prev = prevStatusByShipment.current[id];
      const cur = s.status;
      if (prev !== undefined && prev !== "entregado" && cur === "entregado") {
        setToast({
          id,
          title: "Tu paquete ya llegó",
          subtitle: "El dron completó la entrega en campus.",
        });
        playArrivalSound();
      }
      next[id] = cur;
    }
    prevStatusByShipment.current = next;
  }, [shipments, userId]);

  return { toast, dismissToast };
}
