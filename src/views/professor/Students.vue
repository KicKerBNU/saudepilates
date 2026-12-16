<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <h1 class="text-3xl font-bold text-gray-900">{{ $t('professor.myStudents') }}</h1>
      </div>
    </header>
    
    <main class="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <!-- Breadcrumb -->
      <div class="px-4 py-6 sm:px-0">
        <Breadcrumb :items="breadcrumbItems" />
      </div>

      <div class="px-4 sm:px-0">
        <div class="bg-white shadow overflow-hidden sm:rounded-lg">
          <div v-if="loading" class="p-4 text-center">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
          </div>
          
          <div v-else-if="error" class="p-4 text-center text-red-600">
            {{ error }}
          </div>
          
          <div v-else>
            <ul role="list" class="divide-y divide-gray-200">
              <li v-if="sortedStudents.length === 0" class="px-6 py-4 text-gray-500">
                {{ $t('professor.noStudentsFound') }}
              </li>
              <li v-for="student in sortedStudents" :key="student.id" class="px-4 py-4 sm:px-6">
                <div class="flex items-center justify-between">
                  <div class="flex items-center">
                    <div class="min-w-0 flex-1 px-4 md:grid md:grid-cols-2 md:gap-4">
                      <div>
                        <p class="text-sm font-medium text-indigo-600 truncate">{{ student.name }}</p>
                        <p class="mt-2 flex items-center text-sm text-gray-500">
                          <span class="truncate">{{ student.email }}</span>
                        </p>
                      </div>
                      <div class="hidden md:block">
                        <div>
                          <p class="text-sm text-gray-900">
                            {{ $t('common.phone') }}: {{ student.phone }}
                          </p>
                          <p class="mt-2 text-sm text-gray-500">
                            {{ $t('professor.plan') }}: {{ studentPlansLabel(student) }}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="ml-5 flex-shrink-0 flex flex-wrap gap-1 justify-end max-w-[12rem]">
                  <span
                    v-if="student.monthlyPlan"
                    class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-indigo-100 text-indigo-800"
                  >
                    {{ student.monthlyPlan.title }}
                  </span>
                  <span
                    v-for="plan in (student.onDemandPlans || [])"
                    :key="plan.id"
                    class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-amber-100 text-amber-800"
                  >
                    {{ plan.title }}
                  </span>
                  <span
                    v-if="!student.monthlyPlan && !(student.onDemandPlans || []).length"
                    class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800"
                  >
                    {{ student.plan?.title || $t('professor.noPlan') }}
                  </span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStudentsStore } from '@/stores/students';
import { useAuthStore } from '@/stores/auth';
import { formatStudentPlansLabel } from '@/utils/studentPlans';
import Breadcrumb from '@/components/Breadcrumb.vue';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const studentsStore = useStudentsStore();
const authStore = useAuthStore();

const students = ref([]);
const loading = ref(true);
const error = ref(null);

const studentPlansLabel = (student) => formatStudentPlansLabel(student, {
  monthlyPrefix: t('admin.monthlyPlanShort'),
  onDemandPrefix: t('admin.onDemand'),
  noPlan: t('professor.noPlan'),
  perWeekSuffix: t('professor.perWeek')
});

// Breadcrumb items
const breadcrumbItems = computed(() => {
  return [
    { name: t('professor.dashboard'), path: '/professor' },
    { name: t('professor.myStudents'), path: '/professor/students' }
  ];
});

const sortedStudents = computed(() => {
  return [...students.value].sort((a, b) => {
    // First sort by plan (students with plans first)
    if (a.plan && !b.plan) return -1;
    if (!a.plan && b.plan) return 1;
    
    // Then sort by name
    return a.name.localeCompare(b.name);
  });
});

const fetchStudents = async () => {
  try {
    loading.value = true;
    error.value = null;
    const professorStudents = await studentsStore.fetchStudents();
    
    if (!professorStudents || professorStudents.length === 0) {
      students.value = [];
      return;
    }
    
    // For any student with planId but no plan data, fetch plan directly
    const studentsWithPlans = await Promise.all(professorStudents.map(async (student) => {
      if (student.planId && (!student.plan || !student.plan.title)) {
        try {
          // Directly fetch the plan using planId
          const plan = await studentsStore.fetchPlanById(student.planId);
          if (plan) {
            return { ...student, plan };
          }
        } catch (err) {
          console.error(`Error fetching plan for student ${student.id}:`, err);
        }
      }
      return student;
    }));
    
    students.value = studentsWithPlans;
  } catch (err) {
    console.error('Error fetching students:', err);
    error.value = t('professor.errorLoadingStudents', { message: err.message });
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  // Check if user is professor, if not redirect
  if (!authStore.isProfessor) {
    router.push('/login');
    return;
  }

  await fetchStudents();
});
</script>
