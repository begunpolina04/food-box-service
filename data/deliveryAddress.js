function validAddress(value) {
  return typeof value === "string" && value.trim().length >= 8 && value.trim().length <= 240 &&
    /\p{L}/u.test(value) && !/[\x00-\x1f\x7f]/.test(value);
}

function validPoint(point) {
  return point && Number.isFinite(point.lat) && Number.isFinite(point.lng) &&
    Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180;
}

function roundedPoint({ lat, lng }) {
  return { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 };
}

function readDeliveryUnit(value) {
  if (value == null) return "";
  if (typeof value !== "string" || value.trim().length > 40 || /[\x00-\x1f\x7f]/.test(value)) return null;
  return value.trim();
}

module.exports = { validAddress, validPoint, roundedPoint, readDeliveryUnit };
