<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../../stores/auth';
import Breadcrumb from '@/components/Breadcrumb.vue';

const authStore = useAuthStore();
const router = useRouter();
const { t } = useI18n();

const loading = ref(true);
const saving = ref(false);
const error = ref('');
const success = ref('');
const operators = ref([]);
const email = ref('');

const breadcrumbItems = computed(() => [
  { name: t('superAdmin.title'), path: '/super-admin' },
  { name: t('superAdmin.operatorsTitle'), path: '/super-admin/operators' }
]);

const load = async () => {
  loading.value = true;
  error.value = '';
  try {
    operators.value = await authStore.listSuperAdmins();
  } catch (err) {
    error.value = err.message || t('superAdmin.loadOperatorsError');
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

const grant = async () => {
  saving.value = true;
  error.value = '';
  success.value = '';
  try {
    await authStore.grantSuperAdmin(email.value);
    email.value = '';
    success.value = t('superAdmin.grantSuccess');
    await load();
  } catch (err) {
    error.value = err.message || t('superAdmin.grantError');
  } finally {
    saving.value = false;
  }
};

const revoke = async (operator) => {
  if (!window.confirm(t('superAdmin.revokeConfirm', { email: operator.email }))) return;
  saving.value = true;
  error.value = '';
  success.value = '';
  try {
    await authStore.revokeSuperAdmin(operator.id);
    success.value = t('superAdmin.revokeSuccess');
    await load();
  } catch (err) {
    error.value = err.message || t('superAdmin.revokeError');
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <h1 class="text-3xl font-bold text-gray-900">{{ t('superAdmin.operatorsTitle') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ t('superAdmin.operatorsLead') }}</p>
      </div>
    </header>

    <main class="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <div class="mb-4">
        <Breadcrumb :items="breadcrumbItems" />
      </div>

      <p v-if="error" class="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{{ error }}</p>
      <p v-if="success" class="mb-4 rounded-md bg-green-50 px-4 py-3 text-sm text-green-700">{{ success }}</p>

      <div class="mb-6 rounded-lg bg-white p-5 shadow">
        <h2 class="text-lg font-medium text-gray-900">{{ t('superAdmin.grantTitle') }}</h2>
        <form class="mt-4 flex flex-col gap-3 sm:flex-row" @submit.prevent="grant">
          <input
            v-model="email"
            type="email"
            required
            class="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
            :placeholder="t('superAdmin.grantPlaceholder')"
          />
          <button
            type="submit"
            class="inline-flex min-h-11 items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            :disabled="saving"
          >
            {{ t('superAdmin.grant') }}
          </button>
        </form>
      </div>

      <div class="overflow-hidden rounded-lg bg-white shadow">
        <div class="border-b border-gray-200 px-4 py-4">
          <h2 class="text-lg font-medium text-gray-900">{{ t('superAdmin.operatorsList') }}</h2>
        </div>
        <p v-if="loading" class="px-4 py-6 text-sm text-gray-500">{{ t('common.loading') }}</p>
        <ul v-else class="divide-y divide-gray-200">
          <li
            v-for="operator in operators"
            :key="operator.id"
            class="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p class="font-medium text-gray-900">{{ operator.name || operator.email }}</p>
              <p class="text-sm text-gray-500">{{ operator.email }}</p>
            </div>
            <button
              v-if="operator.id !== authStore.userId"
              type="button"
              class="inline-flex items-center justify-center rounded-md bg-red-100 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-200 disabled:opacity-50"
              :disabled="saving || operators.length <= 1"
              @click="revoke(operator)"
            >
              {{ t('superAdmin.revoke') }}
            </button>
            <span v-else class="text-xs font-medium uppercase tracking-wide text-gray-500">{{ t('superAdmin.you') }}</span>
          </li>
        </ul>
      </div>
    </main>
  </div>
</template>
