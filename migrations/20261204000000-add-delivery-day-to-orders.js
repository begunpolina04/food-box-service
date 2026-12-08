"use strict";

module.exports = {
  up(queryInterface, Sequelize) {
    return queryInterface.addColumn("Orders", "deliveryDay", {
      type: Sequelize.SMALLINT,
      allowNull: true,
    });
  },

  down(queryInterface) {
    return queryInterface.removeColumn("Orders", "deliveryDay");
  },
};
