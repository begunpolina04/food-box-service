const samplePhotos = {
  'Семейный бокс': 'family',
  'Фитнес & Протеин': 'protein',
  'Вегетарианский бокс': 'vegetable',
};

export const price = new Intl.NumberFormat('ru-BY', { maximumFractionDigits: 2 });

export function boxPhoto(plan) {
  const theme = Object.hasOwn(samplePhotos, plan.title) ? samplePhotos[plan.title] : 'neutral';
  return {
    theme,
    url: plan.photoKey ? `${import.meta.env.VITE_API_URL || ''}/api/plans/${plan.id}/photo?v=${plan.photoKey}` : null,
  };
}

export function configuredPrice(plan, people, dinnerCount) {
  const dinners = plan.menu.length ? dinnerCount : plan.mealsPerWeek;
  return Math.round(Number(plan.pricePerWeek) * 100 * people * dinners / (plan.persons * plan.mealsPerWeek)) / 100;
}

export function russianCount(count, forms) {
  const last = count % 10;
  return count % 100 >= 11 && count % 100 <= 14 ? forms[2] :
    last === 1 ? forms[0] : last >= 2 && last <= 4 ? forms[1] : forms[2];
}
