<template>
  <div class="max-w-md w-full mx-auto bg-white rounded-lg shadow-md overflow-hidden p-6">
    <h2 class="text-2xl font-bold text-gray-900 text-center mb-6">{{ $t('auth.loginTitle') }}</h2>
    
    <div v-if="error" class="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
      <p>{{ error }}</p>
      <button
        v-if="showForgotPassword"
        type="button"
        class="mt-2 text-sm font-medium text-blue-700 underline hover:text-blue-800"
        @click="openForgotPassword"
      >
        {{ $t('auth.forgotPassword') }}
      </button>
    </div>
    
    <form @submit.prevent="handleLogin">
      <div class="mb-4">
        <label for="email" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('auth.email') }}</label>
        <input 
          type="email" 
          id="email" 
          v-model="email" 
          required
          class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="example@email.com"
        />
      </div>
      
      <div class="mb-6">
        <label for="password" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('auth.password') }}</label>
        <input 
          type="password" 
          id="password" 
          v-model="password" 
          required
          class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" 
          placeholder="******"
        />
        <div class="mt-2 text-right">
          <button
            type="button"
            class="text-sm font-medium text-blue-600 hover:text-blue-800"
            @click="openForgotPassword"
          >
            {{ $t('auth.forgotPassword') }}
          </button>
        </div>
      </div>
      
      <button 
        type="submit" 
        class="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-150 ease-in-out"
        :disabled="isLoading"
      >
        <span v-if="isLoading">
          <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          {{ $t('auth.loggingIn') }}
        </span>
        <span v-else>{{ $t('auth.login') }}</span>
      </button>
    </form>

    <Teleport to="body">
      <div
        v-if="showResetModal"
        class="fixed inset-0 z-[10000] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="forgot-password-title"
      >
        <div class="flex min-h-full items-end justify-center p-4 text-center sm:items-center">
          <div class="fixed inset-0 bg-gray-500/75" @click="closeForgotPassword"></div>
          <div class="relative w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 text-left shadow-[0_20px_25px_-5px_rgba(0,0,0,0.12),0_8px_10px_-6px_rgba(0,0,0,0.08),0_0_0_1px_rgba(15,23,42,0.06)]">
            <h3 id="forgot-password-title" class="text-lg font-medium text-gray-900">
              {{ $t('auth.forgotPasswordTitle') }}
            </h3>
            <p class="mt-2 text-sm text-gray-500">{{ $t('auth.forgotPasswordDescription') }}</p>

            <form class="mt-4" @submit.prevent="sendResetLink">
              <label for="reset-email" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('auth.email') }}</label>
              <input
                id="reset-email"
                v-model="resetEmail"
                type="email"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                :placeholder="$t('auth.emailPlaceholder')"
              />
              <p v-if="resetError" class="mt-3 text-sm text-red-600">{{ resetError }}</p>
              <p v-if="resetSent" class="mt-3 text-sm text-green-700">{{ $t('auth.resetLinkSent') }}</p>
              <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  class="inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 sm:w-auto"
                  @click="closeForgotPassword"
                >
                  {{ $t('common.cancel') }}
                </button>
                <button
                  type="submit"
                  class="inline-flex w-full justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto"
                  :disabled="sendingReset"
                >
                  {{ sendingReset ? $t('auth.sendingResetLink') : $t('auth.sendResetLink') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../../stores/auth';

const { t } = useI18n();

const email = ref('');
const password = ref('');
const error = ref('');
const isLoading = ref(false);
const showForgotPassword = ref(false);
const showResetModal = ref(false);
const resetEmail = ref('');
const resetError = ref('');
const resetSent = ref(false);
const sendingReset = ref(false);

const router = useRouter();
const authStore = useAuthStore();

const handleLogin = async () => {
  // Prevent multiple attempts while loading
  if (isLoading.value) return;
  
  error.value = '';
  showForgotPassword.value = false;
  isLoading.value = true;

  try {
    // Login the user
    const user = await authStore.login(email.value, password.value);
    
    // Wait for the auth store to finish loading all data
    while (authStore.loading) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    // Redirect based on role - using route names instead of paths
    try {
      if (authStore.isSuperAdmin) {
        await router.push({ name: 'SuperAdminDashboard' });
      } else if (authStore.isAdmin) {
        await router.push({ name: 'AdminDashboard' });
      } else if (authStore.isReception) {
        await router.push({ name: 'ReceptionDashboard' });
      } else if (authStore.isProfessor) {
        await router.push({ name: 'ProfessorDashboard' });
      } else if (authStore.isStudent) {
        await router.push({ name: 'StudentDashboard' });
      } else {
        await router.push({ name: 'Home' });
      }
    } catch (navError) {
      error.value = t('auth.navigationError', { message: navError.message });
      // Fallback to direct URL if named route fails
      if (authStore.isSuperAdmin) await router.push('/super-admin');
      else if (authStore.isAdmin) await router.push('/admin');
      else if (authStore.isReception) await router.push('/reception');
      else if (authStore.isProfessor) await router.push('/professor');
      else if (authStore.isStudent) await router.push('/student');
      else await router.push('/');
    }
  } catch (err) {
    // Set specific error messages based on Firebase error codes
    if (err.code === 'auth/invalid-credential') {
      error.value = t('auth.invalidCredentials');
      showForgotPassword.value = true;
    } else if (err.code === 'auth/user-not-found') {
      error.value = t('auth.userNotFound');
      showForgotPassword.value = true;
    } else if (err.code === 'auth/wrong-password') {
      error.value = t('auth.wrongPassword');
      showForgotPassword.value = true;
    } else if (err.code === 'auth/too-many-requests') {
      error.value = t('auth.tooManyRequests');
    } else {
      error.value = t('auth.loginError', { message: err.message || t('common.tryAgain') });
    }
  } finally {
    isLoading.value = false;
  }
};

const openForgotPassword = () => {
  resetEmail.value = email.value;
  resetError.value = '';
  resetSent.value = false;
  showResetModal.value = true;
};

const closeForgotPassword = () => {
  if (sendingReset.value) return;
  showResetModal.value = false;
};

const sendResetLink = async () => {
  if (sendingReset.value) return;
  resetError.value = '';
  resetSent.value = false;
  sendingReset.value = true;
  try {
    await authStore.requestPasswordReset(resetEmail.value);
    resetSent.value = true;
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      resetSent.value = true;
    } else if (err.code === 'auth/invalid-email') {
      resetError.value = t('auth.invalidEmail');
    } else if (err.code === 'auth/too-many-requests') {
      resetError.value = t('auth.tooManyRequests');
    } else if (err.code === 'auth/network-request-failed') {
      resetError.value = t('auth.networkError');
    } else {
      resetError.value = err.message || t('common.tryAgain');
    }
  } finally {
    sendingReset.value = false;
  }
};
</script>
