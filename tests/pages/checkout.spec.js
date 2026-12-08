const { test, expect } = require('@playwright/test');
const { LoginPage } = require('./LoginPage');
const { CheckoutPage } = require('./CheckoutPage');

const title = process.env.FOODBOX_BOX_TITLE || 'Рыбный бокс';

const initial = {
  address: 'Минск, ул. Садовая, 8',
  unit: '14А',
  day: 'Четверг',
  payment: 'Наличными при получении',
};

const maxAddress = 'Минск, ул. ' + 'А'.repeat(226) + ', 8';

test.describe('Оформление подписки FoodBox', () => {
  let session;

  test.beforeAll(async ({ browser, baseURL }) => {
    const { FOODBOX_EMAIL: email, FOODBOX_PASSWORD: password } = process.env;

    if (!email || !password) {
      throw new Error('Укажи FOODBOX_EMAIL и FOODBOX_PASSWORD.');
    }

    const context = await browser.newContext({ baseURL });

    try {
      const page = await context.newPage();
      await new LoginPage(page).signIn(email, password);
      session = await context.storageState();
    } finally {
      await context.close();
    }
  });

  test.use({
    storageState: async ({}, use) => {
      await use(session);
    },
  });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  async function createSubscription(page, changes = {}, configure) {
    const checkout = new CheckoutPage(page);

    if (configure) {
      await checkout.openBoxDetails(title);
      await configure(page);
      await page.getByRole('button', {
        name: 'Перейти к оформлению',
        exact: true,
      }).click();
    } else {
      await checkout.openBox(title);
    }

    const data = { ...initial, ...changes };
    let orderId;

    try {
      await checkout.fill(data);

      const response = await checkout.submitAndGetResponse();
      const order = await response.json();

      if (response.status() === 201) {
        orderId = order.id;
      }

      expect(response.status(), JSON.stringify(order)).toBe(201);
      expect(Number.isInteger(orderId)).toBe(true);
      expect(order.deliveryUnit).toBe(data.unit || null);

      await checkout.openSubscriptions();

      const subscription = page.getByRole('listitem').filter({
        has: page.getByRole('heading', { name: title, exact: true }),
      });

      await expect(subscription).toContainText(data.address);
      await expect(subscription).toContainText(data.day);
      await expect(subscription).toContainText(data.payment);

      return order;
    } finally {
      if (Number.isInteger(orderId)) {
        const token = await page.evaluate(() => localStorage.getItem('token'));
        const response = await page.request.delete(`/api/orders/${orderId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        expect(response.status(), 'Удаление тестовой подписки').toBe(200);
      }
    }
  }

  test('TC-FB-01. Валидные данные', async ({ page }) => {
    await createSubscription(page);
  });

  const invalidCases = [
    ['02', 'Пустой адрес', { address: '' }, 'address', 'valueMissing'],
    ['03', 'Адрес из цифр', { address: '12345678' }, 'address', 'customError'],
    ['04', 'Адрес из 7 символов', { address: 'Минск,1' }, 'address', 'customError'],
    ['08', 'Адрес из пробелов', { address: '        ' }, 'address', 'customError'],
    ['09', 'День доставки не выбран', { day: '' }, 'day', 'valueMissing'],
  ];

  for (const [id, name, changes, field, reason] of invalidCases) {
    test(`TC-FB-${id}. ${name}`, async ({ page }) => {
      const checkout = new CheckoutPage(page);

      await checkout.openBox(title);
      await checkout.fill({ ...initial, ...changes });
      await checkout.submit();
      await checkout.expectInvalid(checkout[field], reason);
    });
  }

  test('TC-FB-05. Адрес из 8 символов', async ({ page }) => {
    await createSubscription(page, { address: 'Минск, 1' });
  });

  test('TC-FB-06. Адрес из 240 символов', async ({ page }) => {
    expect(maxAddress).toHaveLength(240);
    await createSubscription(page, { address: maxAddress });
  });

  test('TC-FB-07. Поле не принимает 241-й символ', async ({ page }) => {
    const checkout = new CheckoutPage(page);

    await checkout.openBox(title);
    await checkout.fill({ ...initial, address: maxAddress });
    await checkout.address.press('End');
    await checkout.address.press('1');

    await expect(checkout.address).toHaveValue(maxAddress);
  });

  async function selectDishes(page, count) {
    const choices = page.getByRole('checkbox', { name: 'Добавить как ужин' });
    await expect(choices.first()).toBeVisible();

    for (const [index, choice] of (await choices.all()).entries()) {
      await choice.setChecked(index < count);
    }
  }

  test('TC-FB-10. Ни одного блюда', async ({ page }) => {
    await new CheckoutPage(page).openBoxDetails(title);
    await selectDishes(page, 0);

    await expect(page.getByRole('button', {
      name: 'Перейти к оформлению',
      exact: true,
    })).toBeDisabled();
  });

  test('TC-FB-11. Одно блюдо на одного человека', async ({ page }) => {
    const order = await createSubscription(page, {}, async (box) => {
      await selectDishes(box, 1);
      await box.getByLabel('На сколько человек').selectOption('1');
    });

    expect(order.mealsPerWeek).toBe(1);
    expect(order.portions).toBe(1);
  });

  test('TC-FB-12. Оплата картой при получении', async ({ page }) => {
    const order = await createSubscription(page, {
      payment: 'Картой при получении',
    });

    expect(order.paymentMethod).toBe('card_on_delivery');
  });

  test('TC-FB-13. Квартира или офис не указаны', async ({ page }) => {
    await createSubscription(page, { unit: '' });
  });
});