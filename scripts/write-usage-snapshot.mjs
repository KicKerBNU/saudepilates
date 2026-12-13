/**
 * Writes (or merges) a daily Spark usage snapshot into Firestore.
 *
 * Usage:
 *   node scripts/write-usage-snapshot.mjs '{"firestoreReads":36602,"firestoreWrites":44,...}'
 *   echo '{...}' | node scripts/write-usage-snapshot.mjs
 *
 * Optional fields:
 *   date                 — YYYY-MM-DD in America/Los_Angeles (default: today Pacific)
 *   firestoreReads       — number
 *   firestoreWrites      — number
 *   firestoreDeletes     — number
 *   firestoreStorageBytes | firestoreStorage — number or "5.0 MiB"
 *   authAccounts         — number
 *   hostingStorageBytes | hostingStorage   — number or "0.4 MB"
 *   hostingTransferBytes | hostingTransfer — number or "0.2 MB"
 *   notes                — string
 *
 * Requires Firebase CLI login (`firebase login`).
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { execFileSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const PROJECT_ID = 'saudepilates-170df';
const COLLECTION = 'firebaseUsageDaily';

function pacificDateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

function parseSizeToBytes(input) {
  if (input == null || input === '') return null;
  if (typeof input === 'number' && Number.isFinite(input)) return Math.round(input);
  const raw = String(input).trim().replace(',', '.');
  const match = raw.match(/^([\d.]+)\s*(B|KiB|KB|MiB|MB|GiB|GB)?$/i);
  if (!match) {
    const asNum = Number(raw);
    return Number.isFinite(asNum) ? Math.round(asNum) : null;
  }
  const n = Number(match[1]);
  const unit = (match[2] || 'B').toUpperCase();
  const mult =
    unit === 'GIB' || unit === 'GB' ? 1024 ** 3
      : unit === 'MIB' || unit === 'MB' ? 1024 ** 2
        : unit === 'KIB' || unit === 'KB' ? 1024
          : 1;
  return Math.round(n * mult);
}

function asInt(value) {
  if (value == null || value === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).replace(/\./g, '').replace(',', '.'));
  // Prefer plain Number for "36602"; Brazilian thousand dots already stripped above is fragile.
  const direct = Number(String(value).replace(/[^\d.-]/g, ''));
  if (!Number.isFinite(direct)) return null;
  return Math.round(direct);
}

function loadCliAccessToken() {
  // Refresh CLI token by touching a cheap Firebase command when possible
  try {
    execFileSync('firebase', ['projects:list', `--project=${PROJECT_ID}`], {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe']
    });
  } catch {
    /* continue with stored token */
  }
  const cfgPath = join(homedir(), '.config/configstore/firebase-tools.json');
  if (!existsSync(cfgPath)) {
    throw new Error('Firebase CLI not logged in. Run: firebase login');
  }
  const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
  const token = cfg?.tokens?.access_token;
  if (!token) throw new Error('No Firebase CLI access token. Run: firebase login');
  return token;
}

function toFirestoreFields(doc) {
  const fields = {};
  for (const [key, value] of Object.entries(doc)) {
    if (value == null) continue;
    if (typeof value === 'number') {
      fields[key] = Number.isInteger(value)
        ? { integerValue: String(value) }
        : { doubleValue: value };
    } else if (typeof value === 'boolean') {
      fields[key] = { booleanValue: value };
    } else {
      fields[key] = { stringValue: String(value) };
    }
  }
  return fields;
}

async function readStdin() {
  if (process.stdin.isTTY) return '';
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8').trim();
}

async function main() {
  const argJson = process.argv[2];
  const stdinJson = await readStdin();
  const raw = argJson || stdinJson;
  if (!raw) {
    throw new Error('Pass a JSON object as argv or stdin');
  }
  const input = JSON.parse(raw);
  const date = String(input.date || pacificDateKey()).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`Invalid date "${date}" — use YYYY-MM-DD (Pacific)`);
  }

  const doc = {
    date,
    capturedAt: new Date().toISOString(),
    source: 'console',
    firestoreReads: asInt(input.firestoreReads),
    firestoreWrites: asInt(input.firestoreWrites),
    firestoreDeletes: asInt(input.firestoreDeletes),
    firestoreStorageBytes: parseSizeToBytes(
      input.firestoreStorageBytes ?? input.firestoreStorage
    ),
    authAccounts: asInt(input.authAccounts),
    hostingStorageBytes: parseSizeToBytes(
      input.hostingStorageBytes ?? input.hostingStorage
    ),
    hostingTransferBytes: parseSizeToBytes(
      input.hostingTransferBytes ?? input.hostingTransfer
    ),
    notes: input.notes != null ? String(input.notes) : null
  };

  const accessToken = loadCliAccessToken();
  const mask = Object.keys(doc)
    .filter((k) => doc[k] != null)
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join('&');
  const url =
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/` +
    `${COLLECTION}/${date}?${mask}`;

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ fields: toFirestoreFields(doc) })
  });
  if (!res.ok) {
    throw new Error(`Firestore write failed (${res.status}): ${await res.text()}`);
  }

  const reads = doc.firestoreReads;
  const pct = reads != null ? Math.round((reads / 50000) * 100) : null;
  console.log(JSON.stringify({
    ok: true,
    id: date,
    firestoreReads: reads,
    readsPctOfSpark: pct,
    capturedAt: doc.capturedAt
  }, null, 2));
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
