<script setup>
import { useI18n } from 'vue-i18n';
import SeoHead from '../components/SeoHead.vue';

const { t } = useI18n();

const roles = ['admin', 'reception', 'professor', 'student'];
const features = ['schedule', 'people', 'plans', 'payments', 'attendance', 'evolution', 'anamnesis', 'professorPayments', 'company'];
</script>

<template>
  <SeoHead
    :title="t('systemInfo.seoTitle')"
    :description="t('systemInfo.seoDescription')"
    keywords="sistema saude pilates, usuários, funcionalidades, administrador, recepção, professor, aluno"
    canonicalPath="/sistema"
  />

  <div class="max-w-5xl mx-auto px-4 py-10">
    <h1 class="text-3xl md:text-4xl font-bold text-gray-900 text-center">{{ t('systemInfo.title') }}</h1>
    <p class="mt-4 text-lg text-gray-600 text-center max-w-3xl mx-auto">{{ t('systemInfo.intro') }}</p>

    <section class="mt-12">
      <h2 class="text-2xl font-semibold text-gray-900 border-b border-gray-200 pb-2">{{ t('systemInfo.usersTitle') }}</h2>
      <div class="mt-6 grid gap-4 sm:grid-cols-2">
        <article v-for="role in roles" :key="role" class="rounded-xl bg-white p-5 shadow-sm border border-gray-100">
          <h3 class="text-lg font-semibold text-indigo-700">{{ t(`systemInfo.roles.${role}.title`) }}</h3>
          <p class="mt-2 text-gray-700 leading-relaxed">{{ t(`systemInfo.roles.${role}.description`) }}</p>
        </article>
      </div>
    </section>

    <section class="mt-12">
      <h2 class="text-2xl font-semibold text-gray-900 border-b border-gray-200 pb-2">{{ t('systemInfo.featuresTitle') }}</h2>
      <ul class="mt-6 space-y-3">
        <li v-for="feature in features" :key="feature" class="flex gap-3 rounded-lg bg-white px-4 py-3 shadow-sm border border-gray-100">
          <span class="mt-1 h-2.5 w-2.5 flex-shrink-0 rounded-full bg-indigo-500"></span>
          <span class="text-gray-700 leading-relaxed">{{ t(`systemInfo.features.${feature}`) }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>
