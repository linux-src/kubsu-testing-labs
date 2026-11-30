// ЛР 4. Автотесты saucedemo.com по сценариям 1–5.
// Запуск: npx playwright test   (журналы тест-кейсов — в reports/, HTML-отчёт — npx playwright show-report)
const { test, expect } = require('@playwright/test');
const { StepLog, SauceDemo } = require('./saucedemo');

// ожидаемые результаты — то, что получается у standard_user (сценарий 1)
const BACKPACK = 'Sauce Labs Backpack', BIKE = 'Sauce Labs Bike Light', BOLT = 'Sauce Labs Bolt T-Shirt';
const FLEECE = 'Sauce Labs Fleece Jacket', ONESIE = 'Sauce Labs Onesie', RED = 'Test.allTheThings() T-Shirt (Red)';

const ORDER = {
  az: [BACKPACK, BIKE, BOLT, FLEECE, ONESIE, RED],
  za: [RED, ONESIE, FLEECE, BOLT, BIKE, BACKPACK],
  lohi: [ONESIE, BIKE, BOLT, RED, BACKPACK, FLEECE],
  hilo: [FLEECE, BACKPACK, BOLT, RED, BIKE, ONESIE],
};

const added = (name, count) => `${name}: «Add to cart» → «Remove», в корзине ${count}`;

// Сценарий 1 целиком; для problem_user (сценарий 3) выполняются те же шаги
async function scenario1(app, user, title) {
  const log = new StepLog(title);
  await log.step('Вход под ' + user, 'Открыт каталог: Products', () => app.login(user));

  await log.step('Сортировка Name (Z to A)', ORDER.za.join(', '), () => app.sort('za'));
  await log.step('Добавить второй товар', added(ONESIE, 1), () => app.addItemAt(1));
  await log.step('Сортировка Price (low to high)', ORDER.lohi.join(', '), () => app.sort('lohi'));
  await log.step('Добавить третий товар', added(BOLT, 2), () => app.addItemAt(2));
  await log.step('Сортировка Price (high to low)', ORDER.hilo.join(', '), () => app.sort('hilo'));
  await log.step('Добавить второй с конца', added(BIKE, 3), () => app.addItemAt(-2));
  await log.step('Сортировка Name (A to Z)', ORDER.az.join(', '), () => app.sort('az'));
  await log.step('Добавить последний товар', added(RED, 4), () => app.addItemAt(-1));

  await log.step('Открыть корзину', [ONESIE, BOLT, BIKE, RED].join(', '), () => app.openCart());
  await log.step('Открыть описание второго товара в корзине', BOLT, () => app.openCartItem({ index: 1 }));
  await log.step('Удалить этот товар', '«Remove» → «Add to cart», в корзине 3', () => app.removeOnDetails());
  await log.step('Вернуться в корзину', [ONESIE, BIKE, RED].join(', '), () => app.openCart());
  await log.step('Открыть описание товара за $9.99', BIKE, () => app.openCartItem({ price: '$9.99' }));
  await log.step('Удалить этот товар', '«Remove» → «Add to cart», в корзине 2', () => app.removeOnDetails());
  await log.step('Вернуться в корзину', [ONESIE, RED].join(', '), () => app.openCart());

  await log.step('Checkout, ввести test / autotest / 123', 'test / autotest / 123',
    () => app.checkoutFill('test', 'autotest', '123'));
  await log.step('Continue, проверить total', 'Total: $25.90', () => app.checkoutContinue());
  await log.step('Finish, проверить сообщение', 'Thank you for your order!', () => app.checkoutFinish());
  await log.step('Reset App State', 'Корзина: 0', () => app.resetAppState());
  await log.step('Выйти', 'Открыта страница входа', () => app.logout());
  return log;
}

test('Сценарий 1: standard_user', async ({ page }) => {
  const log = await scenario1(new SauceDemo(page), 'standard_user', 'Сценарий 1: покупка под standard_user');
  log.save('scenario1_standard_user.md');
  expect(log.failed).toEqual([]);
});

test('Сценарий 2: locked_out_user', async ({ page }) => {
  const app = new SauceDemo(page);
  const log = new StepLog('Сценарий 2: вход под locked_out_user');
  await log.step('Вход под locked_out_user', 'Epic sadface: Sorry, this user has been locked out.',
    () => app.login('locked_out_user'));
  log.save('scenario2_locked_out_user.md');
  expect(log.failed).toEqual([]);
});

// problem_user и error_user специально сломаны на сайте, поэтому тест помечен test.fail():
// он ОБЯЗАН упасть. Если вдруг пройдёт — Playwright покажет это как ошибку.
test('Сценарий 3: problem_user', async ({ page }) => {
  test.fail(true, 'у problem_user есть дефекты — см. reports/scenario3_problem_user.md');
  const log = await scenario1(new SauceDemo(page), 'problem_user', 'Сценарий 3: problem_user выполняет сценарий 1');
  log.save('scenario3_problem_user.md');
  expect(log.failed).toEqual([]);
});

test('Сценарий 4: performance_glitch_user', async ({ page }) => {
  // всё работает, но медленно — даём действиям больше времени
  page.setDefaultTimeout(20_000);
  const app = new SauceDemo(page);
  const log = new StepLog('Сценарий 4: performance_glitch_user (в столбце «Время» — сколько ждали)');
  await log.step('Вход (ждём, пока отлагает)', 'Открыт каталог: Products', () => app.login('performance_glitch_user'));
  await log.step('Открыть описание первого товара', BACKPACK, async () => {
    await page.locator('[data-test=inventory-item-name]').first().click();
    return page.locator('.inventory_details_name').innerText();
  });
  await log.step('Добавить в корзину', 'в корзине 1', async () => {
    await page.click('[data-test=add-to-cart]');
    return `в корзине ${await app.cartBadge()}`;
  });
  await log.step('Вернуться к списку товаров (опять лагает)', 'Products', async () => {
    await page.click('[data-test=back-to-products]');
    return page.innerText('[data-test=title]');
  });
  await log.step('Сортировка Price (low to high)', ORDER.lohi.join(', '), () => app.sort('lohi'));
  await log.step('Добавить товар за $49.99', added(FLEECE, 2), () => app.addItemAt(5));
  await log.step('Reset App State', 'Корзина: 0', () => app.resetAppState());
  await log.step('Выйти', 'Открыта страница входа', () => app.logout());
  log.save('scenario4_performance_glitch_user.md');
  expect(log.failed).toEqual([]);
});

test('Сценарий 5: error_user', async ({ page }) => {
  test.fail(true, 'у error_user есть дефекты — см. reports/scenario5_error_user.md');
  const app = new SauceDemo(page);
  const log = new StepLog('Сценарий 5: error_user');
  await log.step('Вход под error_user', 'Открыт каталог: Products', () => app.login('error_user'));

  for (const [i, name] of ORDER.az.entries()) {
    await log.step(`Добавить «${name}»`, added(name, i + 1), () => app.addItemAt(i));
  }
  await log.step('Проверить, что добавились все', 'в корзине 6', async () => `в корзине ${await app.cartBadge()}`);

  const buttons = page.locator('[data-test=inventory-item] button');
  for (const [i, name] of ORDER.az.entries()) {
    await log.step(`Убрать «${name}»`, '«Remove» → «Add to cart»', async () => {
      const before = await buttons.nth(i).innerText();
      await buttons.nth(i).click();
      return `«${before}» → «${await buttons.nth(i).innerText()}»${app.popAlerts()}`;
    });
  }
  await log.step('Проверить, что всё убралось', 'в корзине 0', async () => `в корзине ${await app.cartBadge()}`);

  await log.step('Открыть корзину', '', () => app.openCart());
  await log.step('Checkout, ввести test / autotest / 123', 'test / autotest / 123',
    () => app.checkoutFill('test', 'autotest', '123'));
  await log.step('Continue', 'Total: $0.00', () => app.checkoutContinue());
  await log.step('Finish', 'Thank you for your order!', () => app.checkoutFinish());
  await log.step('Reset App State', 'Корзина: 0', () => app.resetAppState());
  await log.step('Выйти', 'Открыта страница входа', () => app.logout());
  log.save('scenario5_error_user.md');
  expect(log.failed).toEqual([]);
});
