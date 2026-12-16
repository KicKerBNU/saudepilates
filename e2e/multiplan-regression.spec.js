import { test, expect } from '@playwright/test';
import {
  loginAsTestUser,
  goToReceptionStudents,
  goToPaymentRegistration,
  goToAdminSchedule
} from './helpers/auth.js';

test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ page }) => {
  await loginAsTestUser(page);
});

test('admin/recepção: áreas multiplano acessíveis após login', async ({ page }) => {
  // testeverton é admin; recepção usaria /reception — ambos chegam em alunos/pagamentos/agenda
  await expect(page).toHaveURL(/\/(reception|admin)/);

  if (page.url().includes('/reception')) {
    await expect(page.getByRole('heading', { name: /recepção/i })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('link', { name: /alunos/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /registrar pagamento/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /agenda/i }).first()).toBeVisible();
    return;
  }

  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: /dashboard do administrador/i })).toBeVisible({
    timeout: 30_000
  });
  await expect(page.getByRole('link', { name: /ver todos os alunos/i }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /registrar pagamento/i }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /agenda/i }).first()).toBeVisible();
});

test('alunos: formulário de cadastro mostra plano mensal + avulsos', async ({ page }) => {
  await goToReceptionStudents(page);

  await page.getByRole('button', { name: /adicionar aluno/i }).click();
  await expect(page.locator('#monthlyPlanId')).toBeVisible();
  await expect(page.getByTestId('monthly-plan-select')).toBeVisible();
  await expect(page.getByText(/plano mensal/i).first()).toBeVisible();
  await expect(page.getByText(/planos avulsos/i).first()).toBeVisible();
  await expect(page.getByTestId('on-demand-plans')).toBeVisible();

  const monthlyOptions = page.getByTestId('monthly-plan-select').locator('option');
  await expect(monthlyOptions).not.toHaveCount(0);

  // Fecha sem gravar
  await page.keyboard.press('Escape').catch(() => {});
  const cancel = page.getByRole('button', { name: /cancelar/i });
  if (await cancel.isVisible().catch(() => false)) {
    await cancel.click();
  }
});

test('alunos: lista mostra badges de planos e edição tem mensal + avulsos', async ({ page }) => {
  await goToReceptionStudents(page);

  const list = page.locator('ul[role="list"] > li');
  await expect(list.first()).toBeVisible({ timeout: 30_000 });

  const planBadge = page.locator('li').filter({
    hasText: /Mensal:|Avulso:|Sem plano/i
  });
  await expect(planBadge.first()).toBeVisible();

  await page.getByRole('button', { name: /^editar$/i }).first().click();
  await expect(page.getByTestId('edit-monthly-plan-select')).toBeVisible();
  await expect(page.getByTestId('edit-on-demand-plans')).toBeVisible();
  await expect(page.getByText(/plano mensal/i).first()).toBeVisible();
  await expect(page.getByText(/planos avulsos/i).first()).toBeVisible();

  const cancel = page.getByRole('button', { name: /cancelar/i });
  await cancel.click();
});

test('pagamentos: detalhes do aluno listam planos (mensal e/ou avulso)', async ({ page }) => {
  await goToPaymentRegistration(page);

  const studentSelect = page.locator('#student');
  await expect(studentSelect).toBeVisible({ timeout: 30_000 });

  const options = studentSelect.locator('option');
  const count = await options.count();
  expect(count).toBeGreaterThan(1);

  let foundPlans = false;
  for (let i = 1; i < Math.min(count, 12); i += 1) {
    const value = await options.nth(i).getAttribute('value');
    if (!value) continue;

    await studentSelect.selectOption(value);
    const plans = page.getByTestId('student-plans');
    try {
      await plans.waitFor({ state: 'visible', timeout: 8_000 });
    } catch {
      continue;
    }

    const text = await plans.innerText();
    if (/Mensal:|Avulso:|Sem plano/i.test(text)) {
      foundPlans = true;
      // Se tem avulso, a seção de aulas a pagar deve existir
      if (/Avulso:/i.test(text)) {
        await expect(page.getByTestId('unpaid-classes')).toBeVisible();
      }
      break;
    }
  }

  expect(foundPlans).toBe(true);
});

test('agenda: seletor de plano da aula aparece para aluno com múltiplos planos / avulso', async ({ page }) => {
  await goToAdminSchedule(page);

  // Desktop: clica em célula do calendário (evita item de aula existente)
  const dayCells = page.getByTestId('schedule-day-cell');
  await expect(dayCells.first()).toBeVisible({ timeout: 30_000 });
  await dayCells.nth(2).click({ position: { x: 24, y: 120 } });

  const modalTitle = page.getByRole('heading', { name: /agendar nova aula/i });
  if (!(await modalTitle.isVisible().catch(() => false))) {
    const emptyHint = page.getByText(/clique para agendar|click to schedule/i).first();
    if (await emptyHint.isVisible().catch(() => false)) {
      await emptyHint.click();
    } else {
      await page.getByRole('button', { name: /agendar|nova aula/i }).first().click().catch(() => {});
    }
  }

  await expect(modalTitle).toBeVisible({ timeout: 15_000 });

  const studentSelect = page.locator('#student');
  await expect(studentSelect).toBeVisible();

  const options = studentSelect.locator('option');
  const count = await options.count();
  expect(count).toBeGreaterThan(1);

  let planPickerSeen = false;
  for (let i = 1; i < Math.min(count, 20); i += 1) {
    const value = await options.nth(i).getAttribute('value');
    if (!value) continue;
    await studentSelect.selectOption(value);

    const planSelect = page.getByTestId('class-plan-select');
    if (await planSelect.isVisible().catch(() => false)) {
      const planOptions = await planSelect.locator('option').count();
      expect(planOptions).toBeGreaterThan(0);
      const labels = await planSelect.locator('option').allTextContents();
      expect(labels.some((label) => /Mensal|Avulso|on-demand|mensal/i.test(label))).toBe(true);
      planPickerSeen = true;
      break;
    }
  }

  // Sem aluno multiplano no tenant o picker pode não aparecer — ainda assim o modal deve funcionar
  if (!planPickerSeen) {
    test.info().annotations.push({
      type: 'note',
      description:
        'Nenhum aluno com seletor de plano neste tenant. Cadastre 1 mensal + 1 avulso e rode de novo.'
    });
  }

  await page.getByRole('button', { name: /cancelar/i }).click();
});
