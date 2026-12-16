/**
 * Migrates legacy users.planId into studentPlans enrollments.
 *
 * For each active student with a planId and no active studentPlans row for that
 * plan, creates:
 *   { companyId, studentId, planId, status: 'active', isPrimary: true, startedAt }
 *
 * Usage:
 *   node scripts/migrate-student-plans.mjs <adminEmail> <password>
 *   node scripts/migrate-student-plans.mjs --dry-run <adminEmail> <password>
 *   node scripts/migrate-student-plans.mjs --company-id <id> [--dry-run] <email> <password>
 *
 * Uses the Firebase web SDK (same project as .env).
 * Without --company-id, migrates the signed-in user's company.
 * With --company-id, migrates that company (any authenticated user; current
 * Firestore rules allow it — prefer an admin of that company when possible).
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  getDoc,
  doc,
  addDoc,
  Timestamp
} from 'firebase/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

function loadEnv() {
  const envPath = resolve(root, '.env');
  if (!existsSync(envPath)) {
    throw new Error('Missing .env — add VITE_FIREBASE_* from Firebase Console');
  }
  const env = {};
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    let value = trimmed.slice(idx + 1);
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[trimmed.slice(0, idx)] = value;
  }
  return env;
}

function parseArgs(argv) {
  const dryRun = argv.includes('--dry-run');
  let companyId = process.env.VITE_MAIN_COMPANY_ID || null;
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') continue;
    if (arg === '--company-id') {
      companyId = argv[i + 1] || null;
      i += 1;
      continue;
    }
    if (arg.startsWith('--company-id=')) {
      companyId = arg.slice('--company-id='.length) || null;
      continue;
    }
    positional.push(arg);
  }
  const email = positional[0] || process.env.VITE_TEST_USER_EMAIL;
  const password = positional[1] || process.env.VITE_TEST_USER_PASSWORD;
  return { dryRun, email, password, companyIdOverride: companyId };
}

async function main() {
  const { dryRun, email, password, companyIdOverride } = parseArgs(process.argv.slice(2));
  if (!email || !password) {
    console.error(
      'Usage: node scripts/migrate-student-plans.mjs [--dry-run] [--company-id <id>] <adminEmail> <password>'
    );
    process.exit(1);
  }

  const env = loadEnv();
  const firebaseConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID
  };
  if (!firebaseConfig.apiKey) {
    throw new Error('VITE_FIREBASE_API_KEY missing in .env');
  }

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  console.log(`Signing in as ${email}...`);
  const cred = await signInWithEmailAndPassword(auth, email, password);

  const adminDoc = await getDoc(doc(db, 'users', cred.user.uid));
  if (!adminDoc.exists()) {
    throw new Error('Admin user profile not found in Firestore');
  }
  const admin = adminDoc.data();
  const companyId = companyIdOverride || admin.companyId;
  if (!companyId) {
    throw new Error('No companyId (pass --company-id or use a user with companyId)');
  }
  if (admin.role !== 'admin' && !admin.superAdmin) {
    console.warn(`Warning: role is "${admin.role}". Migration may be blocked by app rules.`);
  }

  const companySnap = await getDoc(doc(db, 'companies', companyId));
  const companyName = companySnap.exists() ? companySnap.data().name : '(unknown)';
  console.log(`Company: ${companyName} (${companyId})${dryRun ? ' (dry-run)' : ''}`);
  if (companyIdOverride && companyIdOverride !== admin.companyId) {
    console.log(`Note: signed-in user's company is ${admin.companyId}; overriding with --company-id`);
  }

  const studentsSnap = await getDocs(query(
    collection(db, 'users'),
    where('role', '==', 'student'),
    where('companyId', '==', companyId)
  ));

  const existingSnap = await getDocs(query(
    collection(db, 'studentPlans'),
    where('companyId', '==', companyId),
    where('status', '==', 'active')
  ));

  const existingKeys = new Set(
    existingSnap.docs.map((d) => {
      const data = d.data();
      return `${data.studentId}::${data.planId}`;
    })
  );

  let created = 0;
  let skipped = 0;
  let noPlan = 0;

  for (const studentDoc of studentsSnap.docs) {
    const student = studentDoc.data();
    const studentId = studentDoc.id;
    const planId = student.planId;
    if (!planId) {
      noPlan += 1;
      continue;
    }
    const key = `${studentId}::${planId}`;
    if (existingKeys.has(key)) {
      skipped += 1;
      continue;
    }

    if (dryRun) {
      console.log(`[dry-run] would create studentPlans for ${student.name || student.email} → ${planId}`);
      created += 1;
      continue;
    }

    await addDoc(collection(db, 'studentPlans'), {
      companyId,
      studentId,
      planId,
      status: 'active',
      isPrimary: true,
      startedAt: Timestamp.now(),
      createdAt: Timestamp.now(),
      createdBy: cred.user.uid,
      migratedFrom: 'users.planId'
    });
    existingKeys.add(key);
    created += 1;
    console.log(`Created enrollment for ${student.name || student.email} → ${planId}`);
  }

  console.log('---');
  console.log(`Students scanned: ${studentsSnap.size}`);
  console.log(`Created: ${created}`);
  console.log(`Skipped (already enrolled): ${skipped}`);
  console.log(`No planId: ${noPlan}`);
  if (dryRun) console.log('Dry-run only — no writes performed.');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
