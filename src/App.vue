<script setup>
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue';
import NavBar from './components/NavBar.vue';
import MobileTabBar from './components/MobileTabBar.vue';
import SubscriptionPayerNotice from './components/SubscriptionPayerNotice.vue';
import ProxyBanner from './components/ProxyBanner.vue';
import { useAuthStore } from './stores/auth';
import { useSubscriptionStore } from './stores/subscription';
import Toast from './components/Toast.vue';
const LeadModal = defineAsyncComponent(() => import('./components/LeadModal.vue'));

const isLoading = ref(true);
const subscriptionReady = ref(false);
const authStore = useAuthStore();
const subscriptionStore = useSubscriptionStore();

const needsSubscriptionCheck = computed(() =>
  authStore.isAuthenticated &&
  !authStore.isSuperAdmin &&
  !!authStore.companyId &&
  !!authStore.userProfile?.role &&
  authStore.userProfile.role !== 'admin'
);

let subscriptionCheckId = 0;

watch(
  needsSubscriptionCheck,
  async (shouldCheck) => {
    const checkId = ++subscriptionCheckId;
    if (!shouldCheck) {
      subscriptionReady.value = false;
      return;
    }
    subscriptionReady.value = false;
    subscriptionStore.$patch({
      isSubscribed: false,
      expirationDate: null,
      subscriptionPlan: null
    });
    try {
      await subscriptionStore.fetchSubscription();
    } catch (error) {
      console.error('Error checking subscription:', error);
    } finally {
      if (checkId === subscriptionCheckId) {
        subscriptionReady.value = true;
      }
    }
  },
  { immediate: true }
);

const waitingForSubscription = computed(() =>
  needsSubscriptionCheck.value && !subscriptionReady.value
);

const showSubscriptionPayer = computed(() =>
  needsSubscriptionCheck.value &&
  subscriptionReady.value &&
  !subscriptionStore.isValid
);

const showApp = computed(() => !waitingForSubscription.value && !showSubscriptionPayer.value);

onMounted(() => {
  // Simply set loading to false - no Firebase initialization
  isLoading.value = false;
});

</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <div v-if="isLoading" class="flex items-center justify-center min-h-screen">
      <div class="text-center">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
        <p class="mt-4 text-gray-600">{{ $t('app.loading') }}</p>
      </div>
    </div>
    <div v-else>
      <NavBar />
      <ProxyBanner />
      <div :class="showApp && (authStore.isAdmin || authStore.isProfessor) ? 'pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0' : ''">
        <div v-if="waitingForSubscription" class="flex justify-center py-24">
          <div class="h-12 w-12 animate-spin rounded-full border-b-2 border-indigo-500"></div>
        </div>
        <div v-else-if="showSubscriptionPayer" class="mx-auto max-w-lg px-4 py-8">
          <SubscriptionPayerNotice />
        </div>
        <router-view v-else></router-view>
      </div>
      <MobileTabBar v-if="showApp" />
      <Toast />
    </div>
    <LeadModal />
  </div>
</template>

<style scoped>
.logo {
  transition: filter 300ms;
}
.logo:hover {
  filter: drop-shadow(0 0 2em #646cffaa);
}
.logo.vue:hover {
  filter: drop-shadow(0 0 2em #42b883aa);
}
</style>
