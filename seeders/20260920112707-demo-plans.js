"use strict";

const menus = require("../data/demoMenus");

module.exports = {
  async up(queryInterface) {
    const plans = [
      {
        title: "Семейный бокс",
        description: "Набор ужинов на 4 человек на 5 дней с простыми рецептами",
        pricePerWeek: 173.33,
        mealsPerWeek: 5,
        persons: 4,
        isActive: true,
        servingsPerWeek: 20,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        title: "Фитнес & Протеин",
        description:
          "Сбалансированные блюда с высоким содержанием белка и подсчетом КБЖУ",
        pricePerWeek: 126.57,
        mealsPerWeek: 6,
        persons: 1,
        isActive: true,
        servingsPerWeek: 6,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        title: "Вегетарианский бокс",
        description: "Разнообразные блюда без мяса и птицы, богатые клетчаткой",
        pricePerWeek: 106.67,
        mealsPerWeek: 5,
        persons: 2,
        isActive: true,
        servingsPerWeek: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const [existing] = await queryInterface.sequelize.query('SELECT title FROM "Plans"');
    const titles = new Set(existing.map(({ title }) => title));
    const missingPlans = plans.filter(({ title }) => !titles.has(title));
    if (missingPlans.length) await queryInterface.bulkInsert("Plans", missingPlans.map(plan => ({ ...plan, menu: JSON.stringify(menus[plan.title]) })));
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("Plans", null, {});
  },
};
