const express = require("express");
const { User } = require("../models");
const { validAddress, validPoint, roundedPoint, readDeliveryUnit } = require("../data/deliveryAddress");
const authMiddleware = require("../middleware/auth");

const router = express.Router();
const attributes = ["id", "email", "role", "createdAt", "displayName", "defaultDeliveryAddress", "defaultDeliveryPoint", "defaultDeliveryUnit"];

router.use(authMiddleware);

router.get("/", async (req, res) => {
  const profile = await User.findByPk(req.user.id, { attributes });
  if (!profile) return res.status(404).json({ error: "Профиль не найден." });
  res.json(profile);
});

router.patch("/", async (req, res) => {
  const { displayName, defaultDeliveryAddress, defaultDeliveryPoint, defaultDeliveryUnit } = req.body ?? {};
  const name = typeof displayName === "string" ? displayName.trim() : null;
  const address = typeof defaultDeliveryAddress === "string" ? defaultDeliveryAddress.trim() : null;

  if (name === null || name.length > 80) {
    return res.status(400).json({ error: "Имя должно содержать не больше 80 символов." });
  }
  if (address === null || (address !== "" && !validAddress(address))) {
    return res.status(400).json({ error: "Адрес должен содержать от 8 до 240 символов. Его также можно очистить." });
  }

  const unit = readDeliveryUnit(defaultDeliveryUnit);
  if (unit === null || (defaultDeliveryPoint != null && !validPoint(defaultDeliveryPoint))) {
    return res.status(400).json({ error: "Проверьте точку на карте и номер квартиры или офиса (до 40 символов)." });
  }

  const [count, profiles] = await User.update({
    displayName: name || null,
    defaultDeliveryAddress: address || null,
    defaultDeliveryPoint: address && defaultDeliveryPoint ? roundedPoint(defaultDeliveryPoint) : null,
    defaultDeliveryUnit: address && unit ? unit : null,
  }, { where: { id: req.user.id }, returning: attributes });
  if (!count) return res.status(404).json({ error: "Профиль не найден." });
  res.json(Object.fromEntries(attributes.map(field => [field, profiles[0].get(field)])));
});

module.exports = router;
