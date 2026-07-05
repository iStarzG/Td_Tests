// @ts-check
import { defineConfig, devices } from '@playwright/test';

/**
 * Конфигурация Playwright для тестов карточки авто m53.ru.
 * Тесты идут против живого сайта, поэтому таймауты и ретраи заданы с запасом.
 */
export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 1,
  workers: 1,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: 'https://m53.ru',
    viewport: { width: 1440, height: 900 },
    headless: true,
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    locale: 'ru-RU',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
