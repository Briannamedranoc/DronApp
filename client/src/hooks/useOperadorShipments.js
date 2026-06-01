import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

/** Datos compartidos entre vistas del operador (polling en tiempo real). */
export function useOperadorShipments() {
  const [stations, setStations] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const [st, sh] = await Promise.all([api.stations(), api.shipments()]);
      setStations(st);
      setShipments(sh);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  const mergeShipment = useCallback((updated) => {
    if (!updated?._id) return;
    setShipments((prev) =>
      prev.map((s) => (String(s._id) === String(updated._id) ? { ...s, ...updated } : s))
    );
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  return { stations, shipments, error, load, mergeShipment, setError, setShipments };
}
