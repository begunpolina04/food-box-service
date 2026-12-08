"use strict";

const { readFile } = require("node:fs/promises");
const path = require("node:path");
const boxes = require("../data/expandedBoxes");

const photoKey = index => `2062883b-08ab-4c36-9dbb-${String(index + 1).padStart(12, "0")}`;

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async transaction => {
      const [existing] = await queryInterface.sequelize.query('SELECT title FROM "Plans"', { transaction });
      const titles = new Set(existing.map(plan => plan.title));
      const rows = [];
      for (const [index, box] of boxes.entries()) {
        if (titles.has(box.title)) continue;
        const { key, menu, ...plan } = box;
        const photo = await readFile(path.join(__dirname, "../data/expanded-box-photos", `${key}.webp`));
        const timestamp = new Date();
        rows.push({
          ...plan, menu: JSON.stringify(menu), photo, photoKey: photoKey(index),
          isActive: true, servingsPerWeek: plan.persons * plan.mealsPerWeek,
          createdAt: timestamp, updatedAt: timestamp,
        });
      }
      if (rows.length) await queryInterface.bulkInsert("Plans", rows, { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      'DELETE FROM "Plans" p WHERE p."photoKey" IN (:keys) AND p."createdAt" = p."updatedAt" AND NOT EXISTS (SELECT 1 FROM "Orders" o WHERE o."planId" = p.id)',
      { replacements: { keys: boxes.map((_, index) => photoKey(index)) } },
    );
  },
};
