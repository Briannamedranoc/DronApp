import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { interpolateDronePosition } from "../lib/droneSimulation.js";

const TICK_MS = 120;
const POLL_EN_RUTA_MS = 2000;
const POLL_OTHER_MS = 4000;

/**
 * Posición del dron: interpolación local cada ~120 ms (movimiento suave)
 * + sincronización con API para estado y llegada.
 */
export function useShipmentDroneState(shipment, stations = []) {
  const shipmentId = shipment?._id;
  const shipmentStatus = shipment?.status;
  const [apiState, setApiState] = useState(null);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);

  const active =
    shipmentId && ["en_ruta", "entregado", "preparado"].includes(shipmentStatus);

  useEffect(() => {
    if (!active) {
      setApiState(null);
      return;
    }

    let cancelled = false;

    async function poll() {
      try {
        const ds = await api.droneState(shipmentId);
        if (!cancelled) {
          setApiState(ds);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    }

    poll();
    const ms = shipmentStatus === "en_ruta" ? POLL_EN_RUTA_MS : POLL_OTHER_MS;
    const t = setInterval(poll, ms);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [shipmentId, shipmentStatus, active]);

  useEffect(() => {
    if (shipmentStatus !== "en_ruta" || !shipment?.simulationStartedAt) return;
    const id = setInterval(() => setTick((n) => n + 1), TICK_MS);
    return () => clearInterval(id);
  }, [shipmentStatus, shipment?.simulationStartedAt, shipment?._id]);

  const droneState = useMemo(() => {
    if (!shipment) return null;

    const localPosition = interpolateDronePosition(shipment, stations);
    const base = apiState ?? {
      shipmentId,
      status: shipmentStatus,
      origin: null,
      destination: null,
      atDestination: false,
    };

    const position =
      shipmentStatus === "en_ruta" && localPosition
        ? localPosition
        : apiState?.position ?? localPosition;

    const progress = position?.progress ?? 0;
    const atDestination =
      Boolean(apiState?.atDestination) ||
      (shipmentStatus === "en_ruta" && progress >= 1);

    return {
      ...base,
      status: apiState?.status ?? shipmentStatus,
      position,
      atDestination,
      assignedDrone: apiState?.assignedDrone ?? base.assignedDrone,
      origin: apiState?.origin ?? base.origin,
      destination: apiState?.destination ?? base.destination,
    };
  }, [apiState, shipment, stations, shipmentId, shipmentStatus, tick]);

  return { droneState, error };
}
