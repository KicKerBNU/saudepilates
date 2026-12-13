<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <h1 class="text-3xl font-bold text-gray-900">{{ $t('professor.studentEvolution') }}</h1>
      </div>
    </header>
    
    <main class="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <!-- Breadcrumb -->
      <div class="px-4 py-6 sm:px-0">
        <Breadcrumb :items="breadcrumbItems" />
      </div>

      <div class="px-4 sm:px-0">
        <!-- Student Selection Card -->
        <div class="bg-white shadow overflow-hidden sm:rounded-lg mb-6">
          <div class="px-4 py-5 sm:px-6 flex justify-between items-center">
            <div>
              <h3 class="text-lg font-medium leading-6 text-gray-900">{{ $t('professor.selectStudent') }}</h3>
              <p class="mt-1 max-w-2xl text-sm text-gray-500">{{ $t('professor.selectStudentForEvolution') }}</p>
            </div>
          </div>
          <div class="px-4 py-5 sm:p-6">
            <div v-if="loading" class="flex justify-center">
              <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
            <div v-else-if="error" class="text-red-500">{{ error }}</div>
            <div v-else class="w-full max-w-2xl mx-auto">
              <label for="student-select" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('professor.student') }}:</label>
              <div class="relative">
                <select
                  id="student-select"
                  v-model="selectedStudentId"
                  @change="onStudentChange"
                  class="block w-full pl-3 pr-10 py-3 text-base border-2 border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300 sm:text-sm rounded-lg shadow-sm appearance-none"
                >
                  <option value="" disabled>{{ $t('professor.selectAStudent') }}</option>
                  <option v-for="student in students" :key="student.id" :value="student.id">
                    {{ student.name }}
                  </option>
                </select>
                <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-600">
                  <svg class="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div v-if="selectedStudentId" class="mb-6">
          <!-- Add New Evolution Record Card -->
          <div class="bg-white shadow overflow-hidden sm:rounded-lg mb-6">
            <div class="px-4 py-5 sm:px-6 flex justify-between items-center">
              <div>
                <h3 class="text-lg font-medium leading-6 text-gray-900">{{ formTitle }}</h3>
                <p class="mt-1 max-w-2xl text-sm text-gray-500">
                  {{ editingEvolution ? $t('professor.updateEvolutionData') : $t('professor.registerCurrentProgress') }}
                </p>
              </div>
              <button
                @click="toggleAddForm"
                class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <span v-if="showAddForm">{{ $t('common.close') }}</span>
                <span v-else>{{ $t('common.add') }}</span>
              </button>
            </div>
            <div v-if="showAddForm" class="border-t border-gray-200 px-4 py-5 max-md:pb-28 sm:p-6">
              <form @submit.prevent="saveEvolution">
                <div class="grid grid-cols-1 gap-y-8 gap-x-6 sm:grid-cols-6">
                  <div v-if="authStore.isAdmin" class="sm:col-span-6">
                    <label for="evolution-professor" class="block text-sm font-medium text-gray-700">{{ $t('admin.selectProfessor') }}</label>
                    <div class="mt-2 relative">
                      <select
                        id="evolution-professor"
                        v-model="selectedProfessorId"
                        required
                        class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-2 border-gray-300 rounded-lg px-4 py-3 appearance-none"
                      >
                        <option value="" disabled>{{ $t('professor.selectAProfessor') }}</option>
                        <option v-for="professor in selectableProfessors" :key="professor.id" :value="professor.id">
                          {{ professor.name || professor.displayName }}
                        </option>
                      </select>
                      <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-indigo-600">
                        <svg class="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  <div class="sm:col-span-6">
                    <label for="date" class="block text-sm font-medium text-gray-700">{{ $t('common.date') }}</label>
                    <div class="mt-2">
                      <input
                        type="date"
                        id="date"
                        v-model="newEvolution.date"
                        required
                        class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-2 border-gray-300 rounded-lg px-4 py-3"
                      />
                    </div>
                  </div>
                  
                  <div class="sm:col-span-3">
                    <label for="category" class="block text-sm font-medium text-gray-700">{{ $t('professor.category') }}</label>
                    <div class="mt-2 relative">
                      <select
                        id="category"
                        v-model="newEvolution.category"
                        required
                        class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-2 border-gray-300 rounded-lg px-4 py-3 appearance-none"
                      >
                        <option value="" disabled>{{ $t('professor.selectCategory') }}</option>
                        <option value="postura">{{ $t('professor.categoryPosture') }}</option>
                        <option value="flexibilidade">{{ $t('professor.categoryFlexibility') }}</option>
                        <option value="forca">{{ $t('professor.categoryStrength') }}</option>
                        <option value="equilibrio">{{ $t('professor.categoryBalance') }}</option>
                        <option value="respiracao">{{ $t('professor.categoryBreathing') }}</option>
                        <option value="outro">{{ $t('professor.categoryOther') }}</option>
                      </select>
                      <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-indigo-600">
                        <svg class="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
                        </svg>
                      </div>
                    </div>
                  </div>
                  
                  <div class="sm:col-span-3">
                    <label class="block text-sm font-medium text-gray-700 mb-2">{{ $t('professor.rating') }}</label>
                    <div class="mt-2">
                      <div class="flex h-[46px] border-2 border-gray-300 rounded-lg shadow-sm bg-white px-4 py-3 items-center">
                        <div class="flex justify-between w-full">
                          <template v-for="rating in 5" :key="rating">
                            <button 
                              type="button"
                              @click="newEvolution.rating = rating"
                              class="relative flex h-11 w-11 items-center justify-center focus:outline-none transition-all duration-150"
                            >
                              <svg 
                                class="h-8 w-8 transition-colors duration-150" 
                                :class="{
                                  'text-yellow-400': newEvolution.rating >= rating,
                                  'text-gray-300 hover:text-yellow-300': newEvolution.rating < rating
                                }"
                                fill="currentColor" 
                                viewBox="0 0 20 20" 
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                              </svg>
                            </button>
                          </template>
                        </div>
                      </div>
                    </div>
                    <div class="mt-1 text-sm text-gray-500 pl-1">
                      {{ ratingDescription }}
                    </div>
                    <input type="hidden" v-model="newEvolution.rating" required />
                  </div>
                  
                  <div class="sm:col-span-6">
                    <label for="notes" class="block text-sm font-medium text-gray-700">{{ $t('professor.observations') }}</label>
                    <div class="mt-2 relative">
                      <textarea
                        id="notes"
                        v-model="newEvolution.notes"
                        rows="4"
                        required
                        class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-2 border-gray-300 rounded-lg px-4 py-3"
                        :placeholder="$t('professor.addDetailedObservations')"
                      ></textarea>
                    </div>
                  </div>
                </div>
                <div class="mt-5 hidden justify-end md:flex">
                  <button
                    type="button"
                    @click="toggleAddForm"
                    class="mr-3 inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    {{ $t('common.cancel') }}
                  </button>
                  <button
                    type="submit"
                    :disabled="saving"
                    class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    <span v-if="saving">{{ $t('common.saving') }}</span>
                    <span v-else>{{ saveButtonText }}</span>
                  </button>
                </div>
                <div class="fixed inset-x-0 z-30 border-t border-gray-200 bg-white p-3 md:hidden" style="bottom: calc(4.5rem + env(safe-area-inset-bottom))">
                  <button
                    type="submit"
                    :disabled="saving"
                    class="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                  >
                    <span v-if="saving">{{ $t('common.saving') }}</span>
                    <span v-else>{{ saveButtonText }}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
          
          <!-- Evolution History Card -->
          <div class="bg-white shadow overflow-hidden sm:rounded-lg">
            <div class="px-4 py-5 sm:px-6">
              <h3 class="text-lg font-medium leading-6 text-gray-900">{{ $t('professor.evolutionHistory') }}</h3>
              <p class="mt-1 max-w-2xl text-sm text-gray-500">{{ $t('professor.studentProgressionRecord') }}</p>
            </div>
            <div v-if="loadingEvolutions" class="px-4 py-5 sm:p-6 flex justify-center">
              <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
            <div v-else-if="evolutionError" class="px-4 py-5 sm:p-6 text-red-500">
              {{ evolutionError }}
            </div>
            <div v-else-if="studentEvolutions.length === 0" class="px-4 py-5 sm:p-6 text-gray-500">
              {{ $t('professor.noEvolutionRecordsFound') }}
            </div>
            <div v-else class="border-t border-gray-200">
              <div class="overflow-hidden sm:rounded-lg">
                <ul class="divide-y divide-gray-200">
                  <li v-for="(evolution, index) in sortedEvolutions" :key="index" class="px-4 py-5 sm:px-6">
                    <div class="flex items-center justify-between">
                      <div class="flex-1">
                        <div class="flex items-center mb-2">
                          <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full" 
                                :class="getCategoryClass(evolution.category)">
                            {{ getCategoryLabel(evolution.category) }}
                          </span>
                          <span class="ml-2 text-sm text-gray-500">
                            {{ formatDate(evolution.date) }}
                          </span>
                          <span v-if="authStore.isAdmin && professorLabel(evolution.professorId)" class="ml-2 text-sm text-gray-500">
                            · {{ professorLabel(evolution.professorId) }}
                          </span>
                          <span class="ml-auto flex">
                            <span v-for="i in 5" :key="i" class="text-sm">
                              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" :class="i <= evolution.rating ? 'text-yellow-400' : 'text-gray-300'" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                              </svg>
                            </span>
                          </span>
                          <div class="ml-4 flex space-x-2">
                            <button
                              @click="editEvolution(evolution)"
                              class="text-indigo-600 hover:text-indigo-900"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              @click="confirmDelete(evolution)"
                              class="text-red-600 hover:text-red-900"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                        <p class="text-sm text-gray-900 whitespace-pre-line">{{ evolution.notes }}</p>
                      </div>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <ConfirmModal
      :open="Boolean(evolutionToDelete)"
      :title="t('common.delete')"
      :message="t('professor.confirmDeleteEvolution')"
      :loading="deletingEvolution"
      :error="evolutionError || ''"
      @cancel="evolutionToDelete = null"
      @confirm="runDeleteEvolution"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStudentsStore } from '@/stores/students';
import { useAuthStore } from '@/stores/auth';
import { useEvolutionStore } from '@/stores/evolution';
import Breadcrumb from '@/components/Breadcrumb.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';

const { t, locale } = useI18n();
const router = useRouter();
const route = useRoute();
const studentsStore = useStudentsStore();
const authStore = useAuthStore();
const evolutionStore = useEvolutionStore();

// Breadcrumb items
const breadcrumbItems = computed(() => {
  const admin = authStore.isAdmin;
  return [
    { name: admin ? t('nav.adminDashboard') : t('professor.dashboard'), path: admin ? '/admin' : '/professor' },
    { name: t('professor.studentEvolution'), path: admin ? '/admin/evolution' : '/professor/evolution' }
  ];
});

// State
const loading = ref(false);
const error = ref(null);
const students = ref([]);
const professors = ref([]);
const selectedStudentId = ref('');
const selectedProfessorId = ref('');
const showAddForm = ref(false);
const saving = ref(false);
const loadingEvolutions = ref(false);
const evolutionError = ref(null);
const studentEvolutions = ref([]);

// New evolution data
const newEvolution = ref({
  date: new Date().toISOString().split('T')[0],
  category: '',
  rating: 3,
  notes: ''
});

// State for editing
const editingEvolution = ref(null);
const showEditForm = ref(false);

const selectableProfessors = computed(() => {
  return professors.value.filter(professor => professor.isActive !== false || professor.id === selectedProfessorId.value);
});

const professorLabel = (professorId) => {
  const professor = professors.value.find(item => item.id === professorId);
  return professor?.name || professor?.displayName || '';
};

const fetchProfessors = async () => {
  if (!authStore.isAdmin) return;
  const fetchedProfessors = await authStore.getUsersByCompany('professor');
  professors.value = (fetchedProfessors || []).sort((a, b) => {
    const nameA = (a.name || a.displayName || '').toLowerCase();
    const nameB = (b.name || b.displayName || '').toLowerCase();
    return nameA.localeCompare(nameB);
  });
};

// Fetch students for the current professor
const fetchStudents = async () => {
  try {
    loading.value = true;
    error.value = null;
    const professorStudents = await studentsStore.fetchStudents();
    students.value = professorStudents || [];
  } catch (err) {
    console.error('Error fetching students:', err);
    error.value = t('professor.errorLoadingStudents', { message: err.message });
  } finally {
    loading.value = false;
  }
};

// Fetch evolutions for a specific student
const fetchStudentEvolutions = async (studentId) => {
  if (!studentId) return;
  
  try {
    loadingEvolutions.value = true;
    evolutionError.value = null;
    const evolutions = await evolutionStore.fetchStudentEvolutions(studentId);
    studentEvolutions.value = evolutions || [];
  } catch (err) {
    console.error('Error fetching evolutions:', err);
    evolutionError.value = t('professor.errorLoadingEvolutions', { message: err.message });
  } finally {
    loadingEvolutions.value = false;
  }
};

// Watch for changes in selected student
watch(selectedStudentId, (newValue) => {
  if (newValue) {
    fetchStudentEvolutions(newValue);
  } else {
    studentEvolutions.value = [];
  }
});

// Handle student selection change
const onStudentChange = () => {
  showAddForm.value = false;
  resetForm();
};

// Toggle the add form visibility
const toggleAddForm = () => {
  showAddForm.value = !showAddForm.value;
  if (!showAddForm.value) {
    editingEvolution.value = null;
    showEditForm.value = false;
    resetForm();
  }
};

// Reset the form
const resetForm = () => {
  newEvolution.value = {
    date: new Date().toISOString().split('T')[0],
    category: '',
    rating: 3,
    notes: ''
  };
};

// Edit evolution
const editEvolution = (evolution) => {
  editingEvolution.value = { ...evolution };
  showEditForm.value = true;
  showAddForm.value = true;
  newEvolution.value = {
    date: evolution.date,
    category: evolution.category,
    rating: evolution.rating,
    notes: evolution.notes
  };
  if (authStore.isAdmin) {
    selectedProfessorId.value = evolution.professorId || '';
  }
};

// Save a new evolution record
const saveEvolution = async () => {
  if (!selectedStudentId.value) return;
  const professorId = authStore.isAdmin ? selectedProfessorId.value : authStore.userId;
  if (!professorId) return;
  
  try {
    saving.value = true;
    const evolutionData = {
      ...newEvolution.value,
      studentId: selectedStudentId.value,
      professorId,
    };
    
    if (editingEvolution.value) {
      // Update existing evolution
      await evolutionStore.updateEvolution(editingEvolution.value.id, evolutionData);
    } else {
      // Add new evolution
      await evolutionStore.addEvolution(evolutionData);
    }
    
    await fetchStudentEvolutions(selectedStudentId.value);
    
    showAddForm.value = false;
    showEditForm.value = false;
    editingEvolution.value = null;
    resetForm();
  } catch (err) {
    console.error('Error saving evolution:', err);
    evolutionError.value = t('professor.errorSavingEvolution', { message: err.message });
  } finally {
    saving.value = false;
  }
};

const evolutionToDelete = ref(null);
const deletingEvolution = ref(false);

const confirmDelete = (evolution) => {
  evolutionError.value = '';
  evolutionToDelete.value = evolution;
};

const runDeleteEvolution = async () => {
  if (!evolutionToDelete.value || deletingEvolution.value) return;
  deletingEvolution.value = true;
  evolutionError.value = '';
  try {
    await evolutionStore.deleteEvolution(evolutionToDelete.value.id);
    await fetchStudentEvolutions(selectedStudentId.value);
    evolutionToDelete.value = null;
  } catch (err) {
    console.error('Error deleting evolution:', err);
    evolutionError.value = t('professor.errorDeletingEvolution', { message: err.message });
  } finally {
    deletingEvolution.value = false;
  }
};

// Format date
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const localeMap = {
    'pt': 'pt-BR',
    'en': 'en-US',
    'es': 'es-ES',
    'fr': 'fr-FR'
  };
  return date.toLocaleDateString(localeMap[locale.value] || 'pt-BR');
};

// Sort evolutions by date (most recent first)
const sortedEvolutions = computed(() => {
  return [...studentEvolutions.value].sort((a, b) => {
    return new Date(b.date) - new Date(a.date);
  });
});

// Get description based on rating value
const ratingDescription = computed(() => {
  switch(newEvolution.value.rating) {
    case 1: 
      return t('professor.ratingNeedsImprovement');
    case 2:
      return t('professor.ratingStillDifficulties');
    case 3:
      return t('professor.ratingAdequateDevelopment');
    case 4:
      return t('professor.ratingGoodProgress');
    case 5:
      return t('professor.ratingExcellentEvolution');
    default:
      return t('professor.selectRating');
  }
});

// Get category label
const getCategoryLabel = (category) => {
  const categories = {
    'postura': t('professor.categoryPosture'),
    'flexibilidade': t('professor.categoryFlexibility'),
    'forca': t('professor.categoryStrength'),
    'equilibrio': t('professor.categoryBalance'),
    'respiracao': t('professor.categoryBreathing'),
    'outro': t('professor.categoryOther')
  };
  return categories[category] || category;
};

// Get category class
const getCategoryClass = (category) => {
  const classes = {
    'postura': 'bg-blue-100 text-blue-800',
    'flexibilidade': 'bg-green-100 text-green-800',
    'forca': 'bg-red-100 text-red-800',
    'equilibrio': 'bg-purple-100 text-purple-800',
    'respiracao': 'bg-yellow-100 text-yellow-800',
    'outro': 'bg-gray-100 text-gray-800'
  };
  return classes[category] || 'bg-gray-100 text-gray-800';
};

// Update form title based on edit/add mode
const formTitle = computed(() => {
  return editingEvolution.value ? t('professor.editEvolution') : t('professor.addNewEvolution');
});

// Update button text based on edit/add mode
const saveButtonText = computed(() => {
  return editingEvolution.value ? t('admin.saveChanges') : t('common.save');
});

onMounted(async () => {
  if (!authStore.isProfessor && !authStore.isAdmin) {
    router.push('/login');
    return;
  }

  await fetchStudents();
  if (authStore.isAdmin) {
    await fetchProfessors();
    const queryProfessorId = route.query.professorId;
    if (typeof queryProfessorId === 'string' && professors.value.some(professor => professor.id === queryProfessorId)) {
      selectedProfessorId.value = queryProfessorId;
    }
  }

  const studentId = route.query.studentId;
  if (typeof studentId === 'string' && students.value.some(student => student.id === studentId)) {
    selectedStudentId.value = studentId;
    const classDate = route.query.date;
    if (typeof classDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(classDate)) {
      newEvolution.value.date = classDate.slice(0, 10);
    }
    showAddForm.value = true;
  }
});
</script>
