import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Виджет "Рассчитать кредит" – блок на карточке авто.
 * Содержит калькулятор и форму заявки.
 */
export class CreditWidget extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);

    this.form = page.locator('form.tr-credit-form');

    // Калькулятор. У Angular-компонента id дублируется на host-элементе,
    // поэтому берётся именно <input> (иначе strict mode violation).
    this.initialPaymentInput = page.locator('input#initialPayment');
    this.initialPercentInput = page.locator('input#initialPercent');
    this.loanTermInput = page.locator('input#loanTerm');
    this.termSliderHandle = page.locator(
      'tr-credit-loan-term-input[formcontrolname="loanTerm"] span[role="slider"]',
    );
    this.rateLabel = this.form.getByText('Ставка');
    this.monthlyPaymentLabel = this.form.getByText('Платеж в месяц');

    // Форма заявки (scoped внутри form.tr-credit-form)
    this.nameInput = this.form.locator('input[formcontrolname="name"]');
    this.phoneInput = this.form.locator('input[name="tel"]');
    // Согласие — кастомный чекбокс (opacity:0), берётся сам <input> для чтения состояния.
    this.consentCheckbox = this.form.locator('input[type="checkbox"]').first();
    this.consentText = this.form
      .getByText(/согласие на обработку персональных данных/i)
      .first();
    this.submitButton = this.form.locator('button[type="submit"]');
  }

  /** Прокрутить к блоку кредита (кнопка-триггер делает якорный скролл). */
  async reveal() {
    const trigger = this.page.getByRole('button', { name: 'Рассчитать кредит' }).first();
    if (await trigger.isVisible().catch(() => false)) {
      await trigger.click().catch(() => {});
    }
    await this.form.scrollIntoViewIfNeeded();
    await expect(this.form).toBeVisible();
  }

  async open() {
    await this.reveal();
  }

  /**
   * Числовое значение «Платёж в месяц» (рубли), распарсенное из текста формы.
   * Значение подгружается асинхронно, поэтому строка ищется гибко.
   * @returns {Promise<number|null>}
   */
  async monthlyPaymentAmount() {
    const text = await this.form.innerText();
    const line = text.split('\n').find((l) => /₽/.test(l) && /от/i.test(l));
    if (!line) return null;
    const digits = line.replace(/[^\d]/g, '');
    return digits ? Number(digits) : null;
  }

  /** Дождаться, пока асинхронно посчитается ежемесячный платёж. */
  async waitForPaymentComputed(timeout = 40_000) {
    await expect
      .poll(async () => this.monthlyPaymentAmount(), {
        message: 'Ежемесячный платёж не посчитался',
        timeout,
      })
      .toBeGreaterThan(0);
  }

  /**
   * Изменить срок кредита через слайдер (стрелками), т.к. прямой ввод
   * в input откатывается (значение ведётся слайдером).
   * @param {number} steps сколько «шагов» стрелкой (знак задаёт направление)
   */
  async nudgeTerm(steps = 1) {
    await this.termSliderHandle.scrollIntoViewIfNeeded();
    await this.termSliderHandle.focus();
    const key = steps < 0 ? 'ArrowLeft' : 'ArrowRight';
    for (let i = 0; i < Math.abs(steps); i += 1) {
      await this.termSliderHandle.press(key);
    }
  }

  /** Заполнить телефон «сырой» строкой (с буквами) для проверки маски. */
  async typePhone(raw) {
    await this.dismissCallbackPopup();
    await this.phoneInput.scrollIntoViewIfNeeded();
    await this.phoneInput.click();
    await this.phoneInput.fill('');
    await this.phoneInput.pressSequentially(raw, { delay: 20 });
  }

  async fillPhone(raw) {
    await this.typePhone(raw);
  }

  async checkRequiredValidation() {
    await expect(this.form).toHaveClass(/ng-invalid/);
    await expect(this.submitButton).toBeVisible();
  }

  async phoneValue() {
    return this.phoneInput.inputValue();
  }
}
