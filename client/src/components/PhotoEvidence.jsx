import { deliveryPhotoUrl, pickupPhotoUrl } from "../lib/shipmentPhoto.js";
import { formatMxDateTime } from "../format.js";

const CONFIG = {
  pickup: {
    url: pickupPhotoUrl,
    uploadedAt: (s) => s.pickupPhotoUploadedAt,
    empty: "Aún no hay foto de recogida del paquete en origen.",
    caption: "Foto tomada por el operador al recoger el paquete",
  },
  delivery: {
    url: deliveryPhotoUrl,
    uploadedAt: (s) => s.deliveryPhotoUploadedAt,
    empty: "Aún no hay foto registrada en el punto de entrega.",
    caption: "Foto tomada por el operador al entregar",
  },
};

export function PhotoEvidence({ shipment, kind = "delivery", title }) {
  const cfg = CONFIG[kind] ?? CONFIG.delivery;
  const url = cfg.url(shipment);
  const heading =
    title ?? (kind === "pickup" ? "Evidencia de recogida" : "Evidencia de entrega");

  if (!url) {
    return (
      <section className={`panel delivery-evidence delivery-evidence--empty delivery-evidence--${kind}`}>
        <h3>{heading}</h3>
        <p className="hint">{cfg.empty}</p>
      </section>
    );
  }

  const at = cfg.uploadedAt(shipment);

  return (
    <section className={`panel delivery-evidence delivery-evidence--${kind}`}>
      <h3>{heading}</h3>
      <p className="hint">
        {cfg.caption}
        {at ? ` · ${formatMxDateTime(at)}` : ""}
      </p>
      <div className="delivery-evidence__frame">
        <img src={url} alt={heading} className="delivery-evidence__img" />
      </div>
    </section>
  );
}
