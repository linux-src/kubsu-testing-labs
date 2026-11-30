// @ts-check
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  // сценарии меняют общую корзину пользователя на сайте — гоняем строго по очереди
  workers: 1,
  fullyParallel: false,
  timeout: 120_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'https://www.saucedemo.com',
    // короткий таймаут действий: если у «сломанного» пользователя элемента нет,
    // шаг быстро падает и записывается в журнал, а не висит 30 секунд
    actionTimeout: 5_000,
    screenshot: 'on',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
