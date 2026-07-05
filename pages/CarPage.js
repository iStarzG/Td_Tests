import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';
import { CreditWidget } from './CreditWidget.js';
import { EstimateWidget } from './EstimateWidget.js';
import { USED_SHOWCASE_PATH, DEFAULT_CARD_URL } from '../utils/test-data.js';

/**
 * Карточка автомобиля м53.ru.
 * Открывает рабочую карточку и отдает Page Object классы виджетов.
 */
export class CarPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.estimateTrigger = page.getByRole('button', { name: 'Оцените ваш автомобиль' });
    this.creditTrigger = page.getByRole('button', { name: 'Рассчитать кредит' }).first();
    this.breadcrumbs = page.locator('tr-breadcrumbs');
  }

  /**
   * Открыть карточку: сначала пробуется дефолтный URL, если виджетов нет,
   * берётся первая рабочая карточка с витрины.
   * Angular-SPA сначала показывает экран загрузки, поэтому ожидается
   * появление виджетов по элементам, а не по фиксированному таймауту.
   */
  async openLiveCard() {
    await this.page.goto(DEFAULT_CARD_URL, { waitUntil: 'domcontentloaded' });
    if (await this.waitForCardReady()) {
      return this.page.url();
    }
    return this.openFirstShowcaseCard();
  }

  async open() {
    return this.openLiveCard();
  }

  /** Открыть первую живую карточку б/у авто с витрины. */
  async openFirstShowcaseCard() {
    await this.page.goto(USED_SHOWCASE_PATH, { waitUntil: 'domcontentloaded' });
    // Ожидание, пока SPA дорисует ссылки карточек (url карточки содержит /u<digits>).
    await this.page.waitForFunction(
      () =>
        Array.from(document.querySelectorAll('a[href*="/buy-cars/used/"]')).some((a) =>
          /\/u\d+(?:$|[/?#(])/.test(a.getAttribute('href') || ''),
        ),
      undefined,
      { timeout: 45_000 },
    );
    const href = await this.page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a[href*="/buy-cars/used/"]'))
        .map((a) => a.getAttribute('href'))
        .filter((h) => h && /\/u\d+(?:$|[/?#(])/.test(h));
      return links[0] || null;
    });
    expect(href, 'На витрине не найдено ни одной живой карточки авто').toBeTruthy();
    await this.page.goto(href, { waitUntil: 'domcontentloaded' });
    expect(await this.waitForCardReady(), 'Открытая карточка не содержит виджетов').toBeTruthy();
    return this.page.url();
  }

  /**
   * Дождаться готовности карточки: оба ключевых виджета отрисованы.
   * Возвращает true/false вместо throw, чтобы вызывающий код мог выбрать другой URL.
   */
  async waitForCardReady(timeout = 45_000) {
    try {
      await this.creditTrigger.waitFor({ state: 'attached', timeout });
      await this.estimateTrigger.waitFor({ state: 'attached', timeout });
      return true;
    } catch {
      return false;
    }
  }

  /** @returns {CreditWidget} */
  credit() {
    return new CreditWidget(this.page);
  }

  /** @returns {EstimateWidget} */
  estimate() {
    return new EstimateWidget(this.page);
  }

  async openCreditWidget() {
    const credit = this.credit();
    await credit.reveal();
    return credit;
  }

  async openEstimateWidget() {
    const estimate = this.estimate();
    await estimate.open();
    return estimate;
  }
}
