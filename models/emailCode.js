module.exports = (sequelize, DataTypes) => sequelize.define("EmailCode", {
  email: { type: DataTypes.STRING, primaryKey: true },
  purpose: { type: DataTypes.STRING(16), primaryKey: true },
  digest: DataTypes.STRING(64),
  expiresAt: { type: DataTypes.DATE, allowNull: false },
  sentAt: { type: DataTypes.DATE, allowNull: false },
  windowStartedAt: { type: DataTypes.DATE, allowNull: false },
  sendCount: { type: DataTypes.SMALLINT, allowNull: false },
  attempts: { type: DataTypes.SMALLINT, allowNull: false },
}, { timestamps: false });
