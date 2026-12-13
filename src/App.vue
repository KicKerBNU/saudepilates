<script setup>
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue';
import NavBar from './components/NavBar.vue';
import MobileTabBar from './components/MobileTabBar.vue';
import SubscriptionPayerNotice from './components/SubscriptionPayerNotice.vue';
import { useAuthStore } from './stores/auth';
import { useSubscriptionStore } from './stores/subscription';
import Toast from './components/Toast.vue';
const LeadModal = defineAsyncComponent(() => import('./components/LeadModal.vue'));

const isLoading = ref(true);
const subscriptionReady = ref(false);
const authStore = useAuthStore();
const subscriptionStore = useSubscriptionStore();

watch(
  () => [authStore.isAuthenticated, authStore.companyId, authStore.userProfile?.role],
  async ([authenticated, companyId, role]) => {
    if (!authenticated || !companyId || role === 'admin' || role === 'reception') {
      subscriptionReady.value = false;
      return;
    }
    try {
      await subscriptionStore.fetchSubscription();
    } catch (error) {
      console.error('Error checking subscription:', error);
    } finally {
      subscriptionReady.value = true;
    }
  },
  { immediate: true }
);

const showSubscriptionPayer = computed(() =>
  subscriptionReady.value &&
  authStore.isAuthenticated &&
  !authStore.isAdmin &&
  !authStore.isReception &&
  !subscriptionStore.isValid
);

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
      <div :class="authStore.isAdmin || authStore.isProfessor ? 'pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0' : ''">
        <div v-if="showSubscriptionPayer" class="mx-auto max-w-3xl px-4 pt-6">
          <SubscriptionPayerNotice />
        </div>
        <router-view></router-view>
      </div>
      <MobileTabBar />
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
