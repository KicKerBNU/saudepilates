/**
 * Sets users/{uid}.superAdmin = true for an email already in Firebase Auth + Firestore.
 * Usage: node scripts/bootstrap-super-admin.mjs [email]
 * Default email: evertonbuzzi@gmail.com
 *
 * Requires Firebase CLI login (`firebase login`) with access to the project.
 */
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const email = (process.argv[2] || 'evertonbuzzi@gmail.com').trim().toLowerCase();
const project = 'saudepilates-170df';

function loadCliAccessToken() {
  const cfgPath = join(homedir(), '.config/configstore/firebase-tools.json');
  if (!existsSync(cfgPath)) {
    throw new Error('Firebase CLI not logged in. Run: firebase login');
  }
  const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
  const token = cfg?.tokens?.access_token;
  if (!token) throw new Error('No Firebase CLI access token. Run: firebase login');
  return token;
}

function findUid(emailAddress) {
  const dir = mkdtempSync(join(tmpdir(), 'sp-auth-'));
  const file = join(dir, 'users.json');
  try {
    execFileSync(
      'firebase',
      ['auth:export', file, '--format=json', `--project=${project}`],
      { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    const users = JSON.parse(readFileSync(file, 'utf8')).users || [];
    const match = users.find((u) => String(u.email || '').toLowerCase() === emailAddress);
    if (!match?.localId) {
      throw new Error(`Auth user not found for ${emailAddress}`);
    }
    return match.localId;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function patchSuperAdmin(uid, accessToken) {
  const url =
    `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/users/${uid}` +
    '?updateMask.fieldPaths=superAdmin&updateMask.fieldPaths=updatedAt';
  const body = {
    fields: {
      superAdmin: { booleanValue: true },
      updatedAt: { stringValue: new Date().toISOString() }
    }
  };
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    throw new Error(`Firestore patch failed (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

async function main() {
  const accessToken = loadCliAccessToken();
  const uid = findUid(email);
  console.log(`Found ${email} → uid ${uid}`);
  const updated = await patchSuperAdmin(uid, accessToken);
  console.log('superAdmin set:', updated?.fields?.superAdmin?.booleanValue === true);
  console.log('Done. Log in on the web app to open /super-admin.');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
