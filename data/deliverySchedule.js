const localDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Minsk", year: "numeric", month: "2-digit", day: "2-digit" });

function upcomingDelivery(day, now = new Date()) {
  if (!Number.isInteger(day) || day < 1 || day > 7) return null;
  const date = new Date(localDate.format(now) + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + (day % 7 - date.getUTCDay() + 6) % 7 + 1);
  return date.toISOString().slice(0, 10);
}

function presentOrder(order) {
  const values = order.toJSON();
  const next = upcomingDelivery(values.deliveryDay);
  return { ...values, nextDeliveryDate: values.paused || values.plan?.isActive === false ? null : (values.skippedDelivery === next ? upcomingDelivery(values.deliveryDay, new Date(next + "T12:00:00Z")) : next), deliverySuspended: values.plan?.isActive === false, skipsUpcoming: Boolean(next && values.skippedDelivery === next) };
}

module.exports = { upcomingDelivery, presentOrder };
