/**
 * Creates (or updates) the Apple App Review demo admin account + sample data.
 * Usage: node scripts/create-apple-review-account.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  addDoc,
  collection,
  getDoc
} from 'firebase/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const REVIEW_EMAIL = 'apple-review@saudepilates.com.br';
const REVIEW_PASSWORD = 'AppleReview_SaudePilates2026!';
const COMPANY_NAME = 'Academia Demo Apple';
const ADMIN_NAME = 'Apple Review';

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
    env[trimmed.slice(0, idx)] = trimmed.slice(idx + 1);
  }
  return env;
}

async function main() {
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

  let user;
  try {
    const cred = await createUserWithEmailAndPassword(auth, REVIEW_EMAIL, REVIEW_PASSWORD);
    user = cred.user;
    console.log('Created Firebase Auth user:', REVIEW_EMAIL);
  } catch (error) {
    if (error.code === 'auth/email-already-in-use') {
      const cred = await signInWithEmailAndPassword(auth, REVIEW_EMAIL, REVIEW_PASSWORD);
      user = cred.user;
      console.log('Account already exists — signed in:', REVIEW_EMAIL);
    } else {
      throw error;
    }
  }

  const userRef = doc(db, 'users', user.uid);
  const existingUser = await getDoc(userRef);
  let companyId;

  if (existingUser.exists() && existingUser.data().companyId) {
    companyId = existingUser.data().companyId;
    console.log('Using existing company:', companyId);
  } else {
    const companyRef = await addDoc(collection(db, 'companies'), {
      name: COMPANY_NAME,
      language: 'pt',
      createdAt: new Date().toISOString(),
      ownerId: user.uid
    });
    companyId = companyRef.id;
    await setDoc(userRef, {
      email: REVIEW_EMAIL,
      role: 'admin',
      companyId,
      name: ADMIN_NAME,
      isActive: true,
      createdAt: new Date().toISOString()
    });
    console.log('Created company and admin profile');
  }

  const trialExpiration = new Date();
  trialExpiration.setFullYear(trialExpiration.getFullYear() + 1);

  await setDoc(doc(db, 'subscriptions', companyId), {
    isSubscribed: true,
    expirationDate: trialExpiration.toISOString(),
    plan: 'trial',
    createdAt: new Date().toISOString(),
    companyId
  }, { merge: true });
  console.log('Subscription active until:', trialExpiration.toISOString().slice(0, 10));

  const planRef = await addDoc(collection(db, 'plans'), {
    title: 'Mensal',
    price: 280,
    sessionsPerWeek: 2,
    description: 'Plano demonstração para revisão Apple',
    companyId,
    createdAt: new Date().toISOString()
  });

  const professorId = `demo-professor-${companyId.slice(0, 6)}`;
  await setDoc(doc(db, 'users', professorId), {
    email: 'professor.demo@academia.com',
    role: 'professor',
    companyId,
    name: 'Dani Silva',
    isActive: true,
    createdAt: new Date().toISOString()
  }, { merge: true });

  const students = [
    { id: `demo-student-1-${companyId.slice(0, 6)}`, name: 'Maria Oliveira' },
    { id: `demo-student-2-${companyId.slice(0, 6)}`, name: 'João Santos' },
    { id: `demo-student-3-${companyId.slice(0, 6)}`, name: 'Ana Costa' }
  ];

  for (const student of students) {
    await setDoc(doc(db, 'users', student.id), {
      email: `${student.name.split(' ')[0].toLowerCase()}.demo@academia.com`,
      role: 'student',
      companyId,
      name: student.name,
      planId: planRef.id,
      professorId,
      isActive: true,
      createdAt: new Date().toISOString()
    }, { merge: true });
  }

  console.log('Seeded plan, 1 professor, 3 students');
  console.log('');
  console.log('=== App Store Connect — Sign-In Information ===');
  console.log('User name:', REVIEW_EMAIL);
  console.log('Password: ', REVIEW_PASSWORD);
  console.log('');
  console.log('Paste this in Notes:');
  console.log(`Conta admin de demonstração. Login: ${REVIEW_EMAIL} / ${REVIEW_PASSWORD}`);
}

main().catch((err) => {
  console.error('Failed:', err.message || err);
  process.exit(1);
});
