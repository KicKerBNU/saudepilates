<template>
  <div v-if="open" class="fixed inset-0 overflow-y-auto h-full w-full z-50" @click.self="$emit('close')">
    <div class="relative top-20 mx-auto p-5 w-full max-w-md rounded-lg bg-white" style="box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.05);">
      <h3 class="text-lg font-medium text-gray-900 mb-1">{{ $t('professor.rescheduleClass') }}</h3>
      <p class="text-sm text-gray-600">{{ appointment?.studentName }}</p>
      <p v-if="appointment?.professorName" class="text-xs text-gray-500 mb-4">{{ appointment.professorName }}</p>
      <p v-else class="mb-4"></p>
      <p class="text-sm text-gray-500 mb-4">{{ $t('professor.rescheduleHint') }}</p>
      <form @submit.prevent="submit">
        <div class="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label for="rescheduleDate" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('professor.classDate') }}</label>
            <input
              id="rescheduleDate"
              v-model="date"
              type="date"
              required
              class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-lg p-3"
            />
          </div>
          <div>
            <label for="rescheduleTime" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('professor.startTime') }}</label>
            <input
              id="rescheduleTime"
              v-model="time"
              type="time"
              required
              class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-lg p-3"
            />
          </div>
        </div>
        <div class="flex justify-end space-x-3">
          <button
            type="button"
            class="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            @click="$emit('close')"
          >
            {{ $t('common.cancel') }}
          </button>
          <button
            type="submit"
            :disabled="submitting"
            class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
          >
            {{ submitting ? $t('professor.rescheduling') : $t('professor.reschedule') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { format, parseISO } from 'date-fns';

const props = defineProps({
  open: { type: Boolean, default: false },
  appointment: { type: Object, default: null },
  submitting: { type: Boolean, default: false }
});

const emit = defineEmits(['close', 'submit']);

const date = ref('');
const time = ref('');

const toDateInput = (value) => {
  if (!value) return '';
  const parsed = value instanceof Date ? value : parseISO(String(value));
  if (Number.isNaN(parsed.getTime())) return '';
  return format(parsed, 'yyyy-MM-dd');
};

const toTimeInput = (value) => {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{1,2}:\d{2}/.test(value)) {
    const [hours, minutes] = value.split(':');
    return `${hours.padStart(2, '0')}:${minutes.slice(0, 2)}`;
  }
  try {
    const parsed = typeof value === 'string' ? parseISO(value) : new Date(value);
    if (!Number.isNaN(parsed.getTime())) return format(parsed, 'HH:mm');
  } catch {
    return '';
  }
  return '';
};

watch(
  () => [props.open, props.appointment],
  () => {
    if (!props.open || !props.appointment) return;
    date.value = toDateInput(props.appointment.date);
    time.value = toTimeInput(props.appointment.time);
  },
  { immediate: true }
);

const submit = () => {
  emit('submit', { date: date.value, startTime: time.value });
};
</script>
