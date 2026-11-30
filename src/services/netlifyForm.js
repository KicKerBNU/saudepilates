/**
 * Submit a form to Netlify Forms (SPA pattern).
 * Requires matching hidden forms in index.html and form notifications in the Netlify UI.
 *
 * @param {string} formName - Netlify form name (e.g. "contact", "lead")
 * @param {Record<string, string | undefined | null>} fields
 */
export async function submitNetlifyForm(formName, fields) {
  const params = new URLSearchParams({ 'form-name': formName });
  for (const [key, value] of Object.entries(fields)) {
    if (value != null && value !== '') {
      params.append(key, String(value));
    }
  }

  const response = await fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new Error(`Form submit failed (${response.status})`);
  }
}