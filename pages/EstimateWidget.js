import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Виджет "Оценить автомобиль" – модальный поп-ап.
 *
 * Флоу из двух модалок:
 *  1) стартовая модалка с выбором способа оценки;
 *  2) после "Записаться на оценку" открывается отдельное окно с формой.
 */
export class EstimateWidget extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);

    this.trigger = page.getByRole('button', { name: 'Оцените ваш автомобиль' });

    // Стартовая модалка с выбором способа оценки.
    this.startModal = page.locator('tr-modal-window.tr-evaluation-modal');
    this.onlineOption = this.startModal.getByRole('button', { name: 'Оценить онлайн' });
    this.appointmentOption = this.startModal.getByRole('button', { name: 'Записаться на оценку' });
    this.closeButton = this.startModal.locator('.tr-close').first();

    // Форма-заявка живёт в отдельном модальном окне (определяется по input[type=file]).
    this.fileInput = page.locator('#validatedCustomFile');
    this.appointmentModal = page
      .locator('tr-modal-window')
      .filter({ has: this.fileInput });
    this.nameInput = this.appointmentModal.locator('input[formcontrolname="name"]');
    this.phoneInput = this.appointmentModal.locator('input[name="tel"]');
    this.addCommentButton = this.appointmentModal.getByRole('button', {
      name: 'Добавить комментарий',
    });
    this.consentText = this.appointmentModal
      .getByText(/согласие на обработку персональных данных/i)
      .first();
    this.consentCheckbox = this.appointmentModal.locator('input[type="checkbox"]').first();
    this.submitButton = this.appointmentModal.getByRole('button', { name: 'Записаться на оценку' });
  }

  /** Открыть стартовую модалку оценки. */
  async open() {
    await this.dismissCallbackPopup();
    await this.trigger.scrollIntoViewIfNeeded();
    await this.trigger.click();
    await expect(this.startModal).toBeVisible();
  }

  /** Перейти со стартовой модалки на форму записи (второе модальное окно). */
  async goToAppointmentForm() {
    await this.appointmentOption.click();
    await expect(this.nameInput).toBeVisible();
  }

  async close() {
    await this.closeButton.click();
    await expect(this.startModal).toBeHidden();
  }

  async closeWidget() {
    await this.close();
  }

  async typePhone(raw) {
    await this.phoneInput.click();
    await this.phoneInput.fill('');
    await this.phoneInput.pressSequentially(raw, { delay: 20 });
  }

  async fillPhone(raw) {
    await this.typePhone(raw);
  }

  async phoneValue() {
    return this.phoneInput.inputValue();
  }

  async fillName(name) {
    await this.nameInput.fill(name);
  }
}
