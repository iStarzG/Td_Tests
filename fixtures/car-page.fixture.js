import { test as base, expect } from '@playwright/test';
import { CarPage } from '../pages/CarPage.js';

/**
 * Fixture, который открывает живую карточку авто и отдаёт готовый CarPage.
 * `liveCardUrl` — реальный URL открытой карточки (для логов/отчёта).
 */
export const test = base.extend({
  carPage: async ({ page }, use) => {
    const carPage = new CarPage(page);
    const url = await carPage.openLiveCard();
    await carPage.dismissCookieBanner();
    // Пробрасывается фактический URL, чтобы тест мог его залогировать.
    carPage.liveCardUrl = url;
    await use(carPage);
  },
});

export { expect };
