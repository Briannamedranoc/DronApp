import { useEffect } from "react";
import { IconPackage } from "./icons/Icons.jsx";

export function DeliveryToast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return;
    const onKey = (e) => {
      if (e.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toast, onDismiss]);

  if (!toast) return null;
  return (
    <div
      className="delivery-toast-backdrop"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delivery-toast-title"
      onClick={onDismiss}
    >
      <div className="delivery-toast" onClick={(e) => e.stopPropagation()}>
        <div className="delivery-toast-icon" aria-hidden>
          <IconPackage size={28} />
        </div>
        <h3 id="delivery-toast-title">{toast.title}</h3>
        <p className="delivery-toast-sub">{toast.subtitle}</p>
        <p className="hint">
          ID paquete: <code>{toast.id}</code>
        </p>
        <button type="button" className="btn" onClick={onDismiss}>
          Entendido
        </button>
      </div>
    </div>
  );
}
