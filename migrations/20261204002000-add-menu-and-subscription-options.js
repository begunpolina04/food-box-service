"use strict";

const menus = require("../data/demoMenus");

const orderColumns = {
  portions: DataTypes => DataTypes.SMALLINT,
  mealsPerWeek: DataTypes => DataTypes.SMALLINT,
  selectedDishes: DataTypes => DataTypes.JSONB,
  weeklyPrice: DataTypes => DataTypes.DECIMAL(10, 2),
  paused: DataTypes => DataTypes.BOOLEAN,
  skippedDelivery: DataTypes => DataTypes.DATEONLY,
};

module.exports = {
  async up(queryInterface, DataTypes) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.addColumn("Plans", "menu", {
        type: DataTypes.JSONB, allowNull: false, defaultValue: [],
      }, { transaction });

      for (const [title, menu] of Object.entries(menus)) {
        await queryInterface.sequelize.query('UPDATE "Plans" SET menu = CAST(:menu AS jsonb) WHERE title = :title', {
          replacements: { menu: JSON.stringify(menu), title }, transaction,
        });
      }

      for (const [column, dataType] of Object.entries(orderColumns)) {
        const options = column === "paused" ? { allowNull: false, defaultValue: false } : { allowNull: true };
        await queryInterface.addColumn("Orders", column, { type: dataType(DataTypes), ...options }, { transaction });
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async transaction => {
      for (const column of Object.keys(orderColumns)) {
        await queryInterface.removeColumn("Orders", column, { transaction });
      }
      await queryInterface.removeColumn("Plans", "menu", { transaction });
    });
  },
};
