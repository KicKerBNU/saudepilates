<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();
const router = useRouter();
const { t } = useI18n();
const leaving = ref(false);

const leave = async () => {
  leaving.value = true;
  try {
    await authStore.exitCompany();
    await router.push({ name: 'SuperAdminDashboard' });
  } finally {
    leaving.value = false;
  }
};
</script>

<template>
  <div
    v-if="authStore.isProxying"
    class="border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-950"
  >
    <div class="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <p>
        {{ t('superAdmin.proxyBanner', { company: authStore.companyName || authStore.proxiedCompanyId }) }}
      </p>
      <button
        type="button"
        class="inline-flex min-h-9 items-center justify-center rounded-md border border-amber-400 bg-white px-3 py-1.5 text-sm font-medium text-amber-950 hover:bg-amber-100 disabled:opacity-50"
        :disabled="leaving"
        @click="leave"
      >
        {{ t('superAdmin.exitCompany') }}
      </button>
    </div>
  </div>
</template>
