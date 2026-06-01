import { useRef, useState } from "react";
import { api } from "../api.js";

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });
}

const KIND_CONFIG = {
  pickup: {
    title: "Evidencia de recogida (origen)",
    hint: "Toma una foto del paquete al recibirlo en el punto de origen. Con esto el pedido quedará como preparado.",
    previewAlt: "Vista previa recogida",
    pickLabel: "Tomar o subir foto de recogida",
    submit: "Confirmar recogida con foto",
    submitBusy: "Guardando recogida…",
    needPhoto: "Primero toma una foto del paquete recogido en origen.",
    submitFn: (id, body, shipment) =>
      shipment?.status === "solicitado"
        ? api.confirmPickup(id, body)
        : api.pickupEvidence(id, body),
    submitPreparado: "Guardar foto de recogida",
  },
  delivery: {
    title: "Evidencia en destino (entrega)",
    hint: "Cuando el dron llegue al edificio de destino, toma la foto y confirma la entrega. El paquete pasará a estado entregado.",
    previewAlt: "Vista previa de entrega",
    pickLabel: "Tomar o subir foto de entrega",
    submit: "Confirmar entrega con foto",
    submitBusy: "Guardando entrega…",
    needPhoto: "Primero toma una foto del paquete en destino.",
    submitFn: (id, body) => api.completeDelivery(id, body),
  },
};

export function ShipmentPhotoUpload({ shipment, kind = "delivery", onDone, onError }) {
  const cfg = KIND_CONFIG[kind] ?? KIND_CONFIG.delivery;
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onError?.("Selecciona un archivo de imagen (JPG o PNG).");
      return;
    }
    if (file.size > 4_000_000) {
      onError?.("La imagen debe pesar menos de 4 MB.");
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPreview(dataUrl);
      onError?.(null);
    } catch (err) {
      onError?.(err.message);
    }
  }

  async function submit() {
    if (!preview) {
      onError?.(cfg.needPhoto);
      return;
    }
    setBusy(true);
    onError?.(null);
    try {
      const updated = await cfg.submitFn(shipment._id, { imageDataUrl: preview }, shipment);
      setPreview(null);
      if (inputRef.current) inputRef.current.value = "";
      await onDone?.(updated);
    } catch (err) {
      onError?.(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`panel delivery-upload delivery-upload--${kind}`}>
      <h3>{cfg.title}</h3>
      <p className="hint">{cfg.hint}</p>
      <label className="delivery-upload__pick">
        <span>{cfg.pickLabel}</span>
        <input ref={inputRef} type="file" accept="image/*" capture="environment" onChange={onFileChange} />
      </label>
      {preview && (
        <div className="delivery-upload__preview">
          <img src={preview} alt={cfg.previewAlt} />
        </div>
      )}
      <button type="button" className="btn" disabled={busy || !preview} onClick={submit}>
        {busy
          ? cfg.submitBusy
          : kind === "pickup" && shipment?.status === "preparado"
            ? cfg.submitPreparado ?? cfg.submit
            : cfg.submit}
      </button>
    </section>
  );
}
