function photoUrlFromField(fileField, folder) {
  const raw = String(fileField ?? "").trim();
  if (!raw) return null;
  if (raw.startsWith("http") || raw.startsWith("/")) return raw;
  return `/uploads/${folder}/${raw}`;
}

export function pickupPhotoUrl(shipment) {
  return photoUrlFromField(shipment?.pickupPhotoFile, "pickups");
}

export function deliveryPhotoUrl(shipment) {
  return photoUrlFromField(shipment?.deliveryPhotoFile, "deliveries");
}
