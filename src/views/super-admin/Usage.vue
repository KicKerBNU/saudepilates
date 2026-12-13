<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { getAuth } from 'firebase/auth';
import { useAuthStore } from '../../stores/auth';
import Breadcrumb from '@/components/Breadcrumb.vue';

const authStore = useAuthStore();
const router = useRouter();
const { t } = useI18n();

const loading = ref(true);
const error = ref('');
const usage = ref(null);

const breadcrumbItems = computed(() => [
  { name: t('superAdmin.title'), path: '/super-admin' },
  { name: t('superAdmin.usageTitle'), path: '/super-admin/usage' }
]);

const pct = (value, limit) => {
  if (!limit) return 0;
  return Math.min(100, Math.round((Number(value) / Number(limit)) * 100));
};

const barClass = (percent) => {
  if (percent >= 80) return 'bg-red-500';
  if (percent >= 60) return 'bg-amber-500';
  return 'bg-indigo-500';
};

const load = async () => {
  loading.value = true;
  error.value = '';
  try {
    const user = getAuth().currentUser;
    if (!user) throw new Error(t('superAdmin.usageAuthError'));
    const token = await user.getIdToken();
    const response = await fetch('/.netlify/functions/firebase-usage', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || t('superAdmin.usageLoadError'));
    }
    usage.value = data;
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
        <p class="mt-2 text-sm text-gray-600">{{ t('superAdmin.usageLead') }}</p>
      </div>
    </header>

    <main class="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div class="mb-4 flex items-center justify-between gap-3">
        <Breadcrumb :items="breadcrumbItems" />
        <button
          type="button"
          class="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          :disabled="loading"
          @click="load"
        >
          {{ t('superAdmin.refresh') }}
        </button>
      </div>

      <p v-if="error" class="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{{ error }}</p>
      <p v-if="loading" class="text-sm text-gray-500">{{ t('common.loading') }}</p>

      <div v-else-if="usage" class="space-y-6">
        <div class="grid gap-4 sm:grid-cols-2">
          <div
            v-for="metric in usage.today"
            :key="metric.key"
            class="rounded-lg bg-white p-5 shadow"
          >
            <p class="text-sm font-medium text-gray-500">{{ t(`superAdmin.metrics.${metric.key}`) }}</p>
            <p class="mt-2 text-2xl font-bold text-gray-900">
              {{ metric.valueLabel }}
              <span class="text-base font-normal text-gray-500">/ {{ metric.limitLabel }}</span>
            </p>
            <div class="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
              <div class="h-full rounded-full" :class="barClass(pct(metric.value, metric.limit))" :style="{ width: `${pct(metric.value, metric.limit)}%` }"></div>
            </div>
            <p class="mt-2 text-xs text-gray-500">{{ pct(metric.value, metric.limit) }}%</p>
          </div>
        </div>

        <div class="rounded-lg bg-white p-5 shadow">
          <h2 class="text-lg font-medium text-gray-900">{{ t('superAdmin.usageHistory') }}</h2>
          <ul class="mt-4 divide-y divide-gray-100">
            <li v-for="day in usage.history" :key="day.date" class="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span class="font-medium text-gray-900">{{ day.date }}</span>
              <span class="text-gray-600">
                {{ t('superAdmin.reads') }}: {{ day.reads }} ·
                {{ t('superAdmin.writes') }}: {{ day.writes }} ·
                {{ t('superAdmin.deletes') }}: {{ day.deletes }}
              </span>
            </li>
          </ul>
        </div>

        <p class="text-xs text-gray-500">{{ t('superAdmin.usageNote') }}</p>
      </div>
    </main>
  </div>
</template>
