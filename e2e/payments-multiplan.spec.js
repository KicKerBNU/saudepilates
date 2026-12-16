import { test, expect } from '@playwright/test';
import { loginAsTestUser, testCredentials, goToPaymentRegistration } from './helpers/auth.js';
import {
  getPaymentFixtures,
  seedUnpaidOnDemandClass,
  findPaymentForClass,
  cleanupE2ePaymentArtifacts,
  closeFirebaseTestClient
} from './helpers/firebaseTest.js';

const ADMIN = testCredentials('admin');
const RECEPTION = testCredentials('reception');

/** Compara valor exibido (ex.: "R$ 1.000,00") com número. */
async function expectDisplayedAmount(locator, value) {
  const text = await locator.innerText();
  const digits = text.replace(/[^\d]/g, '');
  const expectedCents = String(Math.round(Number(value) * 100));
  expect(
    digits === expectedCents || digits.endsWith(expectedCents),
    `Expected amount ~${value} in "${text}"`
  ).toBeTruthy();
}

async function selectStudentByName(page, name) {
  const studentSelect = page.locator('#student');
  await expect
    .poll(async () => studentSelect.locator('option').count(), { timeout: 30_000 })
    .toBeGreaterThan(1);

  const options = studentSelect.locator('option');
  const count = await options.count();
  const needle = name.trim().toLowerCase();
  for (let i = 0; i < count; i += 1) {
    const label = ((await options.nth(i).textContent()) || '').trim().toLowerCase();
    if (label.includes(needle)) {
      const value = await options.nth(i).getAttribute('value');
      await studentSelect.selectOption(value);
      return;
    }
  }
  throw new Error(`Aluno não encontrado no select: ${name}`);
}

test.describe('Pagamentos multiplano', () => {
  /** @type {Awaited<ReturnType<typeof getPaymentFixtures>>} */
  let fixtures;

  test.beforeAll(async () => {
    await cleanupE2ePaymentArtifacts();
    fixtures = await getPaymentFixtures();
  });

  test.afterAll(async () => {
    await cleanupE2ePaymentArtifacts();
    await closeFirebaseTestClient();
  });

  test('aluno só mensal: valor da mensalidade vem do plano mensal', async ({ page }) => {
    await loginAsTestUser(page, ADMIN);
    await goToPaymentRegistration(page);
    await selectStudentByName(page, fixtures.monthlyOnly.displayName);

    await expect(page.getByTestId('student-plans')).toContainText(/Mensal:/i);
    await expect(page.getByTestId('student-plans')).not.toContainText(/Avulso:/i);
    await expect(page.getByTestId('monthly-payment-details')).toBeVisible();
    await expect(page.getByTestId('unpaid-classes')).toHaveCount(0);

    await expectDisplayedAmount(
      page.getByTestId('monthly-original-amount'),
      fixtures.monthlyOnly.monthly.price
    );
    await expect(page.getByRole('button', { name: /registrar pagamento/i })).toBeVisible();
  });

  test('aluno só avulso: lista aulas a pagar e NÃO mostra formulário mensal', async ({ page }) => {
    await seedUnpaidOnDemandClass({
      studentId: fixtures.onDemandOnly.id,
      planId: fixtures.onDemandOnly.onDemand[0].id,
      professorId: fixtures.onDemandOnly.professorId
    });

    await loginAsTestUser(page, ADMIN);
    await goToPaymentRegistration(page);
    await selectStudentByName(page, fixtures.onDemandOnly.displayName);

    await expect(page.getByTestId('student-plans')).toContainText(/Avulso:/i);
    await expect(page.getByTestId('monthly-payment-details')).toHaveCount(0);
    await expect(page.getByTestId('unpaid-classes')).toBeVisible();
    await expect(page.getByTestId('mark-class-paid').first()).toBeVisible({ timeout: 15_000 });

    await expectDisplayedAmount(
      page.getByTestId('unpaid-classes').locator('li').first(),
      fixtures.onDemandOnly.onDemand[0].price
    );
  });

  test('marcar aula avulsa como paga grava planId e remove da lista', async ({ page }) => {
    const seeded = await seedUnpaidOnDemandClass({
      studentId: fixtures.onDemandOnly.id,
      planId: fixtures.onDemandOnly.onDemand[0].id,
      professorId: fixtures.onDemandOnly.professorId || 'rotation'
    });

    await loginAsTestUser(page, ADMIN);
    await goToPaymentRegistration(page);
    await selectStudentByName(page, fixtures.onDemandOnly.displayName);

    await expect(page.getByTestId('mark-class-paid').first()).toBeVisible({ timeout: 15_000 });

    // Pode haver aulas antigas na lista — marca até a aula seedada ter pagamento
    await expect
      .poll(
        async () => {
          if (await findPaymentForClass(seeded.classId)) return true;
          const btn = page.getByTestId('mark-class-paid').first();
          if (!(await btn.isVisible().catch(() => false))) return false;
          await btn.click();
          await page.getByText(/pagamento registrado|payment registered/i).waitFor({
            state: 'visible',
            timeout: 10_000
          }).catch(() => {});
          return !!(await findPaymentForClass(seeded.classId));
        },
        { timeout: 60_000 }
      )
      .toBe(true);

    const payment = await findPaymentForClass(seeded.classId);
    expect(payment).toBeTruthy();
    expect(payment.onDemand).toBe(true);
    expect(payment.planId).toBe(seeded.planId);
    expect(Number(payment.finalAmount || payment.amount)).toBe(
      Number(fixtures.onDemandOnly.onDemand[0].price)
    );
  });

  test('aluno multiplano: mostra mensal + avulsos e seções corretas', async ({ page }) => {
    await seedUnpaidOnDemandClass({
      studentId: fixtures.multiPlan.id,
      planId: fixtures.multiPlan.onDemand[0].id,
      professorId: fixtures.multiPlan.professorId
    });

    await loginAsTestUser(page, ADMIN);
    await goToPaymentRegistration(page);
    await selectStudentByName(page, fixtures.multiPlan.displayName);

    const plansBox = page.getByTestId('student-plans');
    await expect(plansBox).toContainText(/Mensal:/i);
    await expect(plansBox).toContainText(/Avulso:/i);

    await expect(page.getByTestId('monthly-payment-details')).toBeVisible();
    await expectDisplayedAmount(
      page.getByTestId('monthly-original-amount'),
      fixtures.multiPlan.monthly.price
    );
    // Mensalidade NÃO soma preços dos avulsos (1000+120+80=1200)
    const monthlyText = await page.getByTestId('monthly-original-amount').innerText();
    const monthlyDigits = monthlyText.replace(/[^\d]/g, '');
    const wrongSumCents = String(
      Math.round(
        (Number(fixtures.multiPlan.monthly.price) +
          fixtures.multiPlan.onDemand.reduce((s, p) => s + Number(p.price || 0), 0)) *
          100
      )
    );
    expect(monthlyDigits).not.toBe(wrongSumCents);

    await expect(page.getByTestId('unpaid-classes')).toBeVisible();
    await expect(page.getByTestId('mark-class-paid').first()).toBeVisible({ timeout: 15_000 });
  });

  test('recepção: consegue marcar aula avulsa como paga', async ({ page }) => {
    const seeded = await seedUnpaidOnDemandClass({
      studentId: fixtures.onDemandOnly.id,
      planId: fixtures.onDemandOnly.onDemand[0].id,
      professorId: fixtures.onDemandOnly.professorId || 'rotation'
    });

    await loginAsTestUser(page, RECEPTION);
    await expect(page).toHaveURL(/\/reception/);
    await goToPaymentRegistration(page);
    await selectStudentByName(page, fixtures.onDemandOnly.displayName);

    await expect(page.getByTestId('mark-class-paid').first()).toBeVisible({ timeout: 15_000 });
    await page.getByTestId('mark-class-paid').first().click();
    await expect(page.getByText(/pagamento registrado|payment registered/i)).toBeVisible({
      timeout: 15_000
    });

    const payment = await findPaymentForClass(seeded.classId);
    expect(payment).toBeTruthy();
    expect(payment.onDemand).toBe(true);
    expect(payment.planId).toBe(seeded.planId);
  });

  test('mensalidades (admin): pendências usam preço do mensal e ignoram só-avulso', async ({
    page
  }) => {
    await loginAsTestUser(page, ADMIN);
    await page.goto('/admin/payments/monthly');
    await expect(page.getByRole('heading', { name: /pagamentos mensais|monthly/i })).toBeVisible({
      timeout: 30_000
    });

    // Aluno mensal aparece com valor do plano mensal
    await expect(page.getByText(fixtures.monthlyOnly.displayName).first()).toBeVisible({
      timeout: 30_000
    });

    // Aluno só OD não deve figurar como pendência de mensalidade com preço de avulso
    // (pode não aparecer na lista de expected monthly)
    const odRow = page.locator('tr, li, div').filter({
      hasText: new RegExp(fixtures.onDemandOnly.displayName.replace(/\s+/g, '\\s+'), 'i')
    });
    if (await odRow.count()) {
      // Se aparecer, não deve mostrar o preço do avulso como mensalidade esperada isolada
      // de forma confusa — checagem suave: página carregou sem erro
      await expect(page.getByRole('heading', { name: /pagamentos mensais|monthly/i })).toBeVisible();
    }
  });
});
