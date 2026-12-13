<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <h1 class="text-3xl font-bold text-gray-900">{{ $t('admin.receptionDashboard') }}</h1>
      </div>
    </header>

    <main class="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div class="px-4 py-6 sm:px-0">
        <Breadcrumb :items="breadcrumbItems" />
      </div>

      <div class="px-4 pb-6 sm:px-0">
        <div v-if="loading" class="text-sm text-gray-500">{{ $t('common.loading') }}</div>
        <div v-else-if="subscriptionBlocked" class="max-w-2xl">
          <SubscriptionPayerNotice />
        </div>
        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DashboardFeatureCard
            :title="$t('admin.receptionStudents')"
            :description="$t('admin.receptionStudentsDesc')"
            icon-path="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
            icon-bg-color="bg-indigo-500"
            :link-to="{ name: 'StudentsManagement' }"
            :link-text="$t('admin.receptionStudents')"
          />
          <DashboardFeatureCard
            :title="$t('admin.receptionPayments')"
            :description="$t('admin.receptionPaymentsDesc')"
            icon-path="M12 6v6m0 0v6m0-6h6m-6 0H6"
            icon-bg-color="bg-emerald-500"
            :link-to="{ name: 'PaymentRegistration' }"
            :link-text="$t('admin.receptionPayments')"
          />
          <DashboardFeatureCard
            :title="$t('admin.receptionSchedule')"
            :description="$t('admin.receptionScheduleDesc')"
            icon-path="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            icon-bg-color="bg-sky-500"
            :link-to="{ name: 'AdminSchedule' }"
            :link-text="$t('admin.receptionSchedule')"
          />
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../../stores/auth';
import { useSubscriptionStore } from '../../stores/subscription';
import Breadcrumb from '@/components/Breadcrumb.vue';
import DashboardFeatureCard from '@/components/admin/DashboardFeatureCard.vue';
import SubscriptionPayerNotice from '@/components/SubscriptionPayerNotice.vue';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();
const subscriptionStore = useSubscriptionStore();

const loading = ref(true);
const subscriptionBlocked = ref(false);

const breadcrumbItems = computed(() => [
  { name: t('admin.receptionDashboard'), path: '/reception' }
]);

onMounted(async () => {
  if (!authStore.isReception) {
    router.push('/');
    return;
  }

  try {
    await subscriptionStore.fetchSubscription();
    subscriptionBlocked.value = !subscriptionStore.isValid;
  } catch (error) {
    console.error('Error checking subscription:', error);
    subscriptionBlocked.value = true;
  } finally {
    loading.value = false;
  }
});
</script>
