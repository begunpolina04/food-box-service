"use strict";

module.exports = {
  up(queryInterface, T) {
    return queryInterface.addColumn("Orders", "deliveryPoint", { type: T.JSONB, allowNull: true });
  },

  down(queryInterface) {
    return queryInterface.removeColumn("Orders", "deliveryPoint");
  },
};
