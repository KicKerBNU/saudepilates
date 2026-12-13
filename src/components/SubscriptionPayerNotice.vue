<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();
const { t } = useI18n();

const admins = ref([]);
const loaded = ref(false);

const payers = computed(() => {
  const ownerId = authStore.companyInfo?.ownerId;
  const owner = ownerId ? admins.value.find((user) => user.id === ownerId) : null;
  const list = owner ? [owner] : admins.value;
  return list
    .map((user) => ({
      id: user.id,
      name: (user.name || user.displayName || '').trim(),
      email: (user.email || '').trim()
    }))
    .filter((user) => user.name || user.email);
});

onMounted(async () => {
  admins.value = await authStore.getUsersByCompany('admin');
  loaded.value = true;
});
</script>

<template>
  <section class="rounded-lg border border-amber-300 bg-amber-50 p-6 shadow-sm" aria-live="polite">
    <h2 class="text-lg font-semibold text-amber-950">{{ t('admin.subscriptionPayerTitle') }}</h2>
    <p class="mt-2 text-sm leading-relaxed text-amber-950">
      {{ payers.length > 1 ? t('admin.subscriptionPayerLeadMany') : t('admin.subscriptionPayerLead') }}
    </p>

    <p v-if="!loaded" class="mt-4 text-sm text-amber-900">{{ t('admin.subscriptionPayerLoading') }}</p>

    <ul v-else-if="payers.length" class="mt-4 space-y-3">
      <li
        v-for="payer in payers"
        :key="payer.id"
        class="rounded-md border border-amber-200 bg-white px-4 py-3"
      >
        <p class="text-xs font-medium uppercase tracking-wide text-amber-800">{{ t('admin.subscriptionPayerWho') }}</p>
        <p v-if="payer.name" class="mt-1 text-base font-semibold text-gray-900">{{ payer.name }}</p>
        <p v-if="payer.email" class="text-sm text-gray-700">{{ payer.email }}</p>
      </li>
    </ul>

    <p v-else class="mt-4 text-sm text-amber-950">{{ t('admin.subscriptionPayerUnknown') }}</p>
  </section>
</template>
