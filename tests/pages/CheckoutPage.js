const { expect } = require('@playwright/test');

function isCreateOrder(request) {
  return request.method() === 'POST'
    && new URL(request.url()).pathname === '/api/orders';
}

class CheckoutPage {
  constructor(page) {
    this.page = page;
    this.dialog = page.getByRole('dialog');
    this.address = this.dialog.getByLabel('Адрес доставки', { exact: true });
    this.unit = this.dialog.getByLabel('Квартира или офис', { exact: true });
    this.day = this.dialog.locator('select[name="deliveryDay"]');
    this.submitButton = this.dialog.getByRole('button', {
      name: 'Подтвердить подписку',
      exact: true,
    });

    this.createRequests = 0;
    page.on('request', (request) => {
      if (isCreateOrder(request)) {
        this.createRequests += 1;
      }
    });
  }

  async openBoxDetails(title) {
    const card = this.page.locator('.store-box').filter({
      has: this.page.getByRole('heading', { name: title, exact: true }),
    });

    await card.getByRole('link', { name: title, exact: true }).click();
  }

  async openBox(title) {
    await this.openBoxDetails(title);
    await this.page.getByRole('button', {
      name: 'Перейти к оформлению',
      exact: true,
    }).click();
    await expect(this.address).toBeVisible();
  }

  async fill({ address, unit, day, payment }) {
    // Помечаем поле как изменённое, чтобы профиль не подставил сохранённый адрес.
    if (address === '') {
      await this.address.fill(' ');
    }

    await this.address.fill(address);
    await this.unit.fill(unit);

    if (day) {
      await this.day.selectOption({ label: day });
    }

    const paymentOption = this.dialog.getByRole('radio', {
      name: payment,
      exact: true,
    });
    await paymentOption.check();
    await expect(paymentOption).toBeChecked();
  }

  async submit() {
    await this.submitButton.click();
  }

  async submitAndGetResponse() {
    const [response] = await Promise.all([
      this.page.waitForResponse((response) => isCreateOrder(response.request())),
      this.submit(),
    ]);
    return response;
  }

  async expectInvalid(input, reason) {
    await expect(input).toBeFocused();
    await expect.poll(() =>
      input.evaluate((element, reason) => element.validity[reason], reason)
    ).toBe(true);
    await expect(this.dialog).toBeVisible();
    expect(this.createRequests).toBe(0);
  }

  async openSubscriptions() {
    await expect(this.dialog.getByRole('heading', {
      name: 'Подписка оформлена',
      exact: true,
    })).toBeVisible();

    await this.dialog.getByRole('link', {
      name: 'Открыть мои подписки',
      exact: true,
    }).click();
  }
}

module.exports = { CheckoutPage };