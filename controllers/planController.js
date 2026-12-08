const { Plan, Order, User, SubscriptionEmail, sequelize } = require("../models");
const { makePlanPhoto } = require("../services/planPhoto");
const { processSubscriptionEmails } = require("../services/subscriptionEmails");

const editable = ["title", "description", "pricePerWeek", "mealsPerWeek", "persons", "isActive", "menu", "servingsPerWeek"];

async function planData(body) {
  const values = Object.fromEntries(editable.filter(field => Object.hasOwn(body, field)).map(field => [field, body[field]]));
  return { ...values, ...await makePlanPhoto(body.photoUpload) };
}

function publicPlan(plan) {
  const values = plan.toJSON();
  delete values.photo;
  return values;
}

function validateSizes(plan) {
  if (!Number.isInteger(plan.persons) || plan.persons < 1 || plan.persons > 6 ||
      !Number.isInteger(plan.mealsPerWeek) || plan.mealsPerWeek < 1 || plan.mealsPerWeek > 14 ||
      (plan.menu.length > 0 && plan.mealsPerWeek > plan.menu.length)) {
    throw new Error("Проверьте число человек и приёмов пищи в базовой комплектации.");
  }
}

exports.getPlanPhoto = async (req, res) => {
  const plan = await Plan.unscoped().findByPk(req.params.id, { attributes: ["photo", "photoKey"] });
  if (!plan?.photo) return res.sendStatus(404);
  res.set("Cross-Origin-Resource-Policy", "cross-origin");
  const maxAge = req.query.v === plan.photoKey ? "31536000, immutable" : "0";
  res.set("Cache-Control", `public, max-age=${maxAge}`);
  res.type("webp").send(plan.photo);
};

exports.getAllPlans = async (req, res) => {
  try {
    const plans = await Plan.findAll();
    res.status(200).json(plans);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getPlanById = async (req, res) => {
  try {
    const plan = await Plan.findByPk(req.params.id);
    if (!plan) {
      return res.status(404).json({ error: "Элемент не найден" });
    }
    res.status(200).json(plan);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createPlan = async (req, res) => {
  try {
    const newPlan = Plan.build(await planData(req.body ?? {}));
    await newPlan.validate();
    validateSizes(newPlan);
    await newPlan.save();
    res.status(201).json(publicPlan(newPlan));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.updatePlan = async (req, res) => {
  try {
    const values = await planData(req.body ?? {});
    const result = await sequelize.transaction(async transaction => {
      const plan = await Plan.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!plan) return null;
      const wasActive = plan.isActive;
      plan.set(values);
      await plan.validate();
      if (["persons", "mealsPerWeek", "menu"].some(field => plan.changed(field))) validateSizes(plan);

      const changedVisibility = wasActive !== plan.isActive;
      if (changedVisibility) plan.availabilityVersion++;
      await plan.save({ transaction });

      let queued = false;
      if (changedVisibility) {
        const orders = await Order.findAll({
          where: { planId: plan.id }, attributes: ["id"],
          include: [{ model: User, as: "user", attributes: ["email"], required: true }], transaction,
        });
        if (orders.length) {
          await SubscriptionEmail.bulkCreate(orders.map(order => ({
            orderId: order.id,
            recipient: order.user.email,
            event: plan.isActive ? "available" : "suspended",
            details: { title: plan.title, version: plan.availabilityVersion },
          })), { transaction });
          queued = true;
        }
      }
      return { plan, queued };
    });

    if (!result) return res.status(404).json({ error: "Элемент не найден" });
    res.json(publicPlan(result.plan));
    if (result.queued) void processSubscriptionEmails();
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.deletePlan = async (req, res) => {
  try {
    const result = await sequelize.transaction(async (transaction) => {
      const plan = await Plan.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!plan) return { status: 404, error: "Элемент не найден" };

      const subscription = await Order.findOne({ where: { planId: plan.id }, transaction });
      if (subscription) {
        return { status: 409, error: "У бокса есть подписки. Его можно скрыть в каталоге." };
      }

      await plan.destroy({ transaction });
      return { status: 200, plan };
    });
    res.status(result.status).json(result.plan ?? { error: result.error });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};