const menus = require("./demoMenus");
const [family, protein, vegetable] = Object.values(menus);
const index = (menu) => new Map(menu.map(dish => [dish.id, dish]));
const f = index(family);
const p = index(protein);
const v = index(vegetable);

function dish(id, name, ingredients, allergens, protein, fat, carbs) {
  return { id, name, ingredients, allergens,
    nutrition: { kcal: 4 * protein + 9 * fat + 4 * carbs, protein, fat, carbs } };
}

module.exports = [
  {
    key: "fish", title: "Рыбный бокс", persons: 2, mealsPerWeek: 3, pricePerWeek: 119,
    description: "Лосось, треска и тунец с простыми гарнирами и зеленью.",
    menu: [
      dish("lemon-salmon", "Лосось с лимонным маслом и картофелем", "Лосось, картофель, лимон, сливочное масло, укроп", "Рыба, молоко", 34, 24, 43),
      f.get("fish"), p.get("tuna"), p.get("salmon"),
    ],
  },
  {
    key: "levant", title: "Левантийский бокс", persons: 2, mealsPerWeek: 3, pricePerWeek: 105,
    description: "Булгур, нут и пряная курица. Лимон, тахини и зелень к ужину.",
    menu: [
      dish("shawarma", "Курица с булгуром, огурцом и тахини", "Куриное филе, булгур, огурец, тахини, лимон, кумин", "Пшеница, кунжут", 38, 19, 47),
      v.get("falafel"), v.get("shakshuka"), v.get("eggplant"),
    ],
  },
  {
    key: "slow", title: "Бокс для неспешных ужинов", persons: 4, mealsPerWeek: 3, pricePerWeek: 151,
    description: "Говядина, печёные овощи и блюда, которые удобно подавать на общий стол.",
    menu: [
      dish("beef-mushroom", "Говядина с грибами и картофельным пюре", "Говядина, шампиньоны, картофель, молоко, тимьян", "Молоко", 34, 23, 45),
      f.get("stew"), f.get("meatballs"), f.get("chicken"),
    ],
  },
  {
    key: "spice", title: "Пряный бокс", persons: 2, mealsPerWeek: 3, pricePerWeek: 109,
    description: "Кокосовый карри, нут и тёплые специи. Остроту можно настроить при приготовлении.",
    menu: [
      dish("coconut-chicken", "Кокосовый карри с курицей и рисом", "Куриное филе, рис, кокосовое молоко, перец, карри", "", 36, 20, 54),
      v.get("curry"), f.get("pilaf"), v.get("shakshuka"),
    ],
  },
  {
    key: "italy", title: "Итальянские ужины", persons: 2, mealsPerWeek: 3, pricePerWeek: 104,
    description: "Паста, ньокки и ризотто с томатами, грибами и зеленью.",
    menu: [
      dish("tomato-linguine", "Лингвини с печёными томатами и базиликом", "Лингвини, томаты, базилик, оливковое масло, пармезан", "Пшеница, молоко", 19, 17, 69),
      v.get("gnocchi"), v.get("risotto"), f.get("pasta"),
    ],
  },
  {
    key: "green", title: "Зелёный бокс", persons: 1, mealsPerWeek: 3, pricePerWeek: 59,
    description: "Растительные ужины с листовой зеленью, бобовыми и крупами.",
    menu: [
      dish("green-bowl", "Боул с белой фасолью, авокадо и киноа", "Белая фасоль, авокадо, киноа, шпинат, огурец, лимон", "", 19, 22, 49),
      v.get("udon"), v.get("eggplant"), v.get("falafel"),
    ],
  },
  {
    key: "wok", title: "Бокс с ужинами для вока", persons: 2, mealsPerWeek: 3, pricePerWeek: 116,
    description: "Лапша и рис с овощами, говядиной, тофу и креветками.",
    menu: [
      dish("korean-beef", "Говядина с рисом, морковью и кунжутом", "Говядина, рис, морковь, огурец, соевый соус, кунжут", "Соя, пшеница, кунжут", 33, 18, 56),
      v.get("udon"), p.get("tofu"), p.get("shrimp"),
    ],
  },
  {
    key: "oven", title: "Всё в духовку", persons: 4, mealsPerWeek: 3, pricePerWeek: 148,
    description: "Готовые идеи для противня: индейка, курица и овощи с травами.",
    menu: [
      dish("turkey-tray", "Индейка с корнеплодами и розмарином", "Филе индейки, картофель, пастернак, морковь, розмарин", "", 37, 15, 45),
      f.get("chicken"), f.get("salmon-potatoes"), v.get("pumpkin"),
    ],
  },
  {
    key: "brunch", title: "Завтрак на ужин", persons: 2, mealsPerWeek: 3, pricePerWeek: 88,
    description: "Яйца, блинчики и драники для простых домашних ужинов.",
    menu: [
      dish("feta-eggs", "Шакшука с печёным перцем и фетой", "Яйца, томаты, печёный перец, фета, петрушка", "Яйца, молоко", 23, 23, 24),
      p.get("omelette"), f.get("pancakes"), f.get("pancake-chicken"),
    ],
  },
  {
    key: "mushroom", title: "Грибной бокс", persons: 2, mealsPerWeek: 3, pricePerWeek: 96,
    description: "Грибы, крупы и зимние овощи с тимьяном и пармезаном.",
    menu: [
      dish("barley-mushroom", "Перлотто с шампиньонами и тимьяном", "Перловка, шампиньоны, лук, тимьян, пармезан", "Ячмень, молоко", 18, 17, 63),
      v.get("risotto"), v.get("lentil"), v.get("pumpkin"),
    ],
  },
];
