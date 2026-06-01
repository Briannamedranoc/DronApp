import { PhotoEvidence } from "./PhotoEvidence.jsx";

export function DeliveryEvidence(props) {
  return <PhotoEvidence kind="delivery" {...props} />;
}

export function PickupEvidence(props) {
  return <PhotoEvidence kind="pickup" {...props} />;
}
