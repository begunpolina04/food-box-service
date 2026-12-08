const { Order, Plan, User, SubscriptionEmail, sequelize } = require("../models");

const { processSubscriptionEmails } = require("../services/subscriptionEmails");
const { validAddress, validPoint, roundedPoint, readDeliveryUnit } = require("../data/deliveryAddress");
const { upcomingDelivery, presentOrder } = require("../data/deliverySchedule");

const paymentMethods = new Set(["card_demo", "card_on_delivery", "cash_on_delivery"]);

exports.createOrder = async (req, res) => {
  try {
    const { planId, deliveryDay, deliveryAddress, deliveryUnit, deliveryPoint, paymentMethod } = req.body ?? {};
    if (!Number.isInteger(planId) || planId < 1 ||
        !Number.isInteger(deliveryDay) || deliveryDay < 1 || deliveryDay > 7) {
      return res.status(400).json({ error: "Выберите бокс и день доставки" });
    }

    const address = typeof deliveryAddress === "string" ? deliveryAddress.trim() : "";
    if (!validAddress(address)) {
      return res.status(400).json({ error: "Укажите адрес доставки текстом (от 8 до 240 символов)" });
    }
    if (deliveryPoint != null && !validPoint(deliveryPoint)) {
      return res.status(400).json({ error: "Координаты доставки некорректны. Выберите точку заново." });
    }
    const unit = readDeliveryUnit(deliveryUnit);
    if (unit === null) return res.status(400).json({ error: "Номер квартиры или офиса должен содержать не больше 40 символов." });
    const point = deliveryPoint == null ? null : roundedPoint(deliveryPoint);
    if (!paymentMethods.has(paymentMethod)) {
      return res.status(400).json({ error: "Выберите способ оплаты" });
    }

    if (req.user.role === "admin") {
      return res.status(403).json({ error: "Для оформления войдите в аккаунт клиента." });
    }
    const userId = req.user.id;
    const result = await sequelize.transaction(async (transaction) => {
      // Serialize subscription creation for this customer.
      const user = await User.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!user) return { status: 401, error: "Войдите заново" };

      const plan = await Plan.findByPk(planId, { transaction, lock: transaction.LOCK.SHARE });
      if (!plan?.isActive) return { status: 404, error: "Бокс недоступен" };

      const existing = await Order.findOne({ where: { userId, planId }, transaction });
      if (existing) return { status: 409, error: "Подписка на этот бокс уже оформлена" };

      const portions = req.body.portions ?? plan.persons;
      const dishIds = req.body.dishIds ?? plan.menu.slice(0, plan.mealsPerWeek).map(dish => dish.id);
      if (!Number.isInteger(portions) || (portions !== plan.persons && (portions < 1 || portions > 6)) ||
          !Array.isArray(dishIds) || new Set(dishIds).size !== dishIds.length ||
          dishIds.some(id => !plan.menu.some(dish => dish.id === id)) ||
          (plan.menu.length > 0 && dishIds.length === 0)) {
        return { status: 400, error: "Проверьте количество порций и выбранные блюда" };
      }
      const mealsPerWeek = plan.menu.length ? dishIds.length : plan.mealsPerWeek;
      const baseMeals = plan.mealsPerWeek;
      const weeklyPrice = Math.round(Number(plan.pricePerWeek) * 100 * portions * mealsPerWeek /
        (plan.persons * baseMeals)) / 100;
      const selectedDishes = plan.menu.filter(dish => dishIds.includes(dish.id)).map(dish => dish.name);
      const order = await Order.create({
        userId, planId, deliveryDay, deliveryAddress: address, deliveryUnit: unit || null, deliveryPoint: point, paymentMethod,
        portions, mealsPerWeek, weeklyPrice, selectedDishes,
      }, { transaction });
      await SubscriptionEmail.create({
        orderId: order.id,
        recipient: user.email,
        details: {
          title: plan.title, deliveryDay, deliveryAddress: address, deliveryUnit: unit, paymentMethod,
          portions, mealsPerWeek, weeklyPrice, selectedDishes,
        },
      }, { transaction });
      return { status: 201, order: { ...order.toJSON(), nextDeliveryDate: upcomingDelivery(deliveryDay) } };
    });

    res.status(result.status).json(result.order ?? { error: result.error });
    if (result.order) void processSubscriptionEmails();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Не удалось выполнить операцию с подпиской" });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      where: { userId: req.user.id },
      include: [{ model: Plan, as: "plan" }],
    });
    res.status(200).json(orders.map(presentOrder));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Не удалось выполнить операцию с подпиской" });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      include: [
        { model: Plan, as: "plan" }, 
        { model: User, as: "user", attributes: ["email"] }
      ],
    });
    res.status(200).json(orders.map(presentOrder));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Не удалось выполнить операцию с подпиской" });
  }
};

exports.deleteOrder = async (req, res) => {
  try {
    const result = await sequelize.transaction(async transaction => {
      const order = await Order.findOne({
        where: req.user.role === "admin" ? { id: req.params.id } : { id: req.params.id, userId: req.user.id },
        transaction, lock: transaction.LOCK.UPDATE,
      });
      if (!order) return false;
      const [customer, plan] = await Promise.all([
        User.findByPk(order.userId, { attributes: ["email"], transaction }),
        Plan.findByPk(order.planId, { attributes: ["title"], transaction }),
      ]);
      if (!customer?.email) throw new Error("Customer email not found");
      // Remove unsent subscription confirmation; the cancellation must be the final email.
      await SubscriptionEmail.destroy({ where: { orderId: order.id }, transaction });
      await SubscriptionEmail.create({
        orderId: order.id,
        event: "cancelled",
        recipient: customer.email,
        details: { title: plan?.title || "Бокс", cancelledByAdmin: req.user.role === "admin" },
      }, { transaction });
      await order.destroy({ transaction });
      return true;
    });
    if (!result) return res.status(404).json({ error: "Заказ не найден" });
    res.status(200).json({ message: "Подписка отменена. Клиенту отправляется уведомление на почту." });
    void processSubscriptionEmails();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Не удалось выполнить операцию с подпиской" });
  }
};

exports.updateOrder = async (req, res) => {
  const { action, deliveryDay, deliveryAddress, deliveryUnit, deliveryPoint } = req.body ?? {};
  if (!["pause", "resume", "skip", "unskip", "delivery"].includes(action)) {
    return res.status(400).json({ error: "Неизвестное действие" });
  }
  const address = typeof deliveryAddress === "string" ? deliveryAddress.trim() : "";
  const unit = readDeliveryUnit(deliveryUnit);
  if (action === "delivery" && (!Number.isInteger(deliveryDay) || deliveryDay < 1 || deliveryDay > 7 ||
      !validAddress(address) || unit === null)) {
    return res.status(400).json({ error: "Укажите адрес и день доставки" });
  }

  if (action === "delivery" && deliveryPoint != null && !validPoint(deliveryPoint)) {
    return res.status(400).json({ error: "Выберите корректную точку доставки." });
  }

  try {
    const result = await sequelize.transaction(async transaction => {
      const order = await Order.findOne({
        where: { id: req.params.id, userId: req.user.id },
        transaction, lock: transaction.LOCK.UPDATE,
      });
      if (!order) return { status: 404, error: "Подписка не найдена" };

      if (action === "delivery") {
        if (order.deliveryDay !== deliveryDay) {
          const previouslySkipped = order.skippedDelivery && order.skippedDelivery === upcomingDelivery(order.deliveryDay);
          order.skippedDelivery = previouslySkipped ? upcomingDelivery(deliveryDay) : null;
        }
        if (deliveryPoint !== undefined) {
          order.deliveryPoint = deliveryPoint === null ? null : roundedPoint(deliveryPoint);
        } else if (order.deliveryAddress !== address) {
          order.deliveryPoint = null;
        }
        order.set({ deliveryDay, deliveryAddress: address });
        if (deliveryUnit !== undefined) order.deliveryUnit = unit || null;
      }
      if (action === "pause" || action === "resume") order.paused = action === "pause";
      if (action === "skip") {
        const plan = await Plan.findByPk(order.planId, { attributes: ["isActive"], transaction });
        if (!plan?.isActive || order.paused || !order.deliveryDay) return { status: 409, error: "Пропуск доступен для активной подписки с выбранным днём доставки" };
        order.skippedDelivery = upcomingDelivery(order.deliveryDay);
      }
      if (action === "unskip") order.skippedDelivery = null;

      await order.save({ transaction });
      const updated = await Order.findByPk(order.id, { include: [{ model: Plan, as: "plan" }], transaction });
      return { status: 200, order: presentOrder(updated) };
    });
    res.status(result.status).json(result.order ?? { error: result.error });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Не удалось изменить подписку" });
  }
};
