import { test, expect } from '../fixtures/car-page.fixture.js';
import { testUser, PHONE_MASK_RE } from '../utils/test-data.js';

// Кредитный блок не отправляет заявку в этих тестах. Проверяется сценарий до финального submit.
test.describe('Виджет "Рассчитать кредит"', () => {
  test('Блок кредита открывается из карточки автомобиля', async ({ carPage }) => {
    let credit;

    await test.step('Открыть кредитный блок', async () => {
      console.log('Живая карточка:', carPage.liveCardUrl);
      credit = await carPage.openCreditWidget();
    });

    await test.step('Проверить, что форма кредита видна', async () => {
      await expect(credit.form).toBeVisible();
    });
  });

  test('В кредитном блоке есть ключевые контролы калькулятора и формы', async ({ carPage }) => {
    let credit;

    await test.step('Открыть кредитный блок и дождаться расчета платежа', async () => {
      credit = await carPage.openCreditWidget();
      await credit.waitForPaymentComputed();
    });

    await test.step('Проверить элементы калькулятора', async () => {
      await expect(credit.initialPaymentInput).toBeVisible();
      await expect(credit.loanTermInput).toBeVisible();
      await expect(credit.monthlyPaymentLabel).toBeVisible();
      await expect(credit.rateLabel).toBeVisible();
    });

    await test.step('Проверить поля заявки на кредит', async () => {
      await expect(credit.nameInput).toBeVisible();
      await expect(credit.phoneInput).toBeVisible();
      await expect(credit.consentText).toBeVisible();

      await carPage.dismissCallbackPopup();
      await credit.submitButton.scrollIntoViewIfNeeded();
      await expect(credit.submitButton).toBeVisible();
    });
  });

  test('Стартовые значения калькулятора: взнос 30% и срок 84 месяца', async ({ carPage }) => {
    let credit;

    await test.step('Открыть кредитный блок', async () => {
      credit = await carPage.openCreditWidget();
    });

    await test.step('Проверить стартовые значения', async () => {
      await expect(credit.initialPercentInput).toHaveValue('30');
      await expect(credit.loanTermInput).toHaveValue('84');
    });
  });

  test('Маска телефона отбрасывает буквы и форматирует номер', async ({ carPage }) => {
    let credit;
    let value;

    await test.step('Открыть кредитную форму', async () => {
      credit = await carPage.openCreditWidget();
    });

    await test.step('Ввести строку с цифрами и буквами в телефон', async () => {
      await credit.fillPhone(testUser.phoneRaw);
      value = await credit.phoneValue();
    });

    await test.step('Проверить формат телефона', async () => {
      expect(value, `Телефон должен быть замаскирован, получено: "${value}"`).toMatch(
        PHONE_MASK_RE,
      );
      expect(value, 'В телефоне не должно остаться букв').not.toMatch(/[a-zA-Zа-яА-Я]/);
    });
  });

  test('Без согласия на обработку ПДн форма остается невалидной', async ({ carPage }) => {
    let credit;

    await test.step('Открыть кредитную форму', async () => {
      credit = await carPage.openCreditWidget();
    });

    await test.step('Заполнить контакты без согласия', async () => {
      await credit.nameInput.fill(testUser.name);
      await credit.fillPhone(testUser.phoneDigits);
      await expect(credit.consentCheckbox).not.toBeChecked();
    });

    await test.step('Проверить, что форма не готова к отправке', async () => {
      await credit.checkRequiredValidation();
    });
  });

  test('Ежемесячный платеж пересчитывается при изменении срока кредита', async ({ carPage }) => {
    let credit;
    let before;

    await test.step('Открыть кредитный блок и дождаться первого расчета', async () => {
      credit = await carPage.openCreditWidget();
      await credit.waitForPaymentComputed();
      before = await credit.monthlyPaymentAmount();
      expect(before, 'Не удалось прочитать стартовый платеж').toBeGreaterThan(0);
    });

    await test.step('Изменить срок кредита через слайдер', async () => {
      await credit.nudgeTerm(-1);
    });

    await test.step('Проверить, что платеж изменился', async () => {
      await expect
        .poll(async () => credit.monthlyPaymentAmount(), {
          message: 'Платеж должен пересчитаться после изменения срока',
          timeout: 20_000,
        })
        .not.toBe(before);
    });
  });
});
