import { ShipmentPhotoUpload } from "./ShipmentPhotoUpload.jsx";

/** @deprecated Usa ShipmentPhotoUpload kind="delivery" */
export function DeliveryPhotoUpload(props) {
  return <ShipmentPhotoUpload kind="delivery" {...props} />;
}

export function PickupPhotoUpload(props) {
  return <ShipmentPhotoUpload kind="pickup" {...props} />;
}
