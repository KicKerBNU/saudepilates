/**
 * Evita o LeadModal cobrindo o login (localStorage limpo a cada contexto Playwright).
 * @param {import('@playwright/test').Page} page
 */
export async function suppressPublicModals(page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('saudepilates_lead_submitted', 'true');
      localStorage.setItem('saudepilates_lead_visit_count', '99');
      localStorage.setItem('saudepilates_cookie_consent', 'accepted');
    } catch {
      /* ignore */
    }
  });
}

/**
 * @param {import('@playwright/test').Page} page
 */
export async function dismissLeadModalIfOpen(page) {
  const dialog = page.getByRole('dialog', { name: /seja bem-vindo/i });
  if (await dialog.isVisible().catch(() => false)) {
    await dialog.getByRole('button', { name: /fechar|close/i }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => {});
  }
}

/** Credenciais por role a partir do .env (carregado no playwright.config). */
export function testCredentials(role = 'admin') {
  if (role === 'reception') {
    return {
      email: process.env.VITE_TEST_RECEPTION_EMAIL || process.env.E2E_RECEPTION_EMAIL,
      password: process.env.VITE_TEST_RECEPTION_PASSWORD || process.env.E2E_RECEPTION_PASSWORD
    };
  }
  if (role === 'professor') {
    return {
      email: process.env.VITE_TEST_PROFESSOR_EMAIL || process.env.E2E_PROFESSOR_EMAIL,
      password: process.env.VITE_TEST_PROFESSOR_PASSWORD || process.env.E2E_PROFESSOR_PASSWORD
    };
  }
  return {
    email: process.env.VITE_TEST_USER_EMAIL || process.env.E2E_EMAIL,
    password: process.env.VITE_TEST_USER_PASSWORD || process.env.E2E_PASSWORD
  };
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ email?: string, password?: string, role?: 'admin'|'reception'|'professor' }} [creds]
 */
export async function loginAsTestUser(page, creds = {}) {
  const fromRole = creds.role ? testCredentials(creds.role) : {};
  const email = creds.email || fromRole.email || process.env.VITE_TEST_USER_EMAIL || process.env.E2E_EMAIL;
  const password =
    creds.password || fromRole.password || process.env.VITE_TEST_USER_PASSWORD || process.env.E2E_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'Credenciais E2E ausentes. Defina VITE_TEST_USER_EMAIL e VITE_TEST_USER_PASSWORD no .env'
    );
  }

  await suppressPublicModals(page);
  await page.goto('/login');
  await dismissLeadModalIfOpen(page);

  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.locator('form').getByRole('button', { name: /entrar|login/i }).click();

  await page.waitForURL(
    (url) => !url.pathname.includes('/login'),
    { timeout: 45_000 }
  );
}

/**
 * @param {import('@playwright/test').Page} page
 */
export async function goToReceptionStudents(page) {
  await page.goto('/admin/students');
  await page.getByRole('heading', { name: /gerenciamento de alunos/i }).waitFor({
    state: 'visible',
    timeout: 30_000
  });
}

/**
 * @param {import('@playwright/test').Page} page
 */
export async function goToPaymentRegistration(page) {
  await page.goto('/admin/payments/new');
  await page.getByRole('heading', { name: /registrar pagamento/i }).waitFor({
    state: 'visible',
    timeout: 30_000
  });
}

/**
 * @param {import('@playwright/test').Page} page
 */
export async function goToAdminSchedule(page) {
  await page.goto('/admin/schedule');
  await page.getByRole('heading', { name: /agenda/i }).waitFor({
    state: 'visible',
    timeout: 30_000
  });
}
