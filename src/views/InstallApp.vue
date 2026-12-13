<script setup>
import { useI18n } from 'vue-i18n';
import SeoHead from '../components/SeoHead.vue';
import IphoneSafariGuide from '../components/install/IphoneSafariGuide.vue';

const { t } = useI18n();

const platforms = [
  { id: 'android', steps: ['android1', 'android2', 'android3'] },
  { id: 'iphone', steps: ['iphone1', 'iphone2', 'iphone3'] },
  { id: 'computer', steps: ['computer1', 'computer2', 'computer3'] }
];
</script>

<template>
  <SeoHead
    :title="t('installApp.seoTitle')"
    :description="t('installApp.seoDescription')"
    keywords="instalar aplicativo saude pilates, tela inicial, celular, computador"
    canonicalPath="/aplicativo"
  />

  <div class="max-w-3xl mx-auto px-4 py-10">
    <h1 class="text-3xl md:text-4xl font-bold text-gray-900 text-center">{{ t('installApp.title') }}</h1>
    <p class="mt-4 text-lg text-gray-600 text-center">{{ t('installApp.intro') }}</p>

    <section v-for="platform in platforms" :key="platform.id" class="mt-10 rounded-xl bg-white p-6 shadow-sm border border-gray-100">
      <h2 class="text-xl font-semibold text-gray-900">{{ t(`installApp.${platform.id}Title`) }}</h2>
      <IphoneSafariGuide v-if="platform.id === 'iphone'" />
      <ol v-else class="mt-4 list-decimal space-y-2 pl-5 text-gray-700 leading-relaxed">
        <li v-for="step in platform.steps" :key="step">{{ t(`installApp.steps.${step}`) }}</li>
      </ol>
    </section>

    <section class="mt-10 rounded-xl bg-indigo-50 p-6 border border-indigo-100">
      <h2 class="text-xl font-semibold text-indigo-900">{{ t('installApp.afterTitle') }}</h2>
      <p class="mt-2 text-indigo-950 leading-relaxed">{{ t('installApp.after') }}</p>
      <p class="mt-3 text-indigo-950 leading-relaxed">{{ t('installApp.missing') }}</p>
    </section>
  </div>
</template>
