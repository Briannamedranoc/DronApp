import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";
import { DeliveryPhotoUpload, PickupPhotoUpload } from "../components/DeliveryPhotoUpload.jsx";
import { PickupEvidence } from "../components/DeliveryEvidence.jsx";
import { ShipmentTrackingPanel } from "../components/ShipmentTrackingPanel.jsx";
import { formatMxDateTime, formatRouteProgress, shipmentRequestedAt, shortShipmentId } from "../format.js";
import { useOperadorShipments } from "../hooks/useOperadorShipments.js";
import { useShipmentDroneState } from "../hooks/useShipmentDroneState.js";
import { formatShipmentStatus, stationName } from "./operadorUtils.js";

export function OperadorQueue() {
  const { stations, shipments, error, load, mergeShipment, setError } = useOperadorShipments();
  const [busyId, setBusyId] = useState(null);
  const [ok, setOk] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const detailRef = useRef(null);

  const queue = useMemo(
    () => shipments.filter((s) => ["solicitado", "preparado", "en_ruta"].includes(s.status)),
    [shipments]
  );

  const selected = queue.find((s) => String(s._id) === String(selectedId)) ?? null;
  const { droneState } = useShipmentDroneState(selected, stations);

  const routeProgress = droneState?.position?.progress ?? 0;
  const atDestination = Boolean(droneState?.atDestination) || routeProgress >= 0.85;
  const canUploadDelivery = selected?.status === "en_ruta" && atDestination;

  useEffect(() => {
    if (!queue.length) {
      setSelectedId(null);
      return;
    }
    const still = queue.some((s) => String(s._id) === String(selectedId));
    if (!still) setSelectedId(queue[0]._id);
  }, [queue, selectedId]);

  function selectShipment(id) {
    setSelectedId(id);
    if (window.matchMedia("(max-width: 899px)").matches) {
      requestAnimationFrame(() => {
        detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  async function rechazarEnvio(shipment) {
    const motivo =
      typeof window !== "undefined"
        ? window.prompt("Motivo por el que no se enviará el pedido (peso, contenido, etc.):", "")
        : "";
    const text = String(motivo ?? "").trim();
    if (!text) {
      setError("Debes escribir un motivo para cancelar el envío.");
      return;
    }
    setBusyId(shipment._id);
    setError(null);
    setOk(null);
    try {
      await api.rechazarShipment(shipment._id, { reason: text });
      setOk(`Pedido ${shortShipmentId(shipment._id)} marcado como no enviado.`);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  async function startFlight(shipment) {
    setBusyId(shipment._id);
    setError(null);
    setOk(null);
    try {
      const updated = await api.startRoute(shipment._id);
      mergeShipment(updated);
      setSelectedId(updated._id);
      setOk(`Dron en ruta · ${shortShipmentId(updated._id)}. Al llegar, sube la foto de entrega.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="page page--wide">
      <section className="panel panel--compact">
        <h2>Solicitudes en operación</h2>
        <p className="hint">
          Flujo: <strong>1)</strong> Foto al recoger el paquete → <strong>2)</strong> Despegar →{" "}
          <strong>3)</strong> Foto al entregar en destino.
        </p>
        {error && <p className="error">{error}</p>}
        {ok && <p className="success-msg">{ok}</p>}
      </section>

      <div className="operador-workspace">
        <aside className="operador-queue panel">
          <h3 className="operador-queue__title">Cola activa</h3>
          <p className="hint operador-queue__count">{queue.length} pedido{queue.length === 1 ? "" : "s"}</p>
          <ul className="operador-queue__list">
            {queue.map((s) => {
              const active = String(selectedId) === String(s._id);
              const enRuta = s.status === "en_ruta";
              return (
                <li key={s._id}>
                  <button
                    type="button"
                    className={`operador-queue__card${active ? " is-active" : ""}`}
                    onClick={() => selectShipment(s._id)}
                  >
                    <div className="operador-queue__card-top">
                      <code className="operador-queue__id" title={String(s._id)}>
                        #{shortShipmentId(s._id)}
                      </code>
                      <span className={`badge ${s.status}`}>{formatShipmentStatus(s.status)}</span>
                    </div>
                    <p className="operador-queue__route">
                      {stationName(stations, s.originStationId)} → {stationName(stations, s.destStationId)}
                    </p>
                    <p className="operador-queue__meta">{formatMxDateTime(shipmentRequestedAt(s))}</p>
                    {enRuta && active && (
                      <p className="operador-queue__progress">
                        Ruta {formatRouteProgress(routeProgress)}%
                      </p>
                    )}
                  </button>
                </li>
              );
            })}
            {queue.length === 0 && <li className="hint operador-queue__empty">Sin solicitudes pendientes.</li>}
          </ul>
        </aside>

        <section className="panel operador-detail" ref={detailRef}>
          <h3>Detalle del pedido</h3>
          {!selected ? (
            <p className="hint">Selecciona un pedido de la cola.</p>
          ) : (
            <>
              <div className="operador-detail-head">
                <code className="operador-detail-id" title={String(selected._id)}>
                  #{shortShipmentId(selected._id)}
                </code>
                <span className={`badge ${selected.status}`}>{formatShipmentStatus(selected.status)}</span>
              </div>
              <p className="hint operador-detail-route">
                {stationName(stations, selected.originStationId)} →{" "}
                {stationName(stations, selected.destStationId)}
                {selected.status === "en_ruta" && (
                  <span className="monitor-route-progress">
                    {" "}
                    · {formatRouteProgress(routeProgress)}%
                    {atDestination ? " · En destino" : ""}
                  </span>
                )}
              </p>

              {selected.status === "en_ruta" && (
                <div className="route-progress-bar" aria-hidden>
                  <div
                    className="route-progress-bar__fill"
                    style={{ width: `${Math.min(100, routeProgress * 100)}%` }}
                  />
                </div>
              )}

              <ShipmentTrackingPanel
                shipment={selected}
                stations={stations}
                droneState={droneState}
                showPickupPhoto={false}
                showDeliveryPhoto={false}
              />

              {/* —— Paso 1: recogida con foto —— */}
              {selected.status === "solicitado" && (
                <section className="operador-flow-step operador-flow-step--active">
                  <p className="operador-flow-step__label">Paso 1 de 3</p>
                  <h4 className="operador-flow-step__title">Recoger paquete en origen</h4>
                  <p className="hint">Toma la foto, envíala y el pedido quedará preparado para el dron.</p>
                  <PickupPhotoUpload
                    shipment={selected}
                    onDone={(updated) => {
                      mergeShipment(updated);
                      setOk(`Recogida registrada · ${shortShipmentId(selected._id)}. Ahora puedes despegar.`);
                    }}
                    onError={setError}
                  />
                  <div className="operador-detail-actions">
                    <button
                      type="button"
                      className="btn secondary"
                      disabled={busyId === selected._id}
                      onClick={() => rechazarEnvio(selected)}
                    >
                      No se enviará
                    </button>
                  </div>
                </section>
              )}

              {selected.status === "preparado" && !selected.pickupPhotoFile && (
                <section className="operador-flow-step operador-flow-step--active">
                  <p className="operador-flow-step__label">Paso 1 de 3</p>
                  <h4 className="operador-flow-step__title">Falta foto de recogida</h4>
                  <PickupPhotoUpload
                    shipment={selected}
                    onDone={(updated) => {
                      mergeShipment(updated);
                      setOk(`Foto de recogida guardada · ${shortShipmentId(selected._id)}`);
                    }}
                    onError={setError}
                  />
                </section>
              )}

              {/* —— Paso 2: despegar (solo si ya hay foto de recogida) —— */}
              {selected.status === "preparado" && selected.pickupPhotoFile && (
                <section className="operador-flow-step operador-flow-step--active">
                  <p className="operador-flow-step__label">Paso 2 de 3</p>
                  <h4 className="operador-flow-step__title">Iniciar recorrido del dron</h4>
                  <PickupEvidence shipment={selected} />
                  <p className="hint">Recogida confirmada. Carga el paquete en el dron y comienza la ruta.</p>
                  <div className="operador-detail-actions">
                    <button
                      type="button"
                      className="btn"
                      disabled={busyId === selected._id}
                      onClick={() => startFlight(selected)}
                    >
                      Cargar dron y despegar
                    </button>
                    <button
                      type="button"
                      className="btn secondary"
                      disabled={busyId === selected._id}
                      onClick={() => rechazarEnvio(selected)}
                    >
                      No se enviará
                    </button>
                  </div>
                </section>
              )}

              {/* —— Paso 3: en ruta → foto de entrega al llegar —— */}
              {selected.status === "en_ruta" && (
                <>
                  {selected.pickupPhotoFile && (
                    <section className="operador-flow-step operador-flow-step--done">
                      <p className="operador-flow-step__label">Paso 1 · Completado</p>
                      <PickupEvidence shipment={selected} />
                    </section>
                  )}

                  {canUploadDelivery ? (
                    <section className="operador-flow-step operador-flow-step--active">
                      <p className="operador-flow-step__label">Paso 3 de 3</p>
                      <h4 className="operador-flow-step__title">Entregar en destino</h4>
                      <p className="hint">El dron llegó. Toma la foto del paquete entregado y confirma.</p>
                      <DeliveryPhotoUpload
                        shipment={selected}
                        onDone={async () => {
                          setOk(`Entrega ${shortShipmentId(selected._id)} confirmada con foto.`);
                          await load();
                        }}
                        onError={setError}
                      />
                    </section>
                  ) : (
                    <section className="operador-flow-step operador-flow-step--active">
                      <p className="operador-flow-step__label">Paso 3 de 3</p>
                      <h4 className="operador-flow-step__title">Dron en camino</h4>
                      <p className="hint operador-wait-hint">
                        Espera a que el dron avance (más del 85% de la ruta). Entonces podrás tomar la foto de
                        entrega en destino.
                      </p>
                    </section>
                  )}
                </>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
