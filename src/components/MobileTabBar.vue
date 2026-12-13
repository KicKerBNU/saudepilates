<template>
  <nav
    v-if="items.length"
    class="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    :aria-label="t('nav.home')"
  >
    <div class="grid" :class="items.length === 4 ? 'grid-cols-4' : 'grid-cols-3'">
      <router-link
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        class="flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium"
        :class="isActive(item) ? 'text-indigo-600' : 'text-gray-500'"
      >
        <svg class="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="item.icon" />
        </svg>
        <span class="truncate">{{ item.label }}</span>
      </router-link>
    </div>
  </nav>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../stores/auth';

const route = useRoute();
const { t } = useI18n();
const authStore = useAuthStore();

const icons = {
  home: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
  schedule: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  evolution: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
  students: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
  payments: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
};

const items = computed(() => {
  if (authStore.isProfessor) {
    return [
      { to: '/professor', label: t('nav.home'), match: 'exact', icon: icons.home },
      { to: '/professor/schedule', label: t('professor.schedule'), match: 'prefix', icon: icons.schedule },
      { to: '/professor/evolution', label: t('nav.tabEvolution'), match: 'prefix', icon: icons.evolution }
    ];
  }
  if (authStore.isAdmin) {
    return [
      { to: '/admin', label: t('nav.home'), match: 'exact', icon: icons.home },
      { to: '/admin/students', label: t('nav.tabStudents'), match: 'prefix', icon: icons.students },
      { to: '/admin/schedule', label: t('professor.schedule'), match: 'prefix', icon: icons.schedule },
      { to: '/admin/payments/new', activeTo: '/admin/payments', label: t('admin.payments'), match: 'prefix', icon: icons.payments }
    ];
  }
  return [];
});

const isActive = (item) => {
  const target = item.activeTo || item.to;
  if (item.match === 'exact') return route.path === target;
  return route.path === target || route.path.startsWith(`${target}/`);
};
</script>
