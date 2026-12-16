import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { initializeApp, getApps, deleteApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  getDoc,
  doc,
  addDoc,
  deleteDoc,
  Timestamp
} from 'firebase/firestore';

const E2E_MARKER = 'e2e-payments-multiplan';

function loadEnv() {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) throw new Error('Missing .env');
  const env = { ...process.env };
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i === -1) continue;
    let v = t.slice(i + 1);
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    const k = t.slice(0, i);
    if (k === 'FIREBASE_SERVICE_ACCOUNT_JSON') continue;
    if (env[k] === undefined) env[k] = v;
  }
  return env;
}

let shared = null;

async function getClient() {
  if (shared) return shared;

  const env = loadEnv();
  const name = `e2e-payments-${Date.now()}`;
  const app = initializeApp(
    {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID
    },
    name
  );
  const auth = getAuth(app);
  const db = getFirestore(app);
  const email = env.VITE_TEST_USER_EMAIL;
  const password = env.VITE_TEST_USER_PASSWORD;
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const profile = (await getDoc(doc(db, 'users', cred.user.uid))).data();
  shared = { app, auth, db, companyId: profile.companyId, uid: cred.user.uid, env };
  return shared;
}

export async function closeFirebaseTestClient() {
  if (!shared) return;
  try {
    await signOut(shared.auth);
  } catch {
    /* ignore */
  }
  try {
    await deleteApp(shared.app);
  } catch {
    /* ignore */
  }
  shared = null;
  // drop leftover apps from retries
  for (const app of getApps()) {
    if (app.name.startsWith('e2e-payments-')) {
      try {
        await deleteApp(app);
      } catch {
        /* ignore */
      }
    }
  }
}

async function loadPlans(db, companyId) {
  const snap = await getDocs(query(collection(db, 'plans'), where('companyId', '==', companyId)));
  return Object.fromEntries(snap.docs.map((d) => [d.id, { id: d.id, ...d.data() }]));
}

async function loadStudents(db, companyId) {
  const snap = await getDocs(
    query(collection(db, 'users'), where('companyId', '==', companyId), where('role', '==', 'student'))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

async function loadEnrollments(db, companyId) {
  const snap = await getDocs(
    query(
      collection(db, 'studentPlans'),
      where('companyId', '==', companyId),
      where('status', '==', 'active')
    )
  );
  const byStudent = {};
  for (const d of snap.docs) {
    const e = d.data();
    (byStudent[e.studentId] ||= []).push({ id: d.id, ...e });
  }
  return byStudent;
}

/**
 * Resolve fixture students for payment tests.
 * @returns {Promise<{
 *   companyId: string,
 *   monthlyOnly: object,
 *   onDemandOnly: object,
 *   multiPlan: object,
 *   plansById: Record<string, object>
 * }>}
 */
export async function getPaymentFixtures() {
  const { db, companyId } = await getClient();
  const plansById = await loadPlans(db, companyId);
  const students = await loadStudents(db, companyId);
  const enrollments = await loadEnrollments(db, companyId);

  const enriched = students.map((s) => {
    const ens = enrollments[s.id] || [];
    const planIds = ens.length ? ens.map((e) => e.planId) : s.planId ? [s.planId] : [];
    const plans = planIds.map((id) => plansById[id]).filter(Boolean);
    const monthly = plans.find((p) => p.onDemand !== true) || null;
    const onDemand = plans.filter((p) => p.onDemand === true);
    return {
      ...s,
      planIds,
      monthly,
      onDemand,
      displayName: (s.name || '').trim()
    };
  });

  const monthlyOnly = enriched.find((s) => s.monthly && s.onDemand.length === 0);
  const onDemandOnly = enriched.find((s) => !s.monthly && s.onDemand.length > 0);
  const multiPlan = enriched.find((s) => s.monthly && s.onDemand.length > 0);

  if (!monthlyOnly || !onDemandOnly || !multiPlan) {
    throw new Error(
      `Fixtures incompletos: monthlyOnly=${!!monthlyOnly} onDemandOnly=${!!onDemandOnly} multiPlan=${!!multiPlan}`
    );
  }

  return { companyId, monthlyOnly, onDemandOnly, multiPlan, plansById };
}

/**
 * Cria aula presente + on-demand ainda não paga (marcada para limpeza E2E).
 */
export async function seedUnpaidOnDemandClass({ studentId, planId, professorId = null }) {
  const { db, companyId, uid } = await getClient();
  // Data antiga → aparece primeiro na lista ordenada (facilita clicar no botão certo)
  const classDate = new Date('2000-01-02T10:00:00');

  const payload = {
    companyId,
    studentId,
    professorId: professorId || 'rotation',
    planId,
    present: true,
    date: Timestamp.fromDate(classDate),
    startTime: '10:00',
    duration: 60,
    createdAt: Timestamp.now(),
    createdBy: uid,
    e2eMarker: E2E_MARKER
  };

  const ref = await addDoc(collection(db, 'scheduledClasses'), payload);
  return { classId: ref.id, classDate, planId, studentId };
}

export async function findPaymentForClass(classId) {
  const { db } = await getClient();
  const snap = await getDocs(
    query(collection(db, 'studentPayments'), where('scheduledClassId', '==', classId))
  );
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() };
}

/** Remove aulas/pagamentos criados pelos testes E2E deste marker. */
export async function cleanupE2ePaymentArtifacts() {
  const { db, companyId } = await getClient();

  const classesSnap = await getDocs(
    query(collection(db, 'scheduledClasses'), where('companyId', '==', companyId))
  );
  const e2eClasses = classesSnap.docs.filter((d) => d.data().e2eMarker === E2E_MARKER);

  for (const classDoc of e2eClasses) {
    const payments = await getDocs(
      query(collection(db, 'studentPayments'), where('scheduledClassId', '==', classDoc.id))
    );
    for (const p of payments.docs) {
      const professorPays = await getDocs(
        query(collection(db, 'professorPayments'), where('studentPaymentId', '==', p.id))
      );
      for (const pp of professorPays.docs) await deleteDoc(pp.ref);
      await deleteDoc(p.ref);
    }
    await deleteDoc(classDoc.ref);
  }
}
