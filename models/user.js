"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
    }
  }

  User.init(
    {
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
        },
      },
      passwordHash: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      displayName: DataTypes.STRING(80),
      defaultDeliveryUnit: DataTypes.STRING(40),
      defaultDeliveryPoint: DataTypes.JSONB,
      defaultDeliveryAddress: DataTypes.STRING(240),
      sessionVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      role: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "user",
      },
    },
    {
      sequelize,
      modelName: "User",
    },
  );

  return User;
};
