export const deliveryDays = [
  'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье',
];

export function deliveryDayName(day) {
  return deliveryDays[day - 1] ?? 'Не выбран';
}

export const paymentMethods = {
  card_demo: 'Картой онлайн',
  card_on_delivery: 'Картой при получении',
  cash_on_delivery: 'Наличными при получении',
};


export function deliveryAddressText(order) {
  if (!order.deliveryAddress) return 'Адрес не указан';
  return order.deliveryUnit ? `${order.deliveryAddress}, кв./офис ${order.deliveryUnit}` : order.deliveryAddress;
}

export function subscriptionStatus(order) {
  if (order.deliverySuspended) return 'Доставка приостановлена';
  if (order.paused) return 'На паузе';
  if (order.skipsUpcoming) return 'Ближайшая доставка пропущена';
  return 'Активна';
}

// DATEONLY is already a local calendar date; don't parse it as a timestamp.
export function formatDeliveryDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return '—';
  const [year, month, day] = date.split('-');
  return `${day}.${month}.${year}`;
}
