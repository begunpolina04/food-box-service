"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Plan extends Model {
    static associate(models) {
     
    }
  }

  Plan.init(
    {
      photo: DataTypes.BLOB,
      photoKey: DataTypes.UUID,
      availabilityVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      menu: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
        get() {
          const menu = this.getDataValue("menu");
          return Array.isArray(menu) ? menu.map(({ minutes, ...dish }) => dish) : menu;
        },
        validate: {
          validMenu(value) {
            if (!Array.isArray(value) || value.length > 14 ||
                value.some(dish => !dish || typeof dish.id !== "string" || !dish.id || dish.id.length > 80 ||
                  typeof dish.name !== "string" || !dish.name.trim() || dish.name.length > 120 ||
                  typeof dish.ingredients !== "string" || !dish.ingredients.trim() || dish.ingredients.length > 600 ||
                  typeof dish.allergens !== "string" || dish.allergens.length > 250 ||
                  (dish.nutrition != null && !["kcal", "protein", "fat", "carbs"].every(key =>
                    Number.isFinite(dish.nutrition[key]) && dish.nutrition[key] >= 0 &&
                    dish.nutrition[key] <= (key === "kcal" ? 3500 : 500)))) ||
                new Set(value.map(dish => dish.id)).size !== value.length) {
              throw new Error("Проверьте блюда в меню бокса");
            }
          },
        },
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      pricePerWeek: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      mealsPerWeek: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      persons: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      servingsPerWeek: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: "Plan",
      defaultScope: { attributes: { exclude: ["photo"] } },
    },
  );

  return Plan;
};
