/**
 * Базовый Page Object. Хранит `page` и общие помощники,
 * которые переиспользуют остальные страницы/виджеты.
 */
export class BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
  }

  /** Прокрутить элемент в зону видимости (у Angular-SPA часто ленивый рендер). */
  async scrollIntoView(locator) {
    await locator.scrollIntoViewIfNeeded();
  }

  /** Закрыть баннер cookie/подтверждения, если он перекрывает клики. */
  async dismissCookieBanner() {
    const banner = this.page.getByRole('button', { name: /Принять|Хорошо|Согласен|Ок/i }).first();
    if (await banner.isVisible().catch(() => false)) {
      await banner.click().catch(() => {});
    }
  }

  /**
   * Закрыть таймерный поп-ап «Заказать звонок / Мы свяжемся с вами...»,
   * который сайт открывает сам по себе и который перекрывает виджеты.
   */
  async dismissCallbackPopup() {
    const popup = this.page
      .getByRole('dialog')
      .filter({ hasText: /Мы свяжемся|удобное время|Заказать звонок/i });
    if (await popup.count()) {
      await this.page.keyboard.press('Escape').catch(() => {});
      const close = popup.locator('button').first();
      if (await close.isVisible().catch(() => false)) {
        await close.click().catch(() => {});
      }
    }
  }
}
