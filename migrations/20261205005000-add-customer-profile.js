"use strict";

module.exports = {
  async up(queryInterface, T) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.addColumn("Users", "displayName", { type: T.STRING(80) }, { transaction });
      await queryInterface.addColumn("Users", "defaultDeliveryAddress", { type: T.STRING(240) }, { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.removeColumn("Users", "defaultDeliveryAddress", { transaction });
      await queryInterface.removeColumn("Users", "displayName", { transaction });
    });
  },
};
