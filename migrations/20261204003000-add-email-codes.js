"use strict";

module.exports = {
  async up(queryInterface, T) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.addColumn("Users", "sessionVersion", {
        type: T.INTEGER, allowNull: false, defaultValue: 0,
      }, { transaction });
      await queryInterface.createTable("EmailCodes", {
        email: { type: T.STRING, primaryKey: true, allowNull: false },
        purpose: { type: T.STRING(16), primaryKey: true, allowNull: false },
        digest: { type: T.STRING(64), allowNull: true },
        expiresAt: { type: T.DATE, allowNull: false },
        sentAt: { type: T.DATE, allowNull: false },
        windowStartedAt: { type: T.DATE, allowNull: false },
        sendCount: { type: T.SMALLINT, allowNull: false },
        attempts: { type: T.SMALLINT, allowNull: false },
      }, { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.dropTable("EmailCodes", { transaction });
      await queryInterface.removeColumn("Users", "sessionVersion", { transaction });
    });
  },
};
