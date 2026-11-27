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
      status: { type: DataTypes.STRING, defaultValue: "Оформлен" },
    },
    {
      sequelize,
      modelName: "Order",
    }
  );

  return Order;
};