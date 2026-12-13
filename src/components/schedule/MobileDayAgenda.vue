<template>
  <section class="md:hidden">
    <div class="mb-4 flex items-center justify-between gap-2">
      <button type="button" class="rounded-full p-2 hover:bg-gray-200" :aria-label="t('common.previous')" @click="$emit('previous')">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <div class="min-w-0 text-center">
        <h2 class="truncate text-base font-semibold capitalize text-gray-900">{{ title }}</h2>
      </div>
      <button type="button" class="rounded-full p-2 hover:bg-gray-200" :aria-label="t('common.next')" @click="$emit('next')">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
    <button
      type="button"
      class="mb-4 w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
      @click="$emit('today')"
    >
      {{ t('professor.today') }}
    </button>

    <div v-if="!appointments.length" class="rounded-lg bg-white p-6 text-center shadow">
      <p class="text-sm text-gray-500">{{ t('professor.noClasses') }}</p>
      <button
        type="button"
        class="mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
        @click="$emit('schedule')"
      >
        {{ t('professor.scheduleNewClass') }}
      </button>
    </div>

    <ul v-else class="space-y-3">
      <li
        v-for="appointment in appointments"
        :key="appointment.id"
        class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-sm font-semibold text-indigo-700">{{ timeLabel(appointment) }}</p>
            <p class="mt-1 truncate text-base font-medium text-gray-900">{{ appointment.studentName }}</p>
            <p v-if="showProfessor && appointment.professorName" class="truncate text-sm text-gray-500">{{ appointment.professorName }}</p>
            <p v-if="appointment.experimental" class="mt-1 text-xs font-medium text-amber-700">{{ t('professor.experimental') }}</p>
          </div>
          <span
            v-if="appointment.present === true"
            class="shrink-0 rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800"
          >{{ t('common.present') }}</span>
          <span
            v-else-if="appointment.present === false"
            class="shrink-0 rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-800"
          >{{ t('common.absent') }}</span>
        </div>
        <div class="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            class="inline-flex min-h-11 items-center justify-center rounded-md bg-indigo-600 px-3 text-sm font-medium text-white"
            @click="$emit('presence', appointment)"
          >
            {{ t('professor.registerAttendance') }}
          </button>
          <button
            v-if="canEvolve(appointment)"
            type="button"
            class="inline-flex min-h-11 items-center justify-center rounded-md border border-indigo-200 bg-indigo-50 px-3 text-sm font-medium text-indigo-700"
            @click="$emit('evolution', appointment)"
          >
            {{ t('nav.tabEvolution') }}
          </button>
          <button
            v-else
            type="button"
            class="inline-flex min-h-11 items-center justify-center rounded-md border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700"
            @click="$emit('reschedule', appointment)"
          >
            {{ t('professor.reschedule') }}
          </button>
        </div>
        <div class="mt-2 flex gap-2">
          <button
            v-if="canEvolve(appointment)"
            type="button"
            class="inline-flex min-h-11 flex-1 items-center justify-center rounded-md border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700"
            @click="$emit('reschedule', appointment)"
          >
            {{ t('professor.reschedule') }}
          </button>
          <button
            v-if="allowDelete"
            type="button"
            class="inline-flex min-h-11 flex-1 items-center justify-center rounded-md border border-red-200 bg-white px-3 text-sm font-medium text-red-700"
            @click="$emit('delete', appointment)"
          >
            {{ t('common.delete') }}
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { useI18n } from 'vue-i18n';

defineProps({
  title: { type: String, default: '' },
  appointments: { type: Array, default: () => [] },
  showProfessor: { type: Boolean, default: false },
  allowDelete: { type: Boolean, default: false }
});

defineEmits(['previous', 'next', 'today', 'presence', 'evolution', 'reschedule', 'delete', 'schedule']);

const { t } = useI18n();

const canEvolve = (appointment) => {
  const studentId = appointment?.studentId;
  if (!studentId || appointment?.experimental) return false;
  return !String(studentId).startsWith('experimental_');
};

const timeLabel = (appointment) => {
  const time = appointment?.time || '';
  const duration = Number(appointment?.duration);
  if (!time) return '';
  if (!Number.isFinite(duration) || duration <= 0) return time;
  return `${time} · ${duration} min`;
};
</script>
