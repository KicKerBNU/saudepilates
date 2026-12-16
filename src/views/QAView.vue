<script setup>
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import Breadcrumb from '@/components/Breadcrumb.vue';

const { t } = useI18n();
const searchQuery = ref('');
const openId = ref(0);

const breadcrumbItems = computed(() => [
  { name: t('qa.title'), path: '/qa' }
]);

const items = computed(() => [
  { id: 0, question: t('qa.q1Question'), answer: t('qa.q1Answer') },
  { id: 1, question: t('qa.q2Question'), answer: t('qa.q2Answer') },
  { id: 2, question: t('qa.q3Question'), answer: t('qa.q3Answer') },
  { id: 3, question: t('qa.q4Question'), answer: t('qa.q4Answer') },
  { id: 4, question: t('qa.q5Question'), answer: t('qa.q5Answer') },
  { id: 5, question: t('qa.q6Question'), answer: t('qa.q6Answer') },
  { id: 6, question: t('qa.q7Question'), answer: t('qa.q7Answer') }
]);

const normalize = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const filteredItems = computed(() => {
  const query = normalize(searchQuery.value);
  if (!query) return items.value;
  return items.value.filter((item) => {
    const haystack = normalize(`${item.question} ${item.answer}`);
    return query.split(/\s+/).every((term) => haystack.includes(term));
  });
});

watch(filteredItems, (list) => {
  if (!list.length) {
    openId.value = null;
    return;
  }
  if (!list.some((item) => item.id === openId.value)) {
    openId.value = list[0].id;
  }
});

const toggle = (id) => {
  openId.value = openId.value === id ? null : id;
};
</script>

<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="max-w-4xl mx-auto py-4 px-4 sm:py-6 sm:px-6 lg:px-8">
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">{{ $t('qa.title') }}</h1>
        <p class="mt-2 text-sm sm:text-base text-gray-600">{{ $t('qa.subtitle') }}</p>
      </div>
    </header>

    <main class="max-w-4xl mx-auto py-4 px-4 sm:py-6 sm:px-6 lg:px-8">
      <div class="mb-4 sm:mb-6">
        <Breadcrumb :items="breadcrumbItems" />
      </div>

      <div class="mb-4">
        <label for="qa-search" class="sr-only">{{ $t('common.search') }}</label>
        <div class="relative">
          <svg
            class="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z" />
          </svg>
          <input
            id="qa-search"
            v-model="searchQuery"
            type="search"
            autocomplete="off"
            :placeholder="$t('qa.searchPlaceholder')"
            class="block w-full rounded-lg border border-gray-300 bg-white py-3 pl-10 pr-3 text-sm text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
        </div>
      </div>

      <p v-if="filteredItems.length === 0" class="rounded-lg border border-gray-200 bg-white px-5 py-8 text-center text-sm text-gray-500">
        {{ $t('qa.noResults') }}
      </p>

      <div v-else class="space-y-3">
        <div
          v-for="item in filteredItems"
          :key="item.id"
          class="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden"
        >
          <button
            type="button"
            class="w-full px-5 py-4 text-left flex justify-between items-start gap-4 hover:bg-gray-50 transition-colors"
            :aria-expanded="openId === item.id"
            @click="toggle(item.id)"
          >
            <span class="text-base font-medium text-gray-900">{{ item.question }}</span>
            <svg
              :class="['h-5 w-5 text-indigo-500 shrink-0 mt-0.5 transform transition-transform', openId === item.id ? 'rotate-180' : '']"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <div v-if="openId === item.id" class="px-5 pb-5">
            <p class="text-sm sm:text-base text-gray-600 leading-relaxed whitespace-pre-line">{{ item.answer }}</p>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
