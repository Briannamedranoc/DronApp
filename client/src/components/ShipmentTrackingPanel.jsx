import { ShipmentRouteMap } from "./ShipmentRouteMap.jsx";
import { DeliveryEvidence, PickupEvidence } from "./DeliveryEvidence.jsx";

/**
 * Mapa + Street View + fotos de recogida y entrega.
 */
export function ShipmentTrackingPanel({
  shipment,
  stations,
  droneState = null,
  showPickupPhoto = true,
  showDeliveryPhoto = true,
}) {
  if (!shipment) return null;

  const showPickup = showPickupPhoto && Boolean(shipment.pickupPhotoFile);

  const showDelivery =
    showDeliveryPhoto && (shipment.status === "entregado" || Boolean(shipment.deliveryPhotoFile));

  return (
    <div className="shipment-tracking-panel">
      <ShipmentRouteMap shipment={shipment} stations={stations} droneState={droneState} />
      {showPickup && <PickupEvidence shipment={shipment} />}
      {showDelivery && <DeliveryEvidence shipment={shipment} />}
    </div>
  );
}
