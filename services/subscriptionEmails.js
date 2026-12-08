const { Sequelize, sequelize, SubscriptionEmail, Order, Plan } = require("../models");
const { sendSubscriptionEmail, sendAvailabilityEmail, sendCancellationEmail } = require("./email");

const retryDelays = [30_000, 120_000, 600_000];
let processing = false;

async function sendNext() {
  return sequelize.transaction(async transaction => {
    const email = await SubscriptionEmail.findOne({
      where: { nextAttemptAt: { [Sequelize.Op.lte]: new Date() } },
      order: [["nextAttemptAt", "ASC"], ["id", "ASC"]],
      transaction, lock: transaction.LOCK.UPDATE, skipLocked: true,
    });
    if (!email) return false;

    let relevant = true;
    if (email.event !== "confirmed" && email.event !== "cancelled") {
      const order = await Order.findByPk(email.orderId, {
        attributes: ["id", "paused"],
        include: [{ model: Plan, as: "plan", attributes: ["availabilityVersion"] }],
        transaction,
      });
      relevant = order?.plan?.availabilityVersion === email.details.version;
      if (relevant) email.details = { ...email.details, personalPause: order.paused };
    }
    try {
      if (email.event === "confirmed") {
        await sendSubscriptionEmail(email.recipient, email.orderId, email.details);
      } else if (email.event === "cancelled") {
        await sendCancellationEmail(email.recipient, email.orderId, email.details);
      } else if (relevant) {
        await sendAvailabilityEmail(email.recipient, email.orderId, email.event, email.details);
      }
    } catch (error) {
      console.error("Subscription email failed:", email.orderId, error.code || "SMTP_ERROR");
      const delay = retryDelays[email.attempts];
      if (delay) {
        await email.update({ attempts: email.attempts + 1, nextAttemptAt: new Date(Date.now() + delay) }, { transaction });
        return true;
      }
    }

    await email.destroy({ transaction });
    return true;
  });
}

async function processSubscriptionEmails() {
  if (processing) return;
  processing = true;
  try {
    for (let index = 0; index < 10; index++) {
      if (!await sendNext()) break;
    }
  } catch (error) {
    console.error("Subscription email queue failed:", error.name);
  } finally {
    processing = false;
  }
}

module.exports = { processSubscriptionEmails };
