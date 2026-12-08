"use strict";

module.exports = {
  async up(queryInterface, T) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.createTable("SubscriptionEmails", {
        orderId: { type: T.INTEGER, primaryKey: true, allowNull: false },
        recipient: { type: T.STRING, allowNull: false },
        details: { type: T.JSONB, allowNull: false },
        attempts: { type: T.SMALLINT, allowNull: false, defaultValue: 0 },
        nextAttemptAt: { type: T.DATE, allowNull: false },
      }, { transaction });
      await queryInterface.addIndex("SubscriptionEmails", ["nextAttemptAt"], { transaction });
    });
  },

  down(queryInterface) {
    return queryInterface.dropTable("SubscriptionEmails");
  },
};
