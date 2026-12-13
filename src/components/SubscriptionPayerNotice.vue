<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();
const router = useRouter();
const { t } = useI18n();

const admins = ref([]);
const loaded = ref(false);
const signingOut = ref(false);

const currentEmail = computed(() => authStore.user?.email || authStore.userProfile?.email || '');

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

const signOut = async () => {
  signingOut.value = true;
  try {
    await authStore.logout();
    await router.push({ name: 'Login' });
  } finally {
    signingOut.value = false;
  }
};

onMounted(async () => {
  admins.value = await authStore.getUsersByCompany('admin');
  loaded.value = true;
});
</script>

<template>
  <section class="rounded-2xl border-2 border-amber-400 bg-white p-6 shadow-lg sm:p-8" aria-live="polite">
    <p class="text-sm font-semibold uppercase tracking-wide text-amber-700">{{ t('nav.subscription') }}</p>
    <h1 class="mt-2 text-2xl font-bold text-gray-900">{{ t('admin.subscriptionPayerTitle') }}</h1>
    <p v-if="currentEmail" class="mt-3 text-base text-gray-800">
      {{ t('admin.subscriptionPayerCurrent', { email: currentEmail }) }}
    </p>
    <p class="mt-2 text-base leading-relaxed text-gray-700">
      {{ payers.length > 1 ? t('admin.subscriptionPayerLeadMany') : t('admin.subscriptionPayerLead') }}
    </p>

    <p v-if="!loaded" class="mt-6 text-sm text-gray-600">{{ t('admin.subscriptionPayerLoading') }}</p>

    <ul v-else-if="payers.length" class="mt-6 space-y-3">
      <li
        v-for="payer in payers"
        :key="payer.id"
        class="rounded-xl border border-amber-200 bg-amber-50 px-5 py-5 text-center"
      >
        <p class="text-xs font-semibold uppercase tracking-wide text-amber-800">{{ t('admin.subscriptionPayerWho') }}</p>
        <p v-if="payer.name" class="mt-2 text-2xl font-bold text-gray-900">{{ payer.name }}</p>
        <p v-if="payer.email" class="mt-2 break-all text-lg font-semibold text-indigo-700">{{ payer.email }}</p>
      </li>
    </ul>

    <p v-else class="mt-6 text-base text-gray-800">{{ t('admin.subscriptionPayerUnknown') }}</p>

    <button
      type="button"
      class="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
      :disabled="signingOut"
      @click="signOut"
    >
      {{ t('admin.subscriptionPayerSignOut') }}
    </button>
  </section>
</template>
