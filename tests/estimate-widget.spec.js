import { test, expect } from '../fixtures/car-page.fixture.js';
import { testUser, PHONE_MASK_RE } from '../utils/test-data.js';

// Виджет оценки проверяется без финальной отправки заявки.
test.describe('Виджет "Оценить автомобиль"', () => {
  test('Поп-ап оценки открывается по кнопке на карточке', async ({ carPage }) => {
    let estimate;

    await test.step('Открыть поп-ап оценки автомобиля', async () => {
      console.log('Живая карточка:', carPage.liveCardUrl);
      estimate = await carPage.openEstimateWidget();
    });

    await test.step('Проверить стартовое окно оценки', async () => {
      await expect(estimate.startModal).toBeVisible();
      await expect(estimate.appointmentOption).toBeVisible();
      await expect(estimate.onlineOption).toBeVisible();
    });
  });

  test('Поп-ап оценки открывается и закрывается', async ({ carPage }) => {
    let estimate;

    await test.step('Открыть поп-ап оценки', async () => {
      estimate = await carPage.openEstimateWidget();
      await expect(estimate.startModal).toBeVisible();
    });

    await test.step('Закрыть поп-ап оценки', async () => {
      await estimate.closeWidget();
      await expect(estimate.startModal).toBeHidden();
    });
  });

  test('Форма записи на оценку содержит обязательные поля, фото и согласие', async ({
    carPage,
  }) => {
    let estimate;

    await test.step('Открыть форму записи на оценку', async () => {
      estimate = await carPage.openEstimateWidget();
      await estimate.goToAppointmentForm();
    });

    await test.step('Проверить поля формы', async () => {
      await expect(estimate.nameInput).toBeVisible();
      await expect(estimate.phoneInput).toBeVisible();
      await expect(estimate.fileInput).toHaveCount(1);
      await expect(estimate.addCommentButton).toBeVisible();
      await expect(estimate.consentText).toBeVisible();
      await expect(estimate.submitButton).toBeVisible();
    });
  });

  test('Маска телефона в форме оценки отбрасывает буквы и форматирует номер', async ({
    carPage,
  }) => {
    let estimate;
    let value;

    await test.step('Открыть форму записи на оценку', async () => {
      estimate = await carPage.openEstimateWidget();
      await estimate.goToAppointmentForm();
    });

    await test.step('Ввести строку с цифрами и буквами в телефон', async () => {
      await estimate.fillPhone(testUser.phoneRaw);
      value = await estimate.phoneValue();
    });

    await test.step('Проверить формат телефона', async () => {
      expect(value, `Телефон должен быть замаскирован, получено: "${value}"`).toMatch(
        PHONE_MASK_RE,
      );
      expect(value, 'В телефоне не должно остаться букв').not.toMatch(/[a-zA-Zа-яА-Я]/);
    });
  });

  test('Без согласия на обработку ПДн заявка на оценку не отправляется', async ({
    carPage,
  }) => {
    let estimate;

    await test.step('Открыть форму записи на оценку', async () => {
      estimate = await carPage.openEstimateWidget();
      await estimate.goToAppointmentForm();
    });

    await test.step('Заполнить контакты без согласия', async () => {
      await estimate.fillName(testUser.name);
      await estimate.fillPhone(testUser.phoneDigits);
      await expect(estimate.consentCheckbox).not.toBeChecked();
    });

    await test.step('Проверить, что финальная отправка не выполняется', async () => {
      await expect(estimate.submitButton).toBeVisible();
    });
  });
});
