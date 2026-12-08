"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn("Orders", "deliveryAddress", {
        type: Sequelize.STRING(240),
        allowNull: true,
      }, { transaction });
      await queryInterface.addColumn("Orders", "paymentMethod", {
        type: Sequelize.STRING(32),
        allowNull: true,
      }, { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeColumn("Orders", "paymentMethod", { transaction });
      await queryInterface.removeColumn("Orders", "deliveryAddress", { transaction });
    });
  },
};
