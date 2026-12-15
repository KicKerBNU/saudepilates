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
const error = ref('');
const companies = ref([]);
const search = ref('');
const pendingCompany = ref(null);
const entering = ref(false);

const breadcrumbItems = computed(() => [
  { name: t('superAdmin.title'), path: '/super-admin' }
]);

const filteredCompanies = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return companies.value;
  return companies.value.filter((company) => {
    const name = String(company.name || '').toLowerCase();
    const id = String(company.id || '').toLowerCase();
    const email = String(company.primaryEmail || '').toLowerCase();
    return name.includes(q) || id.includes(q) || email.includes(q);
  });
});

onMounted(async () => {
  if (!authStore.isSuperAdmin) {
    router.push('/');
    return;
  }
  if (authStore.isProxying) {
    await authStore.exitCompany({ silent: true });
  }
  try {
    companies.value = await authStore.listCompanies();
  } catch (err) {
    error.value = err.message || t('superAdmin.loadCompaniesError');
  } finally {
    loading.value = false;
  }
});

const confirmEnter = (company) => {
  pendingCompany.value = company;
};

const cancelEnter = () => {
  pendingCompany.value = null;
};

const enterCompany = async () => {
  if (!pendingCompany.value) return;
  entering.value = true;
  error.value = '';
  try {
    await authStore.enterCompany(pendingCompany.value.id);
    pendingCompany.value = null;
    await router.push({ name: 'AdminDashboard' });
  } catch (err) {
    error.value = err.message || t('superAdmin.enterError');
  } finally {
    entering.value = false;
  }
};
</script>

<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <h1 class="text-3xl font-bold text-gray-900">{{ t('superAdmin.title') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ t('superAdmin.intro') }}</p>
      </div>
    </header>

    <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div class="mb-4">
        <Breadcrumb :items="breadcrumbItems" />
      </div>

      <div class="mb-6 grid gap-4 sm:grid-cols-2">
        <router-link
          to="/super-admin/usage"
          class="rounded-lg border border-gray-200 bg-white p-5 shadow-sm hover:border-indigo-300"
        >
          <h2 class="text-lg font-semibold text-gray-900">{{ t('superAdmin.usageTitle') }}</h2>
          <p class="mt-1 text-sm text-gray-600">{{ t('superAdmin.usageCardDesc') }}</p>
        </router-link>
        <router-link
          to="/super-admin/operators"
          class="rounded-lg border border-gray-200 bg-white p-5 shadow-sm hover:border-indigo-300"
        >
          <h2 class="text-lg font-semibold text-gray-900">{{ t('superAdmin.operatorsTitle') }}</h2>
          <p class="mt-1 text-sm text-gray-600">{{ t('superAdmin.operatorsCardDesc') }}</p>
        </router-link>
      </div>

      <div class="overflow-hidden rounded-lg bg-white shadow">
        <div class="border-b border-gray-200 px-4 py-5 sm:px-6">
          <h2 class="text-lg font-medium text-gray-900">{{ t('superAdmin.companiesTitle') }}</h2>
          <p class="mt-1 text-sm text-gray-500">{{ t('superAdmin.companiesLead') }}</p>
          <input
            v-model="search"
            type="search"
            class="mt-4 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:max-w-md"
            :placeholder="t('superAdmin.searchCompanies')"
          />
        </div>

        <p v-if="error" class="border-b border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{{ error }}</p>
        <p v-if="loading" class="px-4 py-8 text-sm text-gray-500">{{ t('common.loading') }}</p>
        <p v-else-if="!filteredCompanies.length" class="px-4 py-8 text-sm text-gray-500">{{ t('superAdmin.noCompanies') }}</p>
        <ul v-else class="divide-y divide-gray-200">
          <li
            v-for="company in filteredCompanies"
            :key="company.id"
            class="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <div class="min-w-0">
              <p class="truncate text-base font-semibold text-gray-900">{{ company.name || t('superAdmin.unnamedCompany') }}</p>
              <p class="mt-1 truncate text-sm text-gray-800">
                <span class="font-medium text-gray-600">{{ t('superAdmin.primaryEmail') }}:</span>
                {{ company.primaryEmail || t('superAdmin.primaryEmailUnknown') }}
              </p>
              <p class="truncate text-xs text-gray-500">{{ company.id }}</p>
            </div>
            <button
              type="button"
              class="inline-flex min-h-11 items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              @click="confirmEnter(company)"
            >
              {{ t('superAdmin.enterCompany') }}
            </button>
          </li>
        </ul>
      </div>
    </main>

    <div v-if="pendingCompany" class="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
      <div class="flex min-h-full items-end justify-center p-4 text-center sm:items-center">
        <div class="fixed inset-0 bg-gray-500/75" @click="cancelEnter"></div>
        <div class="relative w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 text-left shadow-xl">
          <h3 class="text-lg font-medium text-gray-900">{{ t('superAdmin.confirmEnterTitle') }}</h3>
          <p class="mt-2 text-sm text-gray-600">{{ t('superAdmin.confirmEnterLead') }}</p>
          <p class="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-center text-lg font-bold text-amber-950">
            {{ pendingCompany.name || pendingCompany.id }}
          </p>
          <p v-if="pendingCompany.primaryEmail" class="mt-2 text-center text-sm text-gray-700">
            {{ pendingCompany.primaryEmail }}
          </p>
          <div class="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              @click="cancelEnter"
            >
              {{ t('common.cancel') }}
            </button>
            <button
              type="button"
              class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              :disabled="entering"
              @click="enterCompany"
            >
              {{ entering ? t('common.loading') : t('superAdmin.confirmEnter') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
