// Помощники для автотестов saucedemo.com: действия на сайте и журнал шагов тест-кейса.
const fs = require('fs');
const path = require('path');
const { test } = require('@playwright/test');

const PASSWORD = 'secret_sauce';
const REPORTS = path.join(__dirname, '..', 'reports');

// Журнал тест-кейса: шаг, ожидаемый и фактический результат.
// Ошибка в шаге не прерывает сценарий — она записывается как фактический результат,
// поэтому за один прогон собираются все дефекты.
class StepLog {
  constructor(title) {
    this.title = title;
    this.rows = [];
  }

  async step(name, expected, action) {
    const start = Date.now();
    let actual;
    try {
      actual = await test.step(name, action);   // шаг виден и в HTML-отчёте Playwright
    } catch (e) {
      actual = 'Ошибка: ' + e.message.split('\n')[0];
    }
    const seconds = (Date.now() - start) / 1000;
    const ok = actual === expected;
    this.rows.push({ name, expected, actual, ok, seconds });
    console.log(`${ok ? 'OK ' : 'BAD'} ${name}: ${actual} (${seconds.toFixed(1)} с)`);
    return ok;
  }

  get failed() {
    return this.rows.filter(r => !r.ok);
  }

  save(filename) {
    const lines = [`# ${this.title}`, '',
      '| № | Шаг | Ожидаемый результат | Фактический результат | Время, с | Статус |',
      '|---|---|---|---|---|---|'];
    this.rows.forEach((r, i) => lines.push(
      `| ${i + 1} | ${r.name} | ${r.expected} | ${r.actual} | ${r.seconds.toFixed(1)} | ${r.ok ? 'PASS' : '**FAIL**'} |`));
    lines.push('', `Шагов: ${this.rows.length}, не прошло: ${this.failed.length}.`, '');
    fs.mkdirSync(REPORTS, { recursive: true });
    fs.writeFileSync(path.join(REPORTS, filename), lines.join('\n'));
  }
}

// Действия пользователя на сайте. Каждый метод возвращает строку — что реально произошло.
class SauceDemo {
  constructor(page) {
    this.page = page;
    this.alerts = [];
    // некоторые пользователи вызывают alert; запоминаем текст и закрываем окно
    page.on('dialog', async dialog => {
      this.alerts.push(dialog.message());
      await dialog.accept();
    });
  }

  popAlerts() {
    const text = this.alerts.join('; ');
    this.alerts = [];
    return text ? ` [alert: ${text}]` : '';
  }

  // --- вход и меню ---

  async login(user) {
    await this.page.goto('/');
    await this.page.fill('[data-test=username]', user);
    await this.page.fill('[data-test=password]', PASSWORD);
    await this.page.click('[data-test=login-button]');
    const error = this.page.locator('[data-test=error]');
    if (await error.count()) return error.innerText();
    await this.page.waitForURL('**/inventory.html');
    return 'Открыт каталог: ' + await this.page.innerText('[data-test=title]');
  }

  async openMenuItem(id) {
    await this.page.click('#react-burger-menu-btn');
    await this.page.click(id);
  }

  async resetAppState() {
    await this.openMenuItem('#reset_sidebar_link');
    await this.page.click('#react-burger-cross-btn');
    return `Корзина: ${await this.cartBadge()}`;
  }

  async logout() {
    await this.openMenuItem('#logout_sidebar_link');
    await this.page.waitForSelector('[data-test=login-button]');
    return 'Открыта страница входа';
  }

  // --- каталог ---

  async cartBadge() {
    const badge = this.page.locator('[data-test=shopping-cart-badge]');
    return (await badge.count()) ? Number(await badge.innerText()) : 0;
  }

  async itemNames() {
    return this.page.locator('[data-test=inventory-item-name]').allInnerTexts();
  }

  async sort(value) {
    await this.page.selectOption('[data-test=product-sort-container]', value);
    return (await this.itemNames()).join(', ') + this.popAlerts();
  }

  // нажать кнопку у товара на позиции index (0 — первый, -2 — второй с конца)
  async addItemAt(index) {
    const items = this.page.locator('[data-test=inventory-item]');
    if (index < 0) index += await items.count();
    const item = items.nth(index);
    const button = item.locator('button');
    const name = await item.locator('[data-test=inventory-item-name]').innerText();
    const before = await button.innerText();
    await button.click();
    const after = await button.innerText();
    return `${name}: «${before}» → «${after}», в корзине ${await this.cartBadge()}${this.popAlerts()}`;
  }

  // --- корзина и карточка товара ---

  async openCart() {
    await this.page.click('[data-test=shopping-cart-link]');
    // адрес в одностраничном приложении меняется раньше, чем перерисуется страница,
    // поэтому ждём сам список корзины и читаем имена только из него
    await this.page.locator('.cart_list').waitFor();
    return (await this.page.locator('.cart_item [data-test=inventory-item-name]').allInnerTexts()).join(', ');
  }

  // открыть карточку товара из корзины по номеру или по цене
  async openCartItem({ index = 0, price } = {}) {
    let items = this.page.locator('[data-test=inventory-item]');
    if (price) {
      items = items.filter({ has: this.page.locator('[data-test=inventory-item-price]', { hasText: price }) });
      if (await items.count() === 0) return `В корзине нет товара за ${price}`;
    }
    await items.nth(index).locator('[data-test=inventory-item-name]').click();
    // ждём именно карточку товара, иначе можно прочитать имя ещё со страницы корзины
    return this.page.locator('.inventory_details_name').innerText();
  }

  async removeOnDetails() {
    const button = this.page.locator('.inventory_details_desc_container button');
    const before = await button.innerText();
    await button.click();
    return `«${before}» → «${await button.innerText()}», в корзине ${await this.cartBadge()}${this.popAlerts()}`;
  }

  // --- оформление заказа ---

  async checkoutFill(first, last, postal) {
    await this.page.click('[data-test=checkout]');
    await this.page.waitForURL('**/checkout-step-one.html');
    // печатаем посимвольно, как пользователь, а не подставляем значение целиком
    const fields = { firstName: first, lastName: last, postalCode: postal };
    for (const [field, text] of Object.entries(fields)) {
      await this.page.locator(`[data-test=${field}]`).pressSequentially(text);
    }
    const values = [];
    for (const field of Object.keys(fields)) values.push(await this.page.inputValue(`[data-test=${field}]`));
    return values.join(' / ');
  }

  async checkoutContinue() {
    await this.page.click('[data-test=continue]');
    const error = this.page.locator('[data-test=error]');
    if (await error.count()) return error.innerText();
    await this.page.waitForURL('**/checkout-step-two.html');
    return this.page.innerText('[data-test=total-label]');
  }

  async checkoutFinish() {
    await this.page.click('[data-test=finish]');
    await this.page.waitForTimeout(500);
    if (!this.page.url().includes('checkout-complete')) {
      return 'Остались на странице ' + this.page.url().split('/').pop() + this.popAlerts();
    }
    return this.page.innerText('[data-test=complete-header]');
  }
}

module.exports = { StepLog, SauceDemo };
