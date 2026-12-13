<script setup>
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const steps = ['iphone1', 'iphone2', 'iphone3', 'iphone4'];
</script>

<template>
  <ol class="mt-4 list-decimal space-y-3 pl-5 text-gray-700 leading-relaxed">
    <li v-for="step in steps" :key="step">{{ t(`installApp.steps.${step}`) }}</li>
  </ol>

  <div class="mt-6 space-y-6">
    <p class="text-sm font-medium text-gray-900">{{ t('installApp.iphoneEither') }}</p>

    <figure class="rounded-xl border border-gray-200 bg-gray-50 p-4">
      <div class="mx-auto max-w-md overflow-hidden rounded-2xl border border-gray-300 bg-white shadow-sm">
        <div class="px-4 py-8 text-center text-sm text-gray-400">Saúde Pilates</div>
        <div class="flex items-center gap-1.5 border-t border-gray-200 bg-[#f2f2f7] px-2 py-3">
          <div class="flex h-8 w-8 shrink-0 items-center justify-center text-gray-700" aria-hidden="true">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15 19l-7-7 7-7" />
            </svg>
          </div>
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white ring-4 ring-indigo-500">
            <svg class="h-5 w-5 text-gray-900" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-width="2.5" d="M4 7h16M4 12h11M4 17h6" />
            </svg>
          </div>
          <div class="min-w-0 flex-1 truncate rounded-full bg-white px-3 py-2 text-center text-xs text-gray-600">saudepilates.com.br</div>
          <div class="flex h-8 w-8 shrink-0 items-center justify-center text-gray-700" aria-hidden="true">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v6h6M20 20v-6h-6M20 9A8 8 0 006.3 6.3M4 15a8 8 0 0013.7 2.7" />
            </svg>
          </div>
          <div class="flex h-8 w-8 shrink-0 items-center justify-center text-gray-700" aria-hidden="true">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h11a2 2 0 012 2v9a2 2 0 01-2 2H8" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10h11a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2v-9a2 2 0 012-2z" />
            </svg>
          </div>
        </div>
      </div>
      <figcaption class="mt-3 text-sm leading-relaxed text-gray-700">
        <span class="mr-1 inline-flex rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">{{ t('installApp.iphoneTapHere') }}</span>
        {{ t('installApp.iphoneCapDots') }}
      </figcaption>
    </figure>

    <figure class="rounded-xl border border-gray-200 bg-gray-50 p-4">
      <div class="mx-auto max-w-md overflow-hidden rounded-2xl border border-gray-300 bg-white shadow-sm">
        <div class="flex items-center gap-3 bg-indigo-50 px-4 py-4 ring-2 ring-inset ring-indigo-500">
          <svg class="h-6 w-6 shrink-0 text-indigo-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 16V4m0 0l-4 4m4-4l4 4" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 14v5a2 2 0 002 2h10a2 2 0 002-2v-5" />
          </svg>
          <span class="text-base font-semibold text-gray-900">{{ t('installApp.iphoneShare') }}</span>
          <span class="ml-auto rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">{{ t('installApp.iphoneTapHere') }}</span>
        </div>
        <div class="space-y-3 px-4 py-4 text-sm text-gray-400">
          <p>{{ t('installApp.iphoneMenuFiller1') }}</p>
          <p>{{ t('installApp.iphoneMenuFiller2') }}</p>
        </div>
      </div>
      <figcaption class="mt-3 text-sm leading-relaxed text-gray-700">{{ t('installApp.iphoneCapMenu') }}</figcaption>
    </figure>

    <figure class="rounded-xl border border-gray-200 bg-gray-50 p-4">
      <div class="mx-auto max-w-md rounded-2xl border border-gray-300 bg-[#f2f2f7] p-3 shadow-sm">
        <div class="mb-3 flex gap-2">
          <div v-for="n in 4" :key="n" class="h-12 w-12 shrink-0 rounded-xl bg-white/80"></div>
        </div>
        <p class="mb-2 text-xs text-gray-500">{{ t('installApp.iphoneSkipApps') }}</p>
        <div class="overflow-hidden rounded-xl bg-white">
          <p class="border-b border-gray-100 px-4 py-3 text-sm text-gray-400">{{ t('installApp.iphoneFavorites') }}</p>
          <div class="flex items-center gap-2 bg-indigo-50 px-4 py-4 ring-2 ring-inset ring-indigo-500">
            <span class="text-base font-semibold text-gray-900">{{ t('installApp.iphoneAddHome') }}</span>
            <span class="ml-auto shrink-0 rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">{{ t('installApp.iphoneTapHere') }}</span>
          </div>
        </div>
      </div>
      <figcaption class="mt-3 text-sm leading-relaxed text-gray-700">{{ t('installApp.iphoneCapHome') }}</figcaption>
    </figure>

    <figure class="rounded-xl border border-gray-200 bg-gray-50 p-4">
      <div class="mx-auto max-w-md overflow-hidden rounded-2xl border border-gray-300 bg-white shadow-sm">
        <div class="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <span class="text-sm text-gray-400">{{ t('installApp.iphoneCancel') }}</span>
          <span class="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white ring-4 ring-indigo-200">{{ t('installApp.iphoneAdd') }}</span>
        </div>
        <p class="border-b border-gray-100 px-4 py-2 text-center text-sm font-medium text-gray-900">{{ t('installApp.iphoneAddHome') }}</p>
        <div class="px-4 py-6 text-center">
          <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white">SP</div>
          <p class="mt-3 font-medium text-gray-900">Saúde Pilates</p>
          <p class="mt-2 text-sm text-gray-600">{{ t('installApp.iphoneOpenAsApp') }}</p>
        </div>
      </div>
      <figcaption class="mt-3 text-sm leading-relaxed text-gray-700">
        <span class="mr-1 inline-flex rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">{{ t('installApp.iphoneTapHere') }}</span>
        {{ t('installApp.iphoneCapAdd') }}
      </figcaption>
    </figure>
  </div>
</template>
