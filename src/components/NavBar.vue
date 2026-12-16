<!-- NavBar.vue -->
<template>
  <nav class="bg-white shadow-lg">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex justify-between h-16">
        <div class="flex">
          <div class="flex-shrink-0 flex items-center">
            <router-link :to="homeOrDashboardLink" class="flex items-center">
              <img class="h-20 w-auto object-contain" src="@/assets/lotus-160.png" alt="Saúde Pilates Logo" width="80" height="80" />
              <span class="ml-2 text-sm sm:text-lg font-semibold text-gray-900 hidden sm:block">Saúde Pilates</span>
            </router-link>
          </div>
          <div class="hidden sm:ml-6 sm:flex sm:space-x-8">
            <router-link :to="homeOrDashboardLink" :class="[isActiveRoute('/') || isDashboardActive ? activeClass : inactiveClass]">
              {{ $t('nav.home') }}
            </router-link>
            <router-link v-if="authStore.isAuthenticated" to="/sistema" :class="[isActiveRoute('/sistema') ? activeClass : inactiveClass]">
              {{ $t('nav.system') }}
            </router-link>
            <router-link v-if="authStore.isAuthenticated" to="/aplicativo" :class="[isActiveRoute('/aplicativo') ? activeClass : inactiveClass]">
              {{ $t('nav.app') }}
            </router-link>
            <router-link v-if="authStore.isAuthenticated" to="/qa" :class="[isActiveRoute('/qa') ? activeClass : inactiveClass]">
              {{ $t('nav.qa') }}
            </router-link>
            <!-- Only show these links when user is not authenticated -->
            <router-link v-if="!authStore.isAuthenticated" to="/pricing" :class="[isActiveRoute('/pricing') ? activeClass : inactiveClass]">
              {{ $t('nav.pricing') }}
            </router-link>
            <router-link v-if="!authStore.isAuthenticated" to="/guia" :class="[isActiveRoute('/guia') ? activeClass : inactiveClass]">
              {{ $t('nav.guide') }}
            </router-link>
            <router-link v-if="!authStore.isAuthenticated" to="/privacy" :class="[isActiveRoute('/privacy') ? activeClass : inactiveClass]">
              {{ $t('nav.privacy') }}
            </router-link>
            <!-- Show subscription link for admin users -->
            <router-link 
              v-if="authStore.isAuthenticated && authStore.isAdmin" 
              :to="{name: 'SubscriptionPayment'}" 
              :class="[route.name === 'SubscriptionPayment' ? activeClass : inactiveClass]"
            >
              {{ $t('nav.subscription') }}
            </router-link>
            <router-link to="/contact" :class="[isActiveRoute('/contact') ? activeClass : inactiveClass]">
              {{ $t('nav.contact') }}
            </router-link>
          </div>
        </div>
        
        <!-- Login/Register buttons when user is not authenticated -->
        <div v-if="!authStore.isAuthenticated" class="flex items-center space-x-2 sm:space-x-4">
          <router-link to="/login" class="text-gray-500 hover:text-gray-900 px-2 sm:px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap">
            {{ $t('nav.login') }}
          </router-link>
          <router-link to="/register" class="bg-indigo-600 text-white px-3 sm:px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 whitespace-nowrap">
            {{ $t('nav.register') }}
          </router-link>
        </div>
        
        <!-- Profile dropdown when user is authenticated -->
        <div v-else class="flex items-center space-x-4 relative z-[9998]">
          <div class="relative">
            <button @click="toggleDropdown" class="flex items-center space-x-2 focus:outline-none cursor-pointer">
              <div class="h-9 w-9 rounded-full bg-indigo-600 flex items-center justify-center text-white text-lg font-medium overflow-hidden">
                <img v-if="profileImageUrl" :src="profileImageUrl" alt="Profile" class="h-full w-full object-cover" />
                <span v-else>{{ userFirstLetter }}</span>
              </div>
              <span class="text-sm font-medium text-gray-700">{{ userName }}</span>
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
              </svg>
            </button>
            <!-- Dropdown menu -->
            <div v-if="showDropdown" class="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-[9999]">
              <router-link
                v-if="authStore.isSuperAdmin"
                :to="{ name: 'SuperAdminDashboard' }"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                <div class="flex items-center">
                  <svg class="h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  {{ $t('nav.superAdminDashboard') }}
                </div>
              </router-link>

              <!-- Dashboard link based on user role -->
              <router-link 
                v-if="authStore.isAdmin" 
                :to="{name: 'AdminDashboard'}" 
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                <div class="flex items-center">
                  <svg class="h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                  {{ $t('nav.adminDashboard') }}
                </div>
              </router-link>
              
              <!-- Subscription link for admin users -->
              <router-link 
                v-if="authStore.isAdmin" 
                :to="{name: 'SubscriptionPayment'}" 
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                <div class="flex items-center">
                  <svg class="h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                  {{ $t('nav.subscription') }}
                </div>
              </router-link>
              
              <!-- Company Settings link for admin users -->
              <router-link 
                v-if="authStore.isAdmin" 
                :to="{name: 'CompanySettings'}" 
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                <div class="flex items-center">
                  <svg class="h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {{ $t('nav.companySettings') }}
                </div>
              </router-link>

              <router-link 
                v-if="authStore.isReception" 
                :to="{name: 'ReceptionDashboard'}" 
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                <div class="flex items-center">
                  <svg class="h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  {{ $t('nav.receptionDashboard') }}
                </div>
              </router-link>

              <router-link 
                v-if="authStore.isProfessor" 
                :to="{name: 'ProfessorDashboard'}" 
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                <div class="flex items-center">
                  <svg class="h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  {{ $t('nav.professorDashboard') }}
                </div>
              </router-link>

              <router-link 
                v-if="authStore.isStudent" 
                :to="{name: 'StudentDashboard'}" 
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                <div class="flex items-center">
                  <svg class="h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path d="M12 14l9-5-9-5-9 5 9 5z" />
                    <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
                  </svg>
                  {{ $t('nav.studentDashboard') }}
                </div>
              </router-link>
              
              <div class="border-t border-gray-100 my-1"></div>

              <router-link
                :to="{ name: 'QA' }"
                class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                @click="showDropdown = false"
              >
                <div class="flex items-center">
                  <svg class="h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {{ $t('nav.qa') }}
                </div>
              </router-link>
              
              <button @click="handleLogout" class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                <div class="flex items-center">
                  <svg class="h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  {{ $t('nav.logout') }}
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const route = useRoute();
const { t } = useI18n();
const authStore = useAuthStore();
const showDropdown = ref(false);

// Navigation classes
const activeClass = "text-gray-900 inline-flex items-center px-1 pt-1 border-b-2 border-indigo-500 text-sm font-medium";
const inactiveClass = "text-gray-500 hover:text-gray-900 inline-flex items-center px-1 pt-1 border-b-2 border-transparent hover:border-gray-300 text-sm font-medium";

// Check if route is active
const isActiveRoute = (path) => {
  return route.path === path;
};

// Close dropdown when clicking outside
const closeDropdownOnOutsideClick = (event) => {
  if (showDropdown.value && !event.target.closest('.relative')) {
    showDropdown.value = false;
  }
};

onMounted(() => {
  document.addEventListener('click', closeDropdownOnOutsideClick);
});

onUnmounted(() => {
  document.removeEventListener('click', closeDropdownOnOutsideClick);
});

const toggleDropdown = () => {
  showDropdown.value = !showDropdown.value;
};

const handleLogout = async () => {
  try {
    await authStore.logout();
    showDropdown.value = false;
    router.push('/');
  } catch (error) {
    console.error('Logout error:', error);
  }
};

// Computed properties for user info
const userName = computed(() => {
  return authStore.userProfile?.name || authStore.user?.email?.split('@')[0] || t('common.user');
});

const userFirstLetter = computed(() => {
  const name = authStore.userProfile?.name || authStore.user?.email || '';
  if (!name) return 'U';
  return name[0].toUpperCase() || 'U';
});

const profileImageUrl = computed(() => {
  return authStore.userProfile?.photoURL || null;
});

// Computed property to determine where the home/logo links should go
const homeOrDashboardLink = computed(() => {
  if (!authStore.isAuthenticated) return '/';
  if (authStore.isSuperAdmin && !authStore.isProxying) return { name: 'SuperAdminDashboard' };
  if (authStore.isAdmin) return { name: 'AdminDashboard' };
  if (authStore.isReception) return { name: 'ReceptionDashboard' };
  if (authStore.isProfessor) return { name: 'ProfessorDashboard' };
  if (authStore.isStudent) return { name: 'StudentDashboard' };
  return '/';
});

// Check if the current route is a dashboard route
const isDashboardActive = computed(() => {
  return route.name === 'AdminDashboard'
    || route.name === 'SuperAdminDashboard'
    || route.name === 'ReceptionDashboard'
    || route.name === 'ProfessorDashboard'
    || route.name === 'StudentDashboard';
});
</script>

<style scoped>
.relative {
  position: relative;
}
</style>
