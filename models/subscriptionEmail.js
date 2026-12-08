module.exports = (sequelize, DataTypes) => sequelize.define("SubscriptionEmail", {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  orderId: { type: DataTypes.INTEGER, allowNull: false },
  event: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "confirmed" },
  recipient: { type: DataTypes.STRING, allowNull: false },
  details: { type: DataTypes.JSONB, allowNull: false },
  attempts: { type: DataTypes.SMALLINT, allowNull: false, defaultValue: 0 },
  nextAttemptAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, { timestamps: false });
