<script setup>
import { defineAsyncComponent, onMounted, ref } from 'vue';
import NavBar from './components/NavBar.vue';
import MobileTabBar from './components/MobileTabBar.vue';
import { useAuthStore } from './stores/auth';
import Toast from './components/Toast.vue';
const LeadModal = defineAsyncComponent(() => import('./components/LeadModal.vue'));

const isLoading = ref(true);
const authStore = useAuthStore();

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
