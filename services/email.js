const nodemailer = require("nodemailer");

const host = process.env.SMTP_HOST || "mailpit";
const secure = process.env.SMTP_SECURE === "true";
const transport = nodemailer.createTransport({
  host,
  port: Number(process.env.SMTP_PORT || (host === "mailpit" ? 1025 : secure ? 465 : 587)),
  secure,
  requireTLS: host !== "mailpit" && !secure && process.env.SMTP_REQUIRE_TLS !== "false",
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  connectionTimeout: 8000,
  greetingTimeout: 8000,
  socketTimeout: 15000,
});

function sendCode(email, purpose, code) {
  const subject = purpose === "register" ? "Подтверждение регистрации" : "Восстановление пароля";
  return transport.sendMail({
    from: process.env.SMTP_FROM || "FoodBox <no-reply@foodbox.test>",
    to: email,
    subject: `FoodBox — ${subject}`,
    text: `${subject}\n\nКод FoodBox: ${code}\n\nКод действует 10 минут. Если вы его не запрашивали, проигнорируйте это письмо.`,
  });
}


const days = ["", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
const methods = {
  card_demo: "Картой онлайн",
  card_on_delivery: "Картой при получении",
  cash_on_delivery: "Наличными при получении",
};
const formatPrice = new Intl.NumberFormat("ru-BY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function escapeHtml(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value).replace(/[&<>"']/g, character => entities[character]);
}

function sendSubscriptionEmail(to, orderId, details) {
  const { title, deliveryDay, deliveryAddress, paymentMethod, portions, mealsPerWeek, weeklyPrice, selectedDishes, deliveryUnit } = details;
  const rows = [
    ["Бокс", title],
    ["На неделю", `${mealsPerWeek} блюд · ${portions} порц. на блюдо`],
    ["Стоимость", `${formatPrice.format(weeklyPrice)} BYN в неделю`],
    ["День доставки", days[deliveryDay]],
    ["Адрес", deliveryUnit ? `${deliveryAddress}, кв./офис ${deliveryUnit}` : deliveryAddress],
    ["Способ оплаты", methods[paymentMethod]],
  ];
  const note = "Спасибо, что выбрали FoodBox!";
  const menu = selectedDishes.length ? `\n\nМеню бокса:\n${selectedDishes.map(dish => `• ${dish}`).join("\n")}` : "";
  const text = `Подписка №${orderId} оформлена\n\n${rows.map(([label, value]) => `${label}: ${value}`).join("\n")}${menu}\n\n${note}`;
  const htmlRows = rows.map(([label, value]) =>
    `<tr><th scope="row" style="text-align:left;padding:8px 12px 8px 0;color:#425347;border-bottom:1px solid #dcded0">${escapeHtml(label)}</th><td style="padding:8px 0;border-bottom:1px solid #dcded0">${escapeHtml(value)}</td></tr>`).join("");
  const htmlMenu = selectedDishes.length ?
    `<h2 style="margin:22px 0 8px;font:normal 23px Georgia,serif">Меню бокса</h2><ul style="padding-left:22px">${selectedDishes.map(dish => `<li>${escapeHtml(dish)}</li>`).join("")}</ul>` : "";
  const html = `<!doctype html><html lang="ru"><body style="margin:0;background:#f8f6ec;color:#242a21;font:16px/1.5 Arial,sans-serif">
  <article style="max-width:620px;margin:0 auto;background:#fffcf4">
    <div style="background:#233d2c;color:#fff9e8;padding:26px 26px 22px">
      <p style="font:bold 24px Georgia,serif;margin:0 0 13px">FoodBox</p>
      <h1 style="font:normal 32px Georgia,serif;margin:0">Подписка №${orderId} оформлена</h1>
    </div>
    <div style="padding:18px 26px 26px">
      <table style="border-collapse:collapse;width:100%">${htmlRows}</table>
      ${htmlMenu}
      <p style="color:#425347;margin:22px 0 0">${note}</p>
    </div>
  </article></body></html>`;
  return transport.sendMail({
    from: process.env.SMTP_FROM || "FoodBox <no-reply@foodbox.test>",
    to,
    subject: `FoodBox — подписка №${orderId} оформлена`,
    text,
    html,
  });
}

function sendAvailabilityEmail(to, orderId, event, details) {
  const suspended = event === "suspended";
  const subject = suspended ? "Доставка приостановлена" : "Бокс снова доступен";
  const note = suspended
    ? "Мы временно приостановили доставку этого бокса. Подписка сохранена. Мы сообщим, когда бокс снова будет доступен."
    : details.personalPause
      ? "Бокс снова доступен. Ваша подписка остаётся на паузе, пока вы не возобновите её в личном кабинете."
      : "Доставка по подписке снова доступна. Откройте личный кабинет, чтобы проверить настройки.";
  return transport.sendMail({
    from: process.env.SMTP_FROM || "FoodBox <no-reply@foodbox.test>",
    to,
    subject: `FoodBox — ${subject.toLowerCase()}`,
    text: `${subject}\n\n${details.title} · подписка №${orderId}\n\n${note}`,
    html: `<div style="max-width:620px;margin:auto;background:#fffcf4;color:#242a21;font:16px/1.5 Arial,sans-serif">
      <div style="background:#233d2c;color:#fff9e8;padding:22px"><p>FoodBox</p>
        <h1 style="font:normal 30px Georgia,serif">${subject}</h1></div>
      <div style="padding:22px"><strong>${escapeHtml(details.title)}</strong> · подписка №${orderId}<p>${note}</p></div></div>`,
  });
}

function sendCancellationEmail(to, orderId, details) {
  const reason = details.cancelledByAdmin
    ? "Администратор отменил вашу подписку. Дальнейшие доставки по ней не запланированы."
    : "Ваша подписка отменена. Дальнейшие доставки по ней не запланированы.";
  return transport.sendMail({
    from: process.env.SMTP_FROM || "FoodBox <no-reply@foodbox.test>",
    to,
    subject: `FoodBox — подписка №${orderId} отменена`,
    text: `Подписка №${orderId} отменена\n\nБокс: ${details.title}\n\n${reason}`,
    html: `<div style="max-width:620px;margin:auto;padding:28px;background:#fffcf4;color:#242a21;font:16px/1.5 Arial,sans-serif"><h1>Подписка №${orderId} отменена</h1><p>Бокс: <strong>${escapeHtml(details.title)}</strong></p><p>${reason}</p></div>`,
  });
}

module.exports = { sendCode, sendSubscriptionEmail, sendAvailabilityEmail, sendCancellationEmail };
