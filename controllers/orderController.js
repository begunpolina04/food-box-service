const { Order, Plan, User } = require("../models");

exports.createOrder = async (req, res) => {
  try {
    const { planId } = req.body;
    const userId = req.user.id;
    const order = await Order.create({ userId, planId });
    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      where: { userId: req.user.id },
      include: [{ model: Plan, as: "plan" }],
    });
    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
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
    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ 
      where: { id: req.params.id, userId: req.user.id } // Ищем только свой заказ!
    });
    
    if (!order) {
      return res.status(404).json({ error: "Заказ не найден" });
    }
    
    await order.destroy();
    res.status(200).json({ message: "Заказ отменен" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};