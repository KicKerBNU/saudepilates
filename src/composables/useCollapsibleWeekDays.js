import { computed, ref } from 'vue';

const STORAGE_KEY = 'scheduleCollapsedDays';

function readStoredCollapsedDays() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw == null) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6));
  } catch {
    return new Set();
  }
}

export function useCollapsibleWeekDays() {
  const collapsedDays = ref(readStoredCollapsedDays());

  const weekColumnTemplate = computed(() =>
    Array.from({ length: 7 }, (_, index) =>
      collapsedDays.value.has(index) ? '2.75rem' : 'minmax(0, 1fr)'
    ).join(' ')
  );

  const isDayCollapsed = (index) => collapsedDays.value.has(index);

  const toggleDayColumn = (index) => {
    const next = new Set(collapsedDays.value);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    collapsedDays.value = next;
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
  };

  return { isDayCollapsed, toggleDayColumn, weekColumnTemplate };
}
