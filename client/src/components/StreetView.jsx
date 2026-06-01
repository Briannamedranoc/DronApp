import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "../lib/googleMapsLoader.js";
import "./StreetView.css";

/**
 * @typedef {{ lat: number, lng: number }} LatLng
 * @param {{ position: LatLng | null, title?: string, label?: string, place?: string, className?: string }} props
 */
export function StreetView({ position, title = "Street View", label, place, className = "" }) {
  const headingLabel = label ?? title;
  const headingPlace = place ?? "";
  const containerRef = useRef(null);
  const panoramaRef = useRef(null);
  const [phase, setPhase] = useState("idle");
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let cancelled = false;
    panoramaRef.current = null;
    setMessage(null);

    if (!position) {
      setPhase("idle");
      return;
    }

    setPhase("loading");

    async function mount() {
      try {
        const maps = await loadGoogleMaps();
        if (cancelled || !containerRef.current) return;

        const latLng = new maps.LatLng(position.lat, position.lng);
        const panorama = new maps.StreetViewPanorama(containerRef.current, {
          position: latLng,
          pov: { heading: 0, pitch: 0 },
          zoom: 1,
          addressControl: true,
          linksControl: true,
          panControl: true,
          zoomControl: true,
          fullscreenControl: true,
          motionTracking: false,
          motionTrackingControl: false,
          enableCloseButton: false,
          visible: false,
        });

        panoramaRef.current = panorama;

        const service = new maps.StreetViewService();
        service.getPanorama(
          { location: latLng, radius: 150 },
          (data, status) => {
            if (cancelled) return;

            if (status === maps.StreetViewStatus.OK && data?.location?.pano) {
              panorama.setPano(data.location.pano);
              panorama.setPov(data.location.pov ?? { heading: 0, pitch: 0 });
              panorama.setVisible(true);
              setPhase("ready");
              setMessage(null);
              return;
            }

            panorama.setVisible(false);
            setPhase("unavailable");
            setMessage(
              "No hay Street View cerca de este punto. Prueba otra dirección o acércate a una calle con cobertura."
            );
          }
        );
      } catch (err) {
        if (!cancelled) {
          setPhase("error");
          setMessage(err?.message || "No se pudo cargar Street View");
        }
      }
    }

    mount();

    return () => {
      cancelled = true;
      panoramaRef.current = null;
    };
  }, [position?.lat, position?.lng]);

  return (
    <article className={`street-view ${className}`.trim()}>
      <header className="street-view__head">
        <div className="street-view__head-text">
          <span className="street-view__badge">{headingLabel}</span>
          {headingPlace ? <h3 className="street-view__place">{headingPlace}</h3> : null}
        </div>
        {position && (
          <p className="street-view__coords">
            {position.lat.toFixed(5)}, {position.lng.toFixed(5)}
          </p>
        )}
      </header>

      <div className="street-view__frame">
        {!position && (
          <div className="street-view__placeholder">
            Genera una ruta para ver Street View en este punto.
          </div>
        )}

        {position && phase === "loading" && (
          <div className="street-view__overlay">Buscando panorámica…</div>
        )}

        {position && (phase === "unavailable" || phase === "error") && message && (
          <div className="street-view__overlay street-view__overlay--warn" role="status">
            {message}
          </div>
        )}

        <div
          ref={containerRef}
          className={`street-view__canvas ${position ? "" : "street-view__canvas--hidden"}`.trim()}
          aria-label={`Street View: ${title}`}
        />
      </div>
    </article>
  );
}
