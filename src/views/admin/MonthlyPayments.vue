<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto py-4 px-4 sm:py-6 sm:px-6 lg:px-8 flex justify-between items-center">
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">{{ $t('admin.monthlyPayments') }}</h1>
        <div class="flex items-center space-x-4">
          <span class="text-gray-600">
            {{ currentMonthYear }}
          </span>
          <div id="monthSelector" class="relative inline-block text-left">
            <button @click="toggleMonthSelector" type="button" class="inline-flex justify-center w-full rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
              {{ months[selectedMonth] }} {{ selectedYear }}
              <svg class="-mr-1 ml-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
              </svg>
            </button>
            <div v-show="isMonthSelectorOpen" class="month-selector-dropdown origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10">
              <div class="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
                <button 
                  v-for="(month, index) in months" 
                  :key="index" 
                  @click="selectMonth(index)"
                  class="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 hover:text-gray-900" 
                  :class="selectedMonth === index ? 'bg-indigo-100 text-indigo-900 font-medium' : 'text-gray-700'"
                  role="menuitem"
                >
                  {{ month }} {{ selectedYear }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
    
    <main class="max-w-7xl mx-auto py-4 sm:py-6 px-4 sm:px-6 lg:px-8">
      <!-- Breadcrumb -->
      <div class="mb-4">
        <Breadcrumb :items="breadcrumbItems" />
      </div>

      <!-- Payment Sub-Navigation -->
      <PaymentNav />
      
      <!-- Summary Card -->
      <div class="bg-white shadow overflow-hidden sm:rounded-lg mb-4 sm:mb-6">
        <div class="px-4 py-4 sm:px-6 sm:py-5">
          <h2 class="text-lg font-medium text-gray-900">{{ $t('admin.monthSummary') }}</h2>
          <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div class="bg-indigo-50 overflow-hidden rounded-lg px-4 py-4">
              <dt class="text-sm font-medium text-indigo-800 truncate">{{ $t('admin.totalReceived') }}</dt>
              <dd class="mt-1 text-2xl sm:text-3xl font-semibold text-indigo-900">{{ currency }} {{ calculateTotalPaid() }}</dd>
            </div>
            <div class="bg-yellow-50 overflow-hidden rounded-lg px-4 py-4">
              <dt class="text-sm font-medium text-yellow-800 truncate">{{ $t('admin.pendingPayments') }}</dt>
              <dd class="mt-1 text-2xl sm:text-3xl font-semibold text-yellow-900">{{ currency }} {{ calculateTotalPending() }}</dd>
            </div>
            <div class="bg-green-50 overflow-hidden rounded-lg px-4 py-4">
              <dt class="text-sm font-medium text-green-800 truncate">{{ $t('admin.totalProjection') }}</dt>
              <dd class="mt-1 text-2xl sm:text-3xl font-semibold text-green-900">{{ currency }} {{ calculateTotalProjection() }}</dd>
            </div>
          </div>
        </div>
      </div>

      <!-- Filter Controls -->
      <div class="mb-4 sm:mb-6">
        <div class="flex flex-wrap gap-2">
          <button 
            @click="activeFilter = 'all'" 
            :class="[
              'px-4 py-2 rounded-full text-sm font-medium',
              activeFilter === 'all' 
                ? 'bg-indigo-600 text-white' 
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
            ]"
          >
            {{ $t('admin.allPayments') }}
          </button>
          <button 
            @click="activeFilter = 'withStudents'" 
            :class="[
              'px-4 py-2 rounded-full text-sm font-medium',
              activeFilter === 'withStudents' 
                ? 'bg-green-600 text-white' 
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
            ]"
          >
            {{ $t('admin.withPayment') }}
          </button>
          <button 
            @click="activeFilter = 'withoutStudents'" 
            :class="[
              'px-4 py-2 rounded-full text-sm font-medium',
              activeFilter === 'withoutStudents' 
                ? 'bg-yellow-600 text-white' 
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
            ]"
          >
            {{ $t('admin.withoutPayment') }}
          </button>
        </div>
      </div>

      <!-- Payment List -->
      <div class="bg-white shadow overflow-hidden sm:rounded-lg">
        <div class="px-4 py-4 sm:px-6 sm:py-5">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <div>
              <h3 class="text-base sm:text-lg font-medium text-gray-900">{{ $t('admin.paymentList') }}</h3>
              <p class="mt-1 max-w-2xl text-sm text-gray-500">
                {{ $t('admin.paymentsForSelectedMonth') }}
              </p>
            </div>
          </div>
          <!-- Search Input -->
          <div class="w-full sm:w-80">
            <label for="search-payments" class="sr-only">{{ $t('admin.searchPayments') }}</label>
            <div class="relative rounded-md shadow-sm">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg class="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                id="search-payments"
                v-model="searchQuery"
                class="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                :placeholder="$t('admin.searchPaymentsPlaceholder')"
              />
              <button
                v-if="searchQuery"
                @click="searchQuery = ''"
                class="absolute inset-y-0 right-0 pr-3 flex items-center"
              >
                <svg class="h-5 w-5 text-gray-400 hover:text-gray-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>
        
        <div v-if="loading" class="text-center py-8">
          <svg class="animate-spin h-8 w-8 mx-auto text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p class="mt-2 text-sm text-gray-500">{{ $t('admin.loadingPayments') }}</p>
        </div>
        
        <div v-else-if="filteredPayments.length === 0" class="text-center py-8">
          <svg class="mx-auto h-10 w-10 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p v-if="debouncedSearchQuery" class="mt-2 text-sm text-gray-500">{{ $t('admin.noPaymentsFoundForSearch', { query: debouncedSearchQuery }) }}</p>
          <p v-else class="mt-2 text-sm text-gray-500">{{ $t('admin.noPaymentsFound') }}</p>
        </div>
        
        <ul v-else role="list" class="divide-y divide-gray-200">
          <li v-for="payment in filteredPayments" :key="payment.id" class="px-4 py-4 sm:px-6 hover:bg-gray-50">
            <div class="flex items-center gap-4">
              <!-- Icon -->
              <div class="flex-shrink-0 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-gray-200 flex items-center justify-center">
                <svg class="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              
              <!-- Student Info Column (fixed width to align status) -->
              <div class="flex-shrink-0 w-48 sm:w-56">
                <h4 class="text-base sm:text-lg font-medium text-indigo-600 truncate">{{ payment.studentName }}</h4>
                <!-- Status below name -->
                <p class="mt-1 flex items-center text-sm text-green-600">
                  <svg class="h-4 w-4 mr-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                  </svg>
                  {{ $t('admin.paid') }}
                </p>
                <p class="text-sm text-gray-500 mt-1">{{ formatDate(payment.paymentDate) }}</p>
              </div>
              
              <!-- Amount & Delete -->
              <div class="flex-shrink-0 ml-auto flex items-center gap-3">
                <span class="px-3 py-1 inline-flex text-sm leading-4 font-medium rounded-md bg-green-50 text-green-700">
                  {{ currency }} {{ formatCurrency(payment.finalAmount || payment.amount) }}
                </span>
                <button
                  @click="confirmDeletePayment(payment)"
                  :disabled="deletingPaymentId === payment.id"
                  class="inline-flex items-center p-1.5 border border-transparent text-xs font-medium rounded text-red-600 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                  :title="$t('common.delete')"
                >
                  <svg v-if="deletingPaymentId === payment.id" class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <svg v-else class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          </li>
        </ul>
      </div>

      <!-- Students Without Payments Section -->
      <div v-if="showStudentsWithoutPayments" class="mt-6 bg-white shadow overflow-hidden sm:rounded-lg">
        <div class="px-4 py-4 sm:px-6 sm:py-5">
          <h3 class="text-base sm:text-lg font-medium text-gray-900">{{ $t('admin.studentsWithoutPayment') }}</h3>
          <p class="mt-1 max-w-2xl text-sm text-gray-500">
            {{ $t('admin.studentsWithoutPaymentDesc') }}
          </p>
        </div>
        
        <div v-if="studentsWithoutPayments.length === 0" class="text-center py-8">
          <svg class="mx-auto h-10 w-10 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p class="mt-2 text-sm text-gray-500">{{ $t('admin.allStudentsPaid') }}</p>
        </div>
        
        <ul v-else role="list" class="divide-y divide-gray-200">
          <li v-for="student in studentsWithoutPayments" :key="student.id" class="px-4 py-4 sm:px-6 hover:bg-gray-50">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0 flex-1">
                <div class="flex items-center">
                  <div class="flex-shrink-0 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-gray-200 flex items-center justify-center">
                    <svg class="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div class="ml-3 sm:ml-4">
                    <h4 class="text-base sm:text-lg font-medium text-gray-900">{{ student.studentName }}</h4>
                    <p class="text-sm text-gray-500">{{ student.planTitle }}</p>
                    <div class="mt-2 sm:flex sm:justify-between">
                      <div class="sm:flex">
                        <p class="flex items-center text-sm text-gray-700">
                          <span class="mr-2">{{ $t('admin.expectedAmount') }}:</span>
                            <span class="font-medium">{{ currency }} {{ formatCurrency(student.expectedAmount || 0) }}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="mt-4 sm:mt-0 sm:ml-4">
                <router-link 
                  :to="{name: 'PaymentRegistration', query: { studentId: student.id }}" 
                  class="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  {{ $t('admin.registerPayment') }}
                </router-link>
              </div>
            </div>
          </li>
        </ul>
      </div>
    </main>

    <!-- Delete Payment Confirmation Modal -->
    <div v-if="showDeleteModal" class="fixed z-50 inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div class="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div class="fixed inset-0 bg-black/50 transition-opacity" @click="cancelDelete"></div>
        <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
        <div class="relative inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div class="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div class="sm:flex sm:items-start">
              <div class="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
                <svg class="h-6 w-6 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div class="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                <h3 class="text-lg leading-6 font-medium text-gray-900" id="modal-title">{{ $t('admin.confirmDeletePayment') }}</h3>
                <div class="mt-2">
                  <p class="text-sm text-gray-500">
                    {{ $t('admin.confirmDeletePaymentMessage', { student: paymentToDelete?.studentName, amount: `${currency} ${formatCurrency(paymentToDelete?.finalAmount || paymentToDelete?.amount || 0)}` }) }}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div class="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
            <button
              type="button"
              @click="executeDeletePayment"
              :disabled="deletingPaymentId !== null"
              class="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
            >
              <svg v-if="deletingPaymentId !== null" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {{ $t('common.confirm') }}
            </button>
            <button
              type="button"
              @click="cancelDelete"
              :disabled="deletingPaymentId !== null"
              class="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
            >
              {{ $t('common.cancel') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../../stores/auth';
import { usePaymentsStore } from '../../stores/payments';
import PaymentChart from '../../components/admin/PaymentChart.vue';
import Breadcrumb from '@/components/Breadcrumb.vue';
import PaymentNav from '@/components/admin/PaymentNav.vue';
import { useCompanyCurrency } from '@/composables/useCompanyCurrency';
import { useToast } from '@/composables/useToast';

const { t } = useI18n();
const { currency, formatCurrency, currencyLocale } = useCompanyCurrency();
const { showSuccess } = useToast();

const router = useRouter();
const authStore = useAuthStore();
const paymentsStore = usePaymentsStore();
const route = useRoute();

// Add breadcrumb items
const breadcrumbItems = computed(() => {
  const path = route.path;
  const segments = path.split('/').filter(Boolean);
  
  return segments.map((segment, index) => {
    let path = '/' + segments.slice(0, index + 1).join('/');
    let name = segment.charAt(0).toUpperCase() + segment.slice(1);
    
    // Special handling for specific segments
    if (segment === 'payments') {
      name = t('admin.payments');
      path = '/admin';
    } else if (segment === 'monthly') {
      name = t('admin.monthly');
    }
    
    return { name, path };
  });
});

// Month selection - using i18n
const months = computed(() => [
  t('common.months.january'),
  t('common.months.february'),
  t('common.months.march'),
  t('common.months.april'),
  t('common.months.may'),
  t('common.months.june'),
  t('common.months.july'),
  t('common.months.august'),
  t('common.months.september'),
  t('common.months.october'),
  t('common.months.november'),
  t('common.months.december')
]);
const isMonthSelectorOpen = ref(false);
const selectedMonth = ref(new Date().getMonth());
const selectedYear = ref(new Date().getFullYear());

const currentMonthYear = computed(() => {
  return `${months.value[selectedMonth.value]} ${selectedYear.value}`;
});

// Filter state
const activeFilter = ref('all');

// Search state
const searchQuery = ref('');
const debouncedSearchQuery = ref('');

// Simple debounce function
let debounceTimer = null;
const updateDebouncedSearch = () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debouncedSearchQuery.value = searchQuery.value;
  }, 300);
};

watch(searchQuery, () => {
  updateDebouncedSearch();
});

// Data
const allPayments = ref([]);
const allStudents = ref([]);
const expectedPayments = ref([]); // Used to track which students should have paid this month
const loading = ref(true); // Add loading state
const deletingPaymentId = ref(null);

// Fetch data
const fetchData = async () => {
  loading.value = true; // Set loading to true when starting to fetch
  try {
    // Get students
    const students = await authStore.getUsersByCompany('student');
    allStudents.value = students.filter(student => student.isActive !== false);
    
    // Get all plans
    const plans = await authStore.getPlans();
    const plansMap = {};
    plans.forEach(plan => {
      plansMap[plan.id] = plan;
    });
    
    // Attach plan information to students
    const studentsWithPlans = allStudents.value.map(student => {
      if (student.planId && plansMap[student.planId]) {
        const plan = plansMap[student.planId];
        return {
          ...student,
          planTitle: plan.title || t('admin.planNotFound'),
          planPrice: plan.onDemand ? 0 : (plan.price || 0),
          onDemand: plan.onDemand === true,
          studentName: student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim() || t('admin.studentWithoutName')
        };
      }
      return {
        ...student,
        planTitle: t('admin.noPlan'),
        planPrice: 0,
        onDemand: false,
        studentName: student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim() || t('admin.studentWithoutName')
      };
    });
    
    allStudents.value = studentsWithPlans;
    
    // Get payments
    const payments = await paymentsStore.fetchStudentPayments();
    
    // Filter payments for the selected month/year
    const filteredPayments = payments.filter(payment => {
      // Skip payments without a date
      if (!payment.paymentDate) {
        return false;
      }
      
      const paymentDate = new Date(payment.paymentDate);
      
      // For regular monthly payments
      if (!payment.period || payment.period === 'month') {
        return paymentDate.getMonth() === selectedMonth.value && 
               paymentDate.getFullYear() === selectedYear.value;
      }
      
      // For quarterly (3 months) payments
      if (payment.period === 'quarter') {
        // Check if the selected month falls within the 3-month period
        const paymentMonth = paymentDate.getMonth();
        const paymentYear = paymentDate.getFullYear();
        
        for (let i = 0; i < 3; i++) {
          const month = (paymentMonth + i) % 12;
          const year = paymentYear + Math.floor((paymentMonth + i) / 12);
          
          if (month === selectedMonth.value && year === selectedYear.value) {
            return true;
          }
        }
      }
      
      // For semi-annual (6 months) payments
      if (payment.period === 'semiannual') {
        // Check if the selected month falls within the 6-month period
        const paymentMonth = paymentDate.getMonth();
        const paymentYear = paymentDate.getFullYear();
        
        for (let i = 0; i < 6; i++) {
          const month = (paymentMonth + i) % 12;
          const year = paymentYear + Math.floor((paymentMonth + i) / 12);
          
          if (month === selectedMonth.value && year === selectedYear.value) {
            return true;
          }
        }
      }
      
      // For annual (12 months) payments
      if (payment.period === 'annual') {
        // Check if the selected month falls within the 12-month period
        const paymentMonth = paymentDate.getMonth();
        const paymentYear = paymentDate.getFullYear();
        
        for (let i = 0; i < 12; i++) {
          const month = (paymentMonth + i) % 12;
          const year = paymentYear + Math.floor((paymentMonth + i) / 12);
          
          if (month === selectedMonth.value && year === selectedYear.value) {
            return true;
          }
        }
      }
      
      return false;
    });
    
    // Create a map of student IDs to student objects for quick lookup
    const studentsMap = {};
    allStudents.value.forEach(student => {
      studentsMap[student.id] = student;
    });
    
    // Add student information to payments
    allPayments.value = filteredPayments.map(payment => {
      const student = studentsMap[payment.studentId];
      return {
        ...payment,
        status: 'paid', // Force status to be paid
        studentName: student
          ? student.studentName
          : (payment.studentName || t('admin.studentId', { id: payment.studentId?.substring(0, 6) })),
        planTitle: student
          ? student.planTitle
          : (payment.experimental ? t('professor.experimentalClass') : t('admin.planNotFound'))
      };
    });
    
    // Set up expected payments for the current month
    calculateExpectedPayments();
    
  } catch (error) {
    console.error('Error fetching data:', error);
  } finally {
    loading.value = false; // Set loading to false when done
  }
};

// Calculate expected payments for all students
const calculateExpectedPayments = () => {
  expectedPayments.value = allStudents.value.filter(student => !student.onDemand).map(student => ({
    studentId: student.id,
    studentName: student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim(),
    planTitle: student.planTitle || t('admin.noPlan'),
    expectedAmount: student.planPrice || 0,
    status: 'pending'
  }));
};

// Calculate total paid function (more reliable than computed)
const calculateTotalPaid = () => {
  let total = 0;
  
  if (!allPayments.value || allPayments.value.length === 0) {
    return formatCurrency(0);
  }
  
  // Manually sum all payment amounts
  for (const payment of allPayments.value) {
    // Make sure we have actual numbers
    const amount = parseFloat(payment.finalAmount || payment.amount || 0);
    if (!isNaN(amount)) {
      total += amount;
    }
  }
  
  return formatCurrency(total);
};

// Calculate pending payments
const calculateTotalPending = () => {
  // We only calculate expected amounts for students who don't have any payment record
  let total = 0;
  
  for (const student of studentsWithoutPayments.value) {
    const amount = parseFloat(student.planPrice || 0);
    if (!isNaN(amount)) {
      total += amount;
    }
  }
  
  return formatCurrency(total);
};

// Calculate total projected revenue for the month
const calculateTotalProjection = () => {
  let paid = 0;
  if (allPayments.value && allPayments.value.length > 0) {
    for (const payment of allPayments.value) {
      const amount = parseFloat(payment.finalAmount || payment.amount || 0);
      if (!isNaN(amount)) {
        paid += amount;
      }
    }
  }
  
  let pending = 0;
  for (const student of studentsWithoutPayments.value) {
    const amount = parseFloat(student.planPrice || 0);
    if (!isNaN(amount)) {
      pending += amount;
    }
  }
  
  return formatCurrency(paid + pending);
};

// Sort payments alphabetically by student name
const sortedPayments = computed(() => {
  return [...allPayments.value].sort((a, b) => {
    const nameA = (a.studentName || '').toLowerCase();
    const nameB = (b.studentName || '').toLowerCase();
    return nameA.localeCompare(nameB);
  });
});

// Filter payments based on active filter and search query
const filteredPayments = computed(() => {
  let filtered = [];
  
  if (activeFilter.value === 'all' || activeFilter.value === 'withStudents') {
    filtered = sortedPayments.value;
  } else {
    filtered = [];
  }
  
  // Apply search filter
  if (debouncedSearchQuery.value) {
    const query = debouncedSearchQuery.value.toLowerCase();
    filtered = filtered.filter(payment =>
      (payment.studentName && payment.studentName.toLowerCase().includes(query)) ||
      (payment.description && payment.description.toLowerCase().includes(query)) ||
      (payment.planTitle && payment.planTitle.toLowerCase().includes(query))
    );
  }
  
  return filtered;
});

// Compute students who haven't made a payment this month
const studentsWithoutPayments = computed(() => {
  const studentsWithPayments = new Set(allPayments.value.map(payment => payment.studentId));

  return allStudents.value.filter(student =>
    !student.onDemand &&
    !studentsWithPayments.has(student.id) &&
    student.planPrice > 0
  ).map(student => ({
    ...student,
    expectedAmount: student.planPrice || 0
  })).sort((a, b) => (a.studentName || '').localeCompare(b.studentName || ''));
});

// Determine if we should show the students without payments section
const showStudentsWithoutPayments = computed(() => {
  return activeFilter.value === 'all' || activeFilter.value === 'withoutStudents';
});

// Toggle month selector dropdown
const toggleMonthSelector = () => {
  isMonthSelectorOpen.value = !isMonthSelectorOpen.value;
};

// Handle clicks outside of month selector dropdown
const handleClickOutside = (event) => {
  const monthSelectorEl = document.getElementById('monthSelector');
  // Don't close if we're clicking on the selector itself
  if (event.target.closest('#monthSelector')) {
    return;
  }
  // Close if dropdown is open and clicking outside
  if (isMonthSelectorOpen.value) {
    isMonthSelectorOpen.value = false;
  }
};

// Change month handler
const selectMonth = (monthIndex) => {
  selectedMonth.value = monthIndex;
  isMonthSelectorOpen.value = false;
  fetchData();
};

// Utility function to get a human-readable payment period text
const getPaymentPeriodText = (payment) => {
  if (!payment.period || payment.period === 'month') {
    return t('admin.periodMonthly');
  } else if (payment.period === 'quarter') {
    return t('admin.periodQuarterly');
  } else if (payment.period === 'semiannual') {
    return t('admin.periodSemiannual');
  } else if (payment.period === 'annual') {
    return t('admin.periodAnnual');
  }
  return payment.period;
};

// Format date
const formatDate = (dateString) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat(currencyLocale.value, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
};

// Delete payment with confirmation
const showDeleteModal = ref(false);
const paymentToDelete = ref(null);

const confirmDeletePayment = (payment) => {
  paymentToDelete.value = payment;
  showDeleteModal.value = true;
};

const cancelDelete = () => {
  showDeleteModal.value = false;
  paymentToDelete.value = null;
};

const executeDeletePayment = async () => {
  if (!paymentToDelete.value) return;
  deletingPaymentId.value = paymentToDelete.value.id;
  try {
    await paymentsStore.deleteStudentPayment(paymentToDelete.value.id);
    allPayments.value = allPayments.value.filter(p => p.id !== paymentToDelete.value.id);
    showDeleteModal.value = false;
    showSuccess(t('admin.paymentDeletedSuccess'));
    paymentToDelete.value = null;
  } catch (err) {
    console.error('Error deleting payment:', err);
  } finally {
    deletingPaymentId.value = null;
  }
};

// Initialize
onMounted(async () => {
  if (!authStore.isAdmin) {
    router.push('/login');
    return;
  }
  
  await fetchData();
  
  // Add click outside handler
  document.addEventListener('click', handleClickOutside);
});

// Clean up event listener and debounce timer
onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
});
</script>
