const { expect } = require('@playwright/test');

class LoginPage {
  constructor(page) {
    this.page = page;
    this.email = page.getByLabel('Электронная почта', { exact: true });
    this.password = page.getByLabel('Пароль', { exact: true });
    this.loginButton = page.getByRole('button', {
      name: 'Войти',
      exact: true,
    });
  }

  async signIn(email, password) {
    await this.page.goto('/login');
    await this.email.fill(email);
    await this.password.fill(password);
    await this.loginButton.click();

    await expect(this.page.getByRole('link', {
      name: 'Личный кабинет',
      exact: true,
    })).toBeVisible();
  }
}

module.exports = { LoginPage };