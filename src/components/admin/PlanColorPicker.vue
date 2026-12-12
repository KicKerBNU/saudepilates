<template>
  <div>
    <label :for="inputId" class="block text-sm font-medium text-gray-900">{{ $t('admin.planColor') }}</label>
    <p class="mt-1 text-sm text-gray-500">{{ $t('admin.planColorDesc') }}</p>
    <div class="mt-2 flex flex-wrap items-center gap-3">
      <input
        :id="inputId"
        type="color"
        :value="modelValue"
        class="h-10 w-14 cursor-pointer rounded border border-gray-300 bg-white p-1"
        @change="selectColor($event.target.value, $event.target)"
      />
      <div class="flex flex-wrap gap-2">
        <button
          v-for="color in PLAN_COLORS"
          :key="color"
          type="button"
          class="h-7 w-7 rounded-full border-2"
          :class="[
            normalize(modelValue) === color ? 'border-gray-900' : 'border-white ring-1 ring-gray-300',
            isTaken(color) ? 'cursor-not-allowed opacity-40' : ''
          ]"
          :style="{ backgroundColor: color }"
          :aria-label="color"
          @click="selectColor(color)"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';
import { PLAN_COLORS } from '@/utils/planColors';

const props = defineProps({
  modelValue: { type: String, required: true },
  inputId: { type: String, default: 'planColor' },
  takenColors: { type: Array, default: () => [] }
});

const emit = defineEmits(['update:modelValue']);
const { t } = useI18n();

function normalize(color) {
  return String(color || '').trim().toLowerCase();
}

function isTaken(color) {
  const value = normalize(color);
  return props.takenColors.some(item => normalize(item) === value);
}

function selectColor(color, input) {
  if (normalize(color) === normalize(props.modelValue)) return;
  if (isTaken(color)) {
    if (input) input.value = props.modelValue;
    window.showErrorToast?.(t('admin.planColorAlreadyUsed'));
    return;
  }
  emit('update:modelValue', normalize(color));
}
</script>
