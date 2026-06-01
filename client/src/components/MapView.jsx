import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "../lib/googleMapsLoader.js";
import "./MapView.css";

/**
 * @typedef {{ lat: number, lng: number }} LatLng
 * @param {{ origin: LatLng | null, destination: LatLng | null, dronePosition?: LatLng | null, className?: string }} props
 */
export function MapView({ origin, destination, dronePosition = null, className = "" }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const directionsServiceRef = useRef(null);
  const directionsRendererRef = useRef(null);
  const fallbackPolylineRef = useRef(null);
  const fallbackMarkersRef = useRef([]);
  const droneMarkerRef = useRef(null);
  const [mapError, setMapError] = useState(null);
  const [mapHint, setMapHint] = useState(null);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const maps = await loadGoogleMaps();
        if (cancelled || !containerRef.current) return;

        const defaultCenter = origin ?? { lat: 25.532639, lng: -103.435836 };

        const map = new maps.Map(containerRef.current, {
          center: defaultCenter,
          zoom: 16,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          zoomControl: true,
        });

        const directionsService = new maps.DirectionsService();
        const directionsRenderer = new maps.DirectionsRenderer({
          map,
          suppressMarkers: false,
          polylineOptions: {
            strokeColor: "#2563eb",
            strokeWeight: 5,
            strokeOpacity: 0.9,
          },
        });

        mapRef.current = map;
        directionsServiceRef.current = directionsService;
        directionsRendererRef.current = directionsRenderer;
        setMapError(null);
        setMapHint(null);
        setMapReady(true);
      } catch (err) {
        if (!cancelled) {
          setMapError(err?.message || "No se pudo inicializar el mapa");
          setMapReady(false);
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      clearFallbackOverlays();
      droneMarkerRef.current?.setMap(null);
      droneMarkerRef.current = null;
      directionsRendererRef.current?.setMap(null);
      mapRef.current = null;
      directionsServiceRef.current = null;
      directionsRendererRef.current = null;
    };
  }, []);

  function clearFallbackOverlays() {
    fallbackPolylineRef.current?.setMap(null);
    fallbackPolylineRef.current = null;
    for (const m of fallbackMarkersRef.current) m.setMap(null);
    fallbackMarkersRef.current = [];
  }

  function drawFallbackRoute(maps, origin, destination) {
    const map = mapRef.current;
    if (!map) return;

    clearFallbackOverlays();
    directionsRendererRef.current?.setDirections({ routes: [] });

    fallbackPolylineRef.current = new maps.Polyline({
      path: [origin, destination],
      geodesic: true,
      strokeColor: "#2563eb",
      strokeOpacity: 0.85,
      strokeWeight: 4,
      icons: [
        {
          icon: { path: maps.SymbolPath.FORWARD_CLOSED_ARROW, scale: 3, strokeColor: "#1d4ed8" },
          offset: "50%",
        },
      ],
    });
    fallbackPolylineRef.current.setMap(map);

    fallbackMarkersRef.current = [
      new maps.Marker({ map, position: origin, title: "Origen", label: "A" }),
      new maps.Marker({ map, position: destination, title: "Destino", label: "B" }),
    ];

    const bounds = new maps.LatLngBounds();
    bounds.extend(origin);
    bounds.extend(destination);
    map.fitBounds(bounds, { top: 56, right: 56, bottom: 56, left: 56 });
  }

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    const maps = window.google?.maps;
    if (!maps) return;

    if (!origin) {
      mapRef.current.setCenter({ lat: 25.532639, lng: -103.435836 });
      mapRef.current.setZoom(15);
      directionsRendererRef.current?.setDirections({ routes: [] });
      clearFallbackOverlays();
      setMapError(null);
      setMapHint(null);
      return;
    }

    mapRef.current.setCenter(origin);

    if (!destination) {
      mapRef.current.setZoom(16);
      directionsRendererRef.current?.setDirections({ routes: [] });
      clearFallbackOverlays();
      setMapError(null);
      setMapHint(null);
      return;
    }

    const service = directionsServiceRef.current;
    const renderer = directionsRendererRef.current;
    if (!service || !renderer) return;

    clearFallbackOverlays();

    service.route(
      {
        origin,
        destination,
        travelMode: maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === maps.DirectionsStatus.OK && result) {
          renderer.setDirections(result);
          setMapError(null);
          setMapHint(null);
          return;
        }

        if (status === "REQUEST_DENIED") {
          drawFallbackRoute(maps, origin, destination);
          setMapError(null);
          setMapHint(
            "Ruta en línea recta (aproximada). Google rechazó Directions (REQUEST_DENIED). " +
              "Si ya pusiste Restricciones de aplicaciones en «Ninguna», lo usual es activar Facturación en el proyecto " +
              "(Maps pide cuenta de facturación; hay crédito gratis). Enlace: console.cloud.google.com → Facturación → Vincular cuenta."
          );
          console.warn(
            "[MapView] Directions REQUEST_DENIED — si la key tiene restricción por referrer, Google rechaza Directions/Geocoding.",
            typeof window !== "undefined" ? window.location.href : ""
          );
          return;
        }

        if (status === "ZERO_RESULTS") {
          drawFallbackRoute(maps, origin, destination);
          setMapError(null);
          setMapHint("Sin ruta por calles entre estos puntos; se muestra línea recta aproximada.");
          return;
        }

        drawFallbackRoute(maps, origin, destination);
        setMapError(`No se pudo trazar la ruta por calles (${status}). Se muestra línea recta.`);
        setMapHint(null);
      }
    );
  }, [mapReady, origin, destination]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const maps = window.google?.maps;
    if (!maps) return;

    if (!dronePosition) {
      droneMarkerRef.current?.setMap(null);
      droneMarkerRef.current = null;
      return;
    }

    const pos = { lat: dronePosition.lat, lng: dronePosition.lng };
    if (droneMarkerRef.current) {
      droneMarkerRef.current.setPosition(pos);
      mapRef.current?.panTo(pos);
      return;
    }

    droneMarkerRef.current = new maps.Marker({
      map: mapRef.current,
      position: pos,
      title: "Dron en ruta",
      label: "D",
      zIndex: 999,
      icon: {
        path: maps.SymbolPath.CIRCLE,
        scale: 10,
        fillColor: "#22d3ee",
        fillOpacity: 1,
        strokeColor: "#0f172a",
        strokeWeight: 2,
      },
    });
  }, [mapReady, dronePosition?.lat, dronePosition?.lng]);

  return (
    <div className={`map-view ${className}`.trim()}>
      {mapError && (
        <div className="map-view__banner map-view__banner--error" role="alert">
          {mapError}
        </div>
      )}
      {!mapError && mapHint && (
        <div className="map-view__banner map-view__banner--info" role="status">
          {mapHint}
        </div>
      )}
      <div ref={containerRef} className="map-view__canvas" aria-label="Mapa de Google Maps" />
      {!mapReady && !mapError && <div className="map-view__loading">Cargando mapa…</div>}
    </div>
  );
}
