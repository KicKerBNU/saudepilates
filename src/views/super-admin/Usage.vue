<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../../firebase/config';
import { useAuthStore } from '../../stores/auth';
import {
  CONSOLE_FIRESTORE,
  CONSOLE_USAGE,
  rowsFromSnapshot
} from '../../constants/sparkUsage';
import Breadcrumb from '@/components/Breadcrumb.vue';

const authStore = useAuthStore();
const router = useRouter();
const { t, locale } = useI18n();

const loading = ref(true);
const error = ref('');
const latest = ref(null);
const history = ref([]);
const authFallback = ref(null);

const breadcrumbItems = computed(() => [
  { name: t('superAdmin.title'), path: '/super-admin' },
  { name: t('superAdmin.usageTitle'), path: '/super-admin/usage' }
]);

const rows = computed(() => {
  const snap = latest.value ? { ...latest.value } : null;
  if (snap && snap.authAccounts == null && authFallback.value != null) {
    snap.authAccounts = authFallback.value;
  }
  return rowsFromSnapshot(snap);
});

const capturedLabel = computed(() => {
  if (!latest.value?.capturedAt) return '';
  try {
    return new Intl.DateTimeFormat(locale.value || 'pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(new Date(latest.value.capturedAt));
  } catch {
    return latest.value.capturedAt;
  }
});

const parseDoc = (docSnap) => {
  const data = docSnap.data() || {};
  return {
    id: docSnap.id,
    date: data.date || docSnap.id,
    capturedAt: data.capturedAt || null,
    source: data.source || 'console',
    firestoreReads: data.firestoreReads ?? null,
    firestoreWrites: data.firestoreWrites ?? null,
    firestoreDeletes: data.firestoreDeletes ?? null,
    firestoreStorageBytes: data.firestoreStorageBytes ?? null,
    authAccounts: data.authAccounts ?? null,
    hostingStorageBytes: data.hostingStorageBytes ?? null,
    hostingTransferBytes: data.hostingTransferBytes ?? null,
    notes: data.notes || null
  };
};

const loadAuthFallback = async () => {
  try {
    const user = getAuth().currentUser;
    if (!user) return;
    const token = await user.getIdToken();
    const response = await fetch('/.netlify/functions/firebase-usage', {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) return;
    const data = await response.json().catch(() => ({}));
    const authRow = (data.rows || []).find((r) => r.key === 'authAccounts' && r.value != null);
    if (authRow) authFallback.value = authRow.value;
  } catch {
    /* optional */
  }
};

const load = async () => {
  loading.value = true;
  error.value = '';
  try {
    const q = query(
      collection(db, 'firebaseUsageDaily'),
      orderBy('date', 'desc'),
      limit(14)
    );
    const snapshot = await getDocs(q);
    const docs = snapshot.docs.map(parseDoc);
    history.value = docs;
    latest.value = docs[0] || null;
    if (!latest.value || latest.value.authAccounts == null) {
      await loadAuthFallback();
    }
  } catch (err) {
    error.value = err.message || t('superAdmin.usageLoadError');
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  if (!authStore.isSuperAdmin) {
    router.push('/');
    return;
  }
  await load();
});
</script>

<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <h1 class="text-3xl font-bold text-gray-900">{{ t('superAdmin.usageTitle') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ t('superAdmin.usageLeadSpark') }}</p>
      </div>
    </header>

    <main class="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb :items="breadcrumbItems" />
        <div class="flex flex-wrap gap-2">
          <a
            :href="CONSOLE_FIRESTORE"
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-800 hover:bg-indigo-100"
          >
            {{ t('superAdmin.openFirestoreUsage') }}
          </a>
          <a
            :href="CONSOLE_USAGE"
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {{ t('superAdmin.openFirebaseUsage') }}
          </a>
          <button
            type="button"
            class="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            :disabled="loading"
            @click="load"
          >
            {{ t('superAdmin.refresh') }}
          </button>
        </div>
      </div>

      <p v-if="error" class="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{{ error }}</p>
      <p v-if="loading" class="text-sm text-gray-500">{{ t('common.loading') }}</p>

      <div v-else class="space-y-6">
        <p class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {{ t('superAdmin.usageSnapshotNote') }}
        </p>

        <p v-if="!latest" class="rounded-md bg-white px-4 py-6 text-sm text-gray-600 shadow">
          {{ t('superAdmin.usageNoSnapshot') }}
        </p>

        <template v-else>
          <p class="text-sm text-gray-600">
            {{ t('superAdmin.usageLastCapture', { date: latest.date, at: capturedLabel }) }}
          </p>

          <div class="overflow-hidden rounded-lg bg-white shadow">
            <div class="border-b border-gray-100 px-4 py-3">
              <h2 class="text-base font-semibold text-gray-900">{{ t('superAdmin.usageTableTitle') }}</h2>
              <p class="mt-1 text-sm text-gray-600">{{ t('superAdmin.usageTableLead') }}</p>
            </div>
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-gray-200 text-sm">
                <thead class="bg-gray-50">
                  <tr>
                    <th class="px-4 py-3 text-left font-medium text-gray-600">{{ t('superAdmin.colResource') }}</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-600">{{ t('superAdmin.colRecent') }}</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-600">{{ t('superAdmin.colSparkLimit') }}</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-600">{{ t('superAdmin.colDistance') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  <tr
                    v-for="row in rows"
                    :key="row.key"
                    :class="row.highlight ? 'bg-amber-50/60' : ''"
                  >
                    <td class="px-4 py-3 font-medium text-gray-900">
                      {{ t(`superAdmin.quota.${row.key}`) }}
                      <span v-if="row.highlight" class="mt-1 block text-xs font-normal text-amber-800">
                        {{ t('superAdmin.quotaHighlight') }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-gray-800">
                      <template v-if="row.valueLabel != null">
                        {{ row.valueLabel }}
                      </template>
                      <a
                        v-else
                        :href="row.consoleUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="text-indigo-700 underline hover:text-indigo-900"
                      >
                        {{ t('superAdmin.seeInConsole') }}
                      </a>
                    </td>
                    <td class="px-4 py-3 text-gray-600">{{ row.limitLabel }}</td>
                    <td class="px-4 py-3 text-gray-600">
                      {{ row.distanceLabel || '—' }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-if="history.length > 1" class="overflow-hidden rounded-lg bg-white shadow">
            <div class="border-b border-gray-100 px-4 py-3">
              <h2 class="text-base font-semibold text-gray-900">{{ t('superAdmin.usageHistoryTitle') }}</h2>
            </div>
            <ul class="divide-y divide-gray-100 px-4">
              <li
                v-for="day in history"
                :key="day.id"
                class="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <span class="font-medium text-gray-900">{{ day.date }}</span>
                <span class="text-gray-600">
                  {{ t('superAdmin.reads') }}: {{ day.firestoreReads ?? '—' }} ·
                  {{ t('superAdmin.writes') }}: {{ day.firestoreWrites ?? '—' }} ·
                  {{ t('superAdmin.deletes') }}: {{ day.firestoreDeletes ?? '—' }}
                </span>
              </li>
            </ul>
          </div>

          <p v-if="latest.notes" class="text-xs text-gray-500">{{ latest.notes }}</p>
        </template>

        <p class="text-xs text-gray-500">{{ t('superAdmin.usageNoteSpark') }}</p>
      </div>
    </main>
  </div>
</template>
