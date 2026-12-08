const express = require("express");
const auth = require("../middleware/auth");
const { validAddress, validPoint, roundedPoint } = require("../data/deliveryAddress");

const router = express.Router();
const cache = new Map();
const ttl = 24 * 60 * 60 * 1000;
let lastRequestAt = 0;
let lookingUp = false;

function addressFrom(data) {
  const values = data?.address;
  if (!values || typeof values !== "object") return { address: null, needsHouseNumber: false };
  const locality = values.city || values.town || values.village || values.municipality;
  const street = values.road || values.pedestrian || values.residential;
  if (!street) return { address: null, needsHouseNumber: false };
  const address = [locality, street, values.house_number].filter(Boolean).join(", ");
  return validAddress(address)
    ? { address, needsHouseNumber: !values.house_number }
    : { address: null, needsHouseNumber: false };
}

router.get("/address", auth, async (req, res) => {
  res.set("Cache-Control", "no-store");
  const { lat, lng } = req.query;
  const point = {
    lat: typeof lat === "string" && lat.trim() ? Number(lat) : NaN,
    lng: typeof lng === "string" && lng.trim() ? Number(lng) : NaN,
  };
  if (!validPoint(point)) return res.status(400).json({ error: "Выберите корректную точку на карте." });

  const rounded = roundedPoint(point);
  const key = `${rounded.lat},${rounded.lng}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < ttl) return res.json(cached.result);
  if (lookingUp || Date.now() - lastRequestAt < 1100) {
    return res.status(429).json({ error: "Подождите секунду и повторите поиск адреса." });
  }

  lastRequestAt = Date.now();
  lookingUp = true;
  try {
    const url = new URL(process.env.GEOCODER_REVERSE_URL || "https://nominatim.openstreetmap.org/reverse");
    url.search = new URLSearchParams({
      format: "jsonv2",
      lat: String(rounded.lat),
      lon: String(rounded.lng),
      zoom: "18",
      addressdetails: "1",
      "accept-language": "ru",
    });
    const upstream = await fetch(url, {
      headers: { "User-Agent": process.env.GEOCODER_USER_AGENT || "FoodBox-Coursework/8" },
      signal: AbortSignal.timeout(6000),
    });
    if (!upstream.ok) throw new Error("Geocoder unavailable");
    const result = addressFrom(await upstream.json());
    if (cache.size >= 300) cache.delete(cache.keys().next().value);
    cache.set(key, { result, at: Date.now() });
    return res.json(result);
  } catch {
    return res.status(503).json({ error: "Карта не смогла определить адрес. Его можно ввести вручную." });
  } finally {
    lookingUp = false;
  }
});

module.exports = router;
