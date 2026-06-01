import { matchCampusStation } from "../data/campusStations.js";

function geocodeWithGoogle(geocoder, address) {
  return new Promise((resolve, reject) => {
    geocoder.geocode({ address: address.trim(), region: "MX" }, (results, status) => {
      if (status === "OK" && results?.[0]?.geometry?.location) {
        const loc = results[0].geometry.location;
        resolve({
          lat: loc.lat(),
          lng: loc.lng(),
          formatted: results[0].formatted_address,
          source: "google",
        });
        return;
      }
      if (status === "ZERO_RESULTS") {
        reject(new Error(`No se encontró la dirección: «${address}»`));
        return;
      }
      if (status === "REQUEST_DENIED") {
        reject(
          new Error(
            `Geocoding bloqueado (REQUEST_DENIED) para: «${address}». ` +
              "En Google Cloud habilita Geocoding API, agrégala a la restricción de tu API key y verifica facturación. " +
              "Mientras tanto, usa nombres del campus: Dirección, Sistemas (Ed. 19), Biblioteca, etc."
          )
        );
        return;
      }
      reject(new Error(`Geocoding falló (${status}) para: «${address}»`));
    });
  });
}

/** Campus ITL primero; si no coincide, Google Geocoder. */
export async function resolveLocation(geocoder, address) {
  const local = matchCampusStation(address);
  if (local) return local;
  return geocodeWithGoogle(geocoder, address);
}
