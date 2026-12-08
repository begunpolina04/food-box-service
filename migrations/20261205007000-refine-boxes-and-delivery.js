"use strict";

const menus = require("../data/demoMenus");

module.exports = {
  async up(query, T) {
    await query.sequelize.transaction(async transaction => {
      await query.addColumn("Plans", "photo", { type: T.BLOB }, { transaction });
      await query.addColumn("Plans", "photoKey", { type: T.UUID }, { transaction });
      await query.addColumn("Orders", "deliveryUnit", { type: T.STRING(40) }, { transaction });
      await query.addColumn("Users", "defaultDeliveryUnit", { type: T.STRING(40) }, { transaction });
      await query.addColumn("Users", "defaultDeliveryPoint", { type: T.JSONB }, { transaction });
      await query.addColumn("Plans", "availabilityVersion", {
        type: T.INTEGER, allowNull: false, defaultValue: 0,
      }, { transaction });
      await query.addColumn("SubscriptionEmails", "id", { type: T.BIGINT, autoIncrement: true, allowNull: false }, { transaction });
      await query.removeConstraint("SubscriptionEmails", "SubscriptionEmails_pkey", { transaction });
      await query.addConstraint("SubscriptionEmails", { fields: ["id"], type: "primary key", transaction });
      await query.addColumn("SubscriptionEmails", "event", {
        type: T.STRING(16), allowNull: false, defaultValue: "confirmed",
      }, { transaction });

      const [plans] = await query.sequelize.query('SELECT id, title, menu FROM "Plans"', { transaction });
      for (const plan of plans) {
        const sample = Object.hasOwn(menus, plan.title) ? menus[plan.title] : null;
        if (!sample) continue;
        const byId = new Map(sample.map(dish => [dish.id, dish]));
        const current = plan.menu.map(dish => ({
          ...dish,
          nutrition: dish.nutrition ?? byId.get(dish.id)?.nutrition,
        }));
        const existing = new Set(current.map(dish => dish.id));
        const expanded = [...current, ...sample.filter(dish => !existing.has(dish.id))].slice(0, Math.max(current.length, 10));
        await query.bulkUpdate("Plans", { menu: JSON.stringify(expanded) }, { id: plan.id }, { transaction });
      }
    });
  },

  async down(query) {
    await query.sequelize.transaction(async transaction => {
      await query.bulkDelete("SubscriptionEmails", { event: ["suspended", "available"] }, { transaction });
      await query.removeColumn("SubscriptionEmails", "event", { transaction });
      await query.removeColumn("SubscriptionEmails", "id", { transaction });
      await query.addConstraint("SubscriptionEmails", { fields: ["orderId"], type: "primary key", transaction });
      await query.removeColumn("Plans", "availabilityVersion", { transaction });
      await query.removeColumn("Users", "defaultDeliveryPoint", { transaction });
      await query.removeColumn("Users", "defaultDeliveryUnit", { transaction });
      await query.removeColumn("Orders", "deliveryUnit", { transaction });
      await query.removeColumn("Plans", "photoKey", { transaction });
      await query.removeColumn("Plans", "photo", { transaction });
    });
  },
};
