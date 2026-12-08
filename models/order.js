"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Order extends Model {
    static associate(models) {
      Order.belongsTo(models.User, { foreignKey: "userId", as: "user" });
      Order.belongsTo(models.Plan, { foreignKey: "planId", as: "plan" });
    }
  }

  Order.init(
    {
      userId: { type: DataTypes.INTEGER, allowNull: false },
      planId: { type: DataTypes.INTEGER, allowNull: false },
      deliveryDay: { type: DataTypes.SMALLINT, allowNull: true },
      deliveryUnit: DataTypes.STRING(40),
      deliveryPoint: DataTypes.JSONB,
      deliveryAddress: { type: DataTypes.STRING(240), allowNull: true },
      paymentMethod: { type: DataTypes.STRING(32), allowNull: true },
      portions: DataTypes.SMALLINT,
      mealsPerWeek: DataTypes.SMALLINT,
      selectedDishes: DataTypes.JSONB,
      weeklyPrice: DataTypes.DECIMAL(10, 2),
      paused: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      skippedDelivery: DataTypes.DATEONLY,
      status: { type: DataTypes.STRING, defaultValue: "Оформлен" },
    },
    {
      sequelize,
      modelName: "Order",
    }
  );

  return Order;
};