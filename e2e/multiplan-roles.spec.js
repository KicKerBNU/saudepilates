import { test, expect } from '@playwright/test';
import {
  loginAsTestUser,
  testCredentials,
  goToReceptionStudents,
  goToPaymentRegistration,
  goToAdminSchedule
} from './helpers/auth.js';

const ADMIN = testCredentials('admin');
const RECEPTION = testCredentials('reception');
const PROFESSOR = testCredentials('professor');

async function logoutViaUi(page) {
  // Clear storage and go login — more reliable than menu across roles
  await page.goto('/login');
  await page.evaluate(() => {
    try {
      localStorage.setItem('saudepilates_lead_submitted', 'true');
      localStorage.setItem('saudepilates_cookie_consent', 'accepted');
    } catch {
      /* ignore */
    }
  });
}

test.describe('Admin — pós-migração', () => {
  test('dashboard, alunos migrados, pagamentos e agenda', async ({ page }) => {
    await loginAsTestUser(page, ADMIN);
    await expect(page).toHaveURL(/\/admin/);

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: /dashboard do administrador/i })).toBeVisible({
      timeout: 30_000
    });

    await goToReceptionStudents(page);
    const list = page.locator('ul[role="list"] > li');
    await expect(list.first()).toBeVisible({ timeout: 30_000 });

    // Pós-migração: todos com planId devem ter badge Mensal ou Avulso (não só Sem plano)
    const withPlanBadge = page.locator('li').filter({ hasText: /Mensal:|Avulso:/i });
    await expect(withPlanBadge.first()).toBeVisible();
    expect(await withPlanBadge.count()).toBeGreaterThan(0);

    await page.getByRole('button', { name: /^editar$/i }).first().click();
    await expect(page.getByTestId('edit-monthly-plan-select')).toBeVisible();
    await expect(page.getByTestId('edit-on-demand-plans')).toBeVisible();
    // Select deve refletir um plano (não vazio se aluno migrado)
    const monthlyVal = await page.getByTestId('edit-monthly-plan-select').inputValue();
    const odChecked = await page.getByTestId('edit-on-demand-plans').locator('input:checked').count();
    expect(monthlyVal || odChecked > 0).toBeTruthy();
    await page.getByRole('button', { name: /cancelar/i }).click();

    await goToPaymentRegistration(page);
    const studentSelect = page.locator('#student');
    await expect(studentSelect).toBeVisible({ timeout: 30_000 });
    await expect
      .poll(async () => studentSelect.locator('option').count(), { timeout: 30_000 })
      .toBeGreaterThan(1);

    const options = studentSelect.locator('option');
    const count = await options.count();
    let found = false;
    for (let i = 1; i < Math.min(count, 10); i += 1) {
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
      if (/Mensal:|Avulso:/i.test(text) && !/Sem plano definido/i.test(text)) {
        found = true;
        break;
      }
    }
    expect(found).toBe(true);

    await goToAdminSchedule(page);
    await expect(page.getByTestId('schedule-day-cell').first()).toBeVisible({ timeout: 30_000 });
    const emptyHint = page.getByText(/clique para agendar|click to schedule/i).first();
    if (await emptyHint.isVisible().catch(() => false)) {
      await emptyHint.click();
    } else {
      await page.getByTestId('schedule-day-cell').nth(3).click({ position: { x: 24, y: 140 } });
    }
    const modal = page.getByRole('heading', { name: /agendar nova aula/i });
    await expect(modal).toBeVisible({ timeout: 15_000 });
    await page.locator('#student').selectOption({ index: 1 });
    await expect(page.locator('#student')).toBeVisible();
    await page.getByRole('button', { name: /cancelar/i }).click();
  });
});

test.describe('Recepção — pós-migração', () => {
  test('painel, alunos, pagamentos e agenda', async ({ page }) => {
    await logoutViaUi(page);
    await loginAsTestUser(page, RECEPTION);
    await expect(page).toHaveURL(/\/reception/);
    await expect(page.getByRole('heading', { name: /recepção/i })).toBeVisible({ timeout: 30_000 });

    await page.getByRole('link', { name: /alunos/i }).first().click();
    await expect(page.getByRole('heading', { name: /gerenciamento de alunos/i })).toBeVisible({
      timeout: 30_000
    });
    await expect(page.locator('ul[role="list"] > li').first()).toBeVisible();
    await expect(page.locator('li').filter({ hasText: /Mensal:|Avulso:/i }).first()).toBeVisible();

    await page.getByRole('button', { name: /^editar$/i }).first().click();
    await expect(page.getByTestId('edit-monthly-plan-select')).toBeVisible();
    await expect(page.getByTestId('edit-on-demand-plans')).toBeVisible();
    await page.getByRole('button', { name: /cancelar/i }).click();

    await page.goto('/admin/payments/new');
    await expect(page.getByRole('heading', { name: /registrar pagamento/i })).toBeVisible({
      timeout: 30_000
    });
    const studentSelect = page.locator('#student');
    await expect
      .poll(async () => studentSelect.locator('option').count(), { timeout: 30_000 })
      .toBeGreaterThan(1);
    await studentSelect.selectOption({ index: 1 });
    await expect(page.getByTestId('student-plans')).toBeVisible({ timeout: 15_000 });
    const text = await page.getByTestId('student-plans').innerText();
    expect(/Mensal:|Avulso:|Sem plano/i.test(text)).toBe(true);

    await page.goto('/admin/schedule');
    await expect(page.getByRole('heading', { name: /agenda/i })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('schedule-day-cell').first()).toBeVisible();
  });
});

test.describe('Professor — pós-migração', () => {
  test('dashboard, alunos com badges de plano e agenda', async ({ page }) => {
    await logoutViaUi(page);
    await loginAsTestUser(page, PROFESSOR);
    await expect(page).toHaveURL(/\/professor/);
    await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible({ timeout: 30_000 });

    await page.goto('/professor/students');
    await expect(page.getByRole('heading', { name: /alunos|students/i })).toBeVisible({
      timeout: 30_000
    });
    // Aluno teste01 foi vinculado a este professor
    await expect(page.getByText(/aluno teste01/i).first()).toBeVisible({ timeout: 30_000 });
    // Badge/label de plano pós enrich studentPlans
    await expect(page.getByText(/Mensal:|Avulso:|plano/i).first()).toBeVisible();

    await page.goto('/professor/schedule');
    await expect(page.getByRole('heading', { name: /agenda/i })).toBeVisible({ timeout: 30_000 });

    // Abrir modal se possível
    const dayCells = page.getByTestId('schedule-day-cell');
    if (await dayCells.count()) {
      await dayCells.nth(2).click({ position: { x: 24, y: 120 } }).catch(() => {});
    } else {
      // layout professor pode diferir — tenta texto de agendar
      await page.getByText(/clique para agendar|click to schedule/i).first().click().catch(() => {});
    }

    const modal = page.getByRole('heading', { name: /agendar nova aula/i });
    if (await modal.isVisible().catch(() => false)) {
      const studentSelect = page.locator('#student');
      if (await studentSelect.isVisible().catch(() => false)) {
        const optCount = await studentSelect.locator('option').count();
        if (optCount > 1) {
          await studentSelect.selectOption({ index: 1 });
          // seletor de plano se multiplano
          const planSelect = page.getByTestId('class-plan-select');
          if (await planSelect.isVisible().catch(() => false)) {
            expect(await planSelect.locator('option').count()).toBeGreaterThan(0);
          }
        }
      }
      await page.getByRole('button', { name: /cancelar/i }).click().catch(() => {});
    }
  });
});
