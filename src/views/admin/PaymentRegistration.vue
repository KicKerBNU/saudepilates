<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto py-4 px-4 sm:py-6 sm:px-6 lg:px-8">
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">Registrar Pagamento</h1>
      </div>
    </header>
    
    <main class="max-w-7xl mx-auto py-4 px-4 sm:py-6 sm:px-6 lg:px-8">
      <!-- Breadcrumb -->
      <div class="mb-4 sm:mb-6">
        <Breadcrumb :items="breadcrumbItems" />
      </div>

      <!-- Payment Sub-Navigation -->
      <PaymentNav v-if="!authStore.isReception" />
      
      <div class="bg-white shadow overflow-hidden sm:rounded-lg">
        <div class="px-4 py-4 sm:p-6">
          <!-- Payment Registration Form -->
          <form @submit.prevent="registerPayment" class="space-y-6">
            <div class="space-y-6">
              <!-- Student Selection -->
              <div>
                <label for="student" class="block text-sm font-medium text-gray-700">Aluno *</label>
                <div class="mt-1">
                  <select
                    id="student"
                    v-model="selectedStudentId"
                    @change="loadStudentDetails"
                    class="block w-full rounded-md border border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm pl-4 pr-12 py-3 appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22%236b7280%22%3E%3Cpath%20fill-rule%3D%22evenodd%22%20d%3D%22M5.293%207.293a1%201%200%20011.414%200L10%2010.586l3.293-3.293a1%201%200%20111.414%201.414l-4%204a1%201%200%2001-1.414%200l-4-4a1%201%200%20010-1.414z%22%20clip-rule%3D%22evenodd%22%2F%3E%3C%2Fsvg%3E')] bg-[length:1.25rem_1.25rem] bg-[right_0.75rem_center] bg-no-repeat"
                    required
                    :disabled="loading"
                  >
                    <option value="">Selecione um aluno</option>
                    <option v-for="student in availableStudents" :key="student.id" :value="student.id">
                      {{ student.name || `${student.firstName} ${student.lastName}` }}
                    </option>
                  </select>
                </div>
              </div>

              <!-- Student Details (shown once a student is selected) -->
              <div v-if="selectedStudent" class="bg-gray-50 p-4 rounded-lg">
                <h3 class="text-lg font-medium text-gray-900 mb-3">Detalhes do Aluno</h3>
                
                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p class="text-sm font-medium text-gray-500">Nome completo</p>
                    <p class="mt-1 text-sm text-gray-900">{{ selectedStudent.name || `${selectedStudent.firstName || ''} ${selectedStudent.lastName || ''}`.trim() }}</p>
                  </div>
                  
                  <div>
                    <p class="text-sm font-medium text-gray-500">Email</p>
                    <p class="mt-1 text-sm text-gray-900">{{ selectedStudent.email }}</p>
                  </div>
                  
                  <div>
                    <p class="text-sm font-medium text-gray-500">{{ $t('admin.studentPlansLabel') }}</p>
                    <div data-testid="student-plans" class="mt-1 text-sm text-gray-900 space-y-1">
                      <p v-if="selectedMonthlyPlan">
                        {{ $t('admin.monthlyPlanShort') }}: {{ selectedMonthlyPlan.title }}
                        ({{ currency }} {{ formatCurrency(selectedMonthlyPlan.price) }}/{{ $t('admin.month') }})
                      </p>
                      <p v-for="plan in selectedOnDemandPlans" :key="plan.id">
                        {{ $t('admin.onDemand') }}: {{ plan.title }}
                        ({{ currency }} {{ formatCurrency(plan.price) }}/{{ $t('admin.perClass') }})
                      </p>
                      <p v-if="!selectedMonthlyPlan && !selectedOnDemandPlans.length" class="text-yellow-600">Sem plano definido</p>
                    </div>
                  </div>
                  
                  <div>
                    <p class="text-sm font-medium text-gray-500">Professor</p>
                    <p class="mt-1 text-sm text-gray-900">
                      <span v-if="hasOnDemandPlans && !hasMonthlyPlan">{{ $t('admin.professorChosenPerClass') }}</span>
                      <span v-else-if="professorName">{{ professorName }}</span>
                      <span v-else-if="hasOnDemandPlans">{{ $t('admin.professorChosenPerClass') }}</span>
                      <span v-else class="text-yellow-600">Sem professor designado</span>
                    </p>
                  </div>
                </div>
              </div>

              <div v-if="hasOnDemandPlans" data-testid="unpaid-classes" class="border border-gray-200 rounded-lg p-4 sm:p-6">
                <h3 class="text-base sm:text-lg font-medium text-gray-900 mb-4">{{ $t('admin.unpaidClasses') }}</h3>
                <p v-if="loadingUnpaidClasses" class="text-sm text-gray-500">{{ $t('common.loading') }}</p>
                <p v-else-if="unpaidClasses.length === 0" class="text-sm text-gray-500">{{ $t('admin.noUnpaidClasses') }}</p>
                <ul v-else class="divide-y divide-gray-200">
                  <li v-for="classItem in unpaidClasses" :key="classItem.id" class="py-3 flex items-center justify-between gap-3">
                    <div class="min-w-0">
                      <p class="text-sm font-medium text-gray-900">{{ formatClassDate(classItem.date) }} <span v-if="classItem.startTime" class="text-gray-500">· {{ classItem.startTime }}</span></p>
                      <p class="text-sm text-gray-500">{{ classItem.planTitle ? `${classItem.planTitle} · ` : '' }}{{ classItem.professorName }}</p>
                    </div>
                    <div class="flex items-center gap-3">
                      <span class="text-sm font-medium text-gray-900">{{ currency }} {{ formatCurrency(classItem.price) }}</span>
                      <button
                        type="button"
                        data-testid="mark-class-paid"
                        @click="markClassPaid(classItem)"
                        :disabled="payingClassId === classItem.id || classItem.price <= 0"
                        class="inline-flex items-center rounded-md border border-transparent bg-indigo-600 px-3 py-2 text-xs font-medium text-white shadow-sm hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed"
                      >
                        {{ payingClassId === classItem.id ? $t('common.loading') : $t('admin.markAsPaid') }}
                      </button>
                    </div>
                  </li>
                </ul>
              </div>

              <div v-if="hasOnDemandPlans" class="border border-gray-200 rounded-lg p-4 sm:p-6">
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                  <h3 class="text-base sm:text-lg font-medium text-gray-900">{{ $t('admin.paymentHistory') }}</h3>
                  <p class="text-sm font-medium text-gray-700">
                    {{ $t('admin.amountPaid') }}: {{ currency }} {{ formatCurrency(paymentHistoryTotal) }}
                  </p>
                </div>
                <p v-if="loadingUnpaidClasses" class="text-sm text-gray-500">{{ $t('common.loading') }}</p>
                <p v-else-if="paymentHistory.length === 0" class="text-sm text-gray-500">{{ $t('admin.noPaymentHistory') }}</p>
                <ul v-else class="divide-y divide-gray-200 max-h-80 overflow-y-auto">
                  <li v-for="payment in paymentHistory" :key="payment.id" class="py-3 flex items-center justify-between gap-3">
                    <div class="min-w-0">
                      <p class="text-sm font-medium text-gray-900">{{ formatClassDate(payment.date) }}</p>
                      <p class="text-sm text-gray-500">{{ payment.professorName }}</p>
                    </div>
                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-md text-sm font-medium bg-green-50 text-green-700">
                      {{ currency }} {{ formatCurrency(payment.amount) }}
                    </span>
                  </li>
                </ul>
              </div>

              <!-- Payment Details Section (monthly) -->
              <div
                v-if="hasMonthlyPlan && selectedMonthlyPlan"
                data-testid="monthly-payment-details"
                class="border border-gray-200 rounded-lg p-4 sm:p-6"
              >
                <h3 class="text-base sm:text-lg font-medium text-gray-900 mb-4">Detalhes do Pagamento</h3>
                
                <div class="space-y-4">
                  <!-- Payment Reference Period -->
                  <div>
                    <label for="paymentDate" class="block text-sm font-medium text-gray-700">Data de pagamento *</label>
                    <input
                      type="date"
                      id="paymentDate"
                      v-model="paymentData.paymentDate"
                      class="mt-1 block w-full rounded-md border border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-4 py-3"
                      required
                    />
                  </div>

                  <!-- Payment Period Selection -->
                  <div>
                    <label for="paymentPeriod" class="block text-sm font-medium text-gray-700">Período de pagamento *</label>
                    <select
                      id="paymentPeriod"
                      v-model="paymentData.periodMonths"
                      @change="calculatePaymentAmount"
                      class="mt-1 block w-full rounded-md border border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-4 py-3"
                      required
                    >
                      <option value="1">Mensal (1 mês)</option>
                      <option value="3">Trimestral (3 meses)</option>
                      <option value="6">Semestral (6 meses)</option>
                      <option value="12">Anual (12 meses)</option>
                    </select>
                  </div>

                  <!-- Payment Amount with Plan and Discount details -->
                  <div class="bg-gray-50 rounded-lg p-4 sm:p-6">
                    <div class="space-y-4">
                      <div class="flex justify-between items-center">
                        <span class="text-sm font-medium text-gray-700">{{ $t('admin.originalAmount') }}:</span>
                        <span data-testid="monthly-original-amount" class="text-sm font-medium text-gray-900">{{ currency }} {{ formatCurrency(originalAmount) }}</span>
                      </div>
                      
                      <div v-if="discount > 0" class="flex justify-between items-center">
                        <span class="text-sm font-medium text-gray-700">{{ $t('admin.discount') }} ({{ discount }}%):</span>
                        <span class="text-sm font-medium text-green-600">- {{ currency }} {{ formatCurrency(discountAmount) }}</span>
                      </div>
                      
                      <div class="flex justify-between items-center pt-2 border-t border-gray-200">
                        <span class="text-base font-semibold text-gray-900">{{ $t('admin.finalAmount') }}:</span>
                        <span class="text-base font-semibold text-indigo-600">{{ currency }} {{ formatCurrency(finalAmount) }}</span>
                      </div>
                    </div>
                  </div>

                  <!-- Notes -->
                  <div>
                    <label for="notes" class="block text-sm font-medium text-gray-700">Observações (opcional)</label>
                    <div class="mt-1">
                      <textarea
                        id="notes"
                        v-model="paymentData.notes"
                        rows="3"
                        class="block w-full rounded-md border border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-4 py-3"
                        placeholder="Adicione qualquer observação relevante sobre o pagamento..."
                      ></textarea>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Form Actions -->
            <div class="flex flex-col sm:flex-row sm:justify-end gap-3">
              <router-link
                :to="authStore.isReception ? '/reception' : '/admin'"
                class="w-full sm:w-auto inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Cancelar
              </router-link>
              <button
                v-if="hasMonthlyPlan"
                type="submit"
                :disabled="loading || !canSubmit"
                class="w-full sm:w-auto inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed"
              >
                <svg v-if="loading" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {{ loading ? 'Processando...' : 'Registrar Pagamento' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStudentsStore } from '../../stores/students';
import { useProfessorsStore } from '../../stores/professors';
import { usePaymentsStore } from '../../stores/payments';
import { useAuthStore } from '../../stores/auth';
import { useStudentPlansStore } from '../../stores/studentPlans';
import { collection, query, where, getDocs, getDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { firebaseTimestampToLocalDate } from '../../utils/dateUtils';
import {
  enrichStudentWithPlans,
  getStudentMonthlyPlan,
  getStudentOnDemandPlans,
  studentHasMonthlyPlan,
  studentHasOnDemandPlan
} from '../../utils/studentPlans';
import Breadcrumb from '@/components/Breadcrumb.vue';
import PaymentNav from '@/components/admin/PaymentNav.vue';
import { useCompanyCurrency } from '@/composables/useCompanyCurrency';
import { useToast } from '@/composables/useToast';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const studentsStore = useStudentsStore();
const professorsStore = useProfessorsStore();
const paymentsStore = usePaymentsStore();
const studentPlansStore = useStudentPlansStore();
const authStore = useAuthStore();
const { currency, formatCurrency } = useCompanyCurrency();
const { showSuccess } = useToast();

// State
const loading = ref(false);
const students = ref([]);
const companyPlans = ref([]);
const professors = ref([]);
const currentMonthPayments = ref([]);
const selectedStudentId = ref('');
const selectedStudent = ref(null);
const professorName = ref('');
const unpaidClasses = ref([]);
const paymentHistory = ref([]);
const loadingUnpaidClasses = ref(false);
const paymentHistoryTotal = computed(() => paymentHistory.value.reduce((total, payment) => {
  return total + (Number(payment.amount) || 0);
}, 0));
const payingClassId = ref(null);

const selectedMonthlyPlan = computed(() => getStudentMonthlyPlan(selectedStudent.value));
const selectedOnDemandPlans = computed(() => getStudentOnDemandPlans(selectedStudent.value));
const hasMonthlyPlan = computed(() => studentHasMonthlyPlan(selectedStudent.value));
const hasOnDemandPlans = computed(() => studentHasOnDemandPlan(selectedStudent.value));
// Legacy alias used nowhere after template update; keep for safety in scripts
const isOnDemandStudent = computed(() => hasOnDemandPlans.value && !hasMonthlyPlan.value);

// Payment data
const paymentData = ref({
  studentId: '',
  professorId: '',
  planId: '',
  paymentDate: new Date().toISOString().split('T')[0],
  periodMonths: 1,
  originalAmount: 0,
  discountPercent: 0,
  discountAmount: 0,
  finalAmount: 0,

  notes: ''
});

// Computed properties
const originalAmount = computed(() => {
  const plan = selectedMonthlyPlan.value;
  if (!plan) return 0;
  return (Number(plan.price) || 0) * paymentData.value.periodMonths;
});

const discount = computed(() => {
  const plan = selectedMonthlyPlan.value;
  if (!plan) return 0;
  
  // Get discount based on the payment period
  switch (parseInt(paymentData.value.periodMonths)) {
    case 3: return plan.discountQuarterly || 0;
    case 6: return plan.discountSemiannual || 0;
    case 12: return plan.discountAnnual || 0;
    default: return 0;
  }
});

const discountAmount = computed(() => {
  return (originalAmount.value * discount.value) / 100;
});

const finalAmount = computed(() => {
  return originalAmount.value - discountAmount.value;
});

const commissionPercent = computed(() => {
  if (!selectedStudent.value) return 0;
  
  // If we've explicitly set the commission during loading, use that
  if (selectedStudent.value.professorCommission !== undefined) {
    return selectedStudent.value.professorCommission;
  }
  
  // Otherwise, try to find it in the professor object
  if (selectedStudent.value.professor && selectedStudent.value.professor.commission) {
    return typeof selectedStudent.value.professor.commission === 'number' 
      ? selectedStudent.value.professor.commission 
      : parseFloat(selectedStudent.value.professor.commission) || 0;
  }
  
  // Last resort: try to find the professor in our local array
  if (selectedStudent.value.professorId) {
    const professor = professors.value.find(p => p.id === selectedStudent.value.professorId);
    return professor && professor.commission ? professor.commission : 0;
  }
  
  return 0;
});

const commissionAmount = computed(() => {
  // Calculate commission based on the FINAL amount (after discount)
  return (finalAmount.value * commissionPercent.value) / 100;
});

const canSubmit = computed(() => {
  return selectedStudent.value &&
         hasMonthlyPlan.value &&
         selectedMonthlyPlan.value &&
         paymentData.value.paymentDate &&
         finalAmount.value > 0;
});

const availableStudents = computed(() => {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const paidMonthlyStudentIds = new Set(
    currentMonthPayments.value
      .filter(p => {
        if (p.onDemand === true || p.experimental === true) return false;
        const d = new Date(p.paymentDate);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .map(p => p.studentId)
  );

  return students.value
    .filter((s) => {
      const hasOd = studentHasOnDemandPlan(s);
      const hasMonthly = studentHasMonthlyPlan(s);
      if (hasOd) return true;
      if (hasMonthly) return !paidMonthlyStudentIds.has(s.id);
      return false;
    })
    .sort((a, b) => {
      const nameA = (a.name || `${a.firstName || ''} ${a.lastName || ''}`).toLowerCase();
      const nameB = (b.name || `${b.firstName || ''} ${b.lastName || ''}`).toLowerCase();
      return nameA.localeCompare(nameB);
    });
});

// Methods
const fetchStudents = async () => {
  loading.value = true;
  try {
    // Get current admin's company ID from auth store
    const companyId = authStore.companyId;
    
    // Validate company ID - prevent loading students from other companies
    if (!companyId) {
      console.error('No company ID found for current user');
      students.value = [];
      return;
    }
    
    // Direct Firestore query to get student users filtered by company
    const studentsQuery = query(
      collection(db, 'users'),
      where('role', '==', 'student'),
      where('companyId', '==', companyId)
    );
    
    
    const snapshot = await getDocs(studentsQuery);
    
    
    const fetchedStudents = snapshot.docs.map((studentDoc) => {
      const data = studentDoc.data();
      return {
        id: studentDoc.id,
        ...data,
      };
    }).filter((student) => student.isActive !== false);

    const [plans, enrollments] = await Promise.all([
      authStore.getPlans(),
      studentPlansStore.fetchActiveByCompany().catch(() => [])
    ]);
    companyPlans.value = plans;
    const plansMap = Object.fromEntries(plans.map((plan) => [plan.id, plan]));
    const enrollmentsByStudent = {};
    for (const enrollment of enrollments) {
      if (!enrollmentsByStudent[enrollment.studentId]) {
        enrollmentsByStudent[enrollment.studentId] = [];
      }
      enrollmentsByStudent[enrollment.studentId].push(enrollment);
    }

    students.value = fetchedStudents.map((student) =>
      enrichStudentWithPlans(student, enrollmentsByStudent[student.id] || [], plansMap)
    );
  } catch (error) {
    console.error('Error in fetchStudents:', error);
    students.value = [];
  } finally {
    loading.value = false;
  }
};

const fetchProfessors = async () => {
  loading.value = true;
  try {
    // Get current admin's company ID from auth store
    const companyId = authStore.companyId;
    
    // Validate company ID
    if (!companyId) {
      console.error('No company ID found for current user');
      professors.value = [];
      return;
    }
    
    // Direct Firestore query to get professor users filtered by company
    const professorsQuery = query(
      collection(db, 'users'),
      where('role', '==', 'professor'),
      where('companyId', '==', companyId)
    );
    
    const snapshot = await getDocs(professorsQuery);
    
    // Map the documents to our data structure
    const fetchedProfessors = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
      };
    });
    
    
    professors.value = fetchedProfessors;
  } catch (error) {
    console.error('Error fetching professors:', error);
    professors.value = [];
  } finally {
    loading.value = false;
  }
};

const loadStudentDetails = async () => {
  if (!selectedStudentId.value) {
    selectedStudent.value = null;
    unpaidClasses.value = [];
    paymentHistory.value = [];
    return;
  }
  
  loading.value = true;
  try {
    // First try to find the student in our local array
    const localStudent = students.value.find(s => s.id === selectedStudentId.value);
    
    if (localStudent) {
      selectedStudent.value = localStudent;
      
      // Update payment data with student info
      paymentData.value.studentId = localStudent.id;
      paymentData.value.professorId = localStudent.professorId || '';
      paymentData.value.planId = getStudentMonthlyPlan(localStudent)?.id || localStudent.planId || '';
      
      // Get professor details if assigned
      if (localStudent.professorId) {
        const professor = professors.value.find(p => p.id === localStudent.professorId);
        if (professor) {
          professorName.value = professor.name || `${professor.firstName || ''} ${professor.lastName || ''}`.trim();
          selectedStudent.value.professor = professor;
          selectedStudent.value.professorCommission = typeof professor.commission === 'number' 
            ? professor.commission 
            : parseFloat(professor.commission) || 0;
        } else {
          professorName.value = 'Professor não encontrado';
          selectedStudent.value.professorCommission = 0;
        }
      } else {
        professorName.value = '';
        selectedStudent.value.professorCommission = 0;
      }
      
      // Calculate payment amount
      calculatePaymentAmount();
      await loadUnpaidClasses(selectedStudent.value);
      return;
    }
    
    // If student not found locally, fetch from Firestore
    const studentDoc = await getDoc(doc(db, 'users', selectedStudentId.value));
    if (!studentDoc.exists()) {
      console.error('Student not found');
      return;
    }
    
    const studentData = { id: studentDoc.id, ...studentDoc.data() };
    
    // If student has a plan, fetch the plan details
    if (studentData.planId) {
      const planDoc = await getDoc(doc(db, 'plans', studentData.planId));
      if (planDoc.exists()) {
        studentData.plan = { id: planDoc.id, ...planDoc.data() };
      }
    }
    
    selectedStudent.value = studentData;
    
    // Update payment data with student info
    paymentData.value.studentId = studentData.id;
    paymentData.value.professorId = studentData.professorId || '';
    paymentData.value.planId = getStudentMonthlyPlan(selectedStudent.value)?.id || studentData.planId || '';
    
    // Get professor details if assigned
    if (studentData.professorId) {
      const professorDoc = await getDoc(doc(db, 'users', studentData.professorId));
      if (professorDoc.exists()) {
        const professor = { id: professorDoc.id, ...professorDoc.data() };
        professorName.value = professor.name || `${professor.firstName || ''} ${professor.lastName || ''}`.trim();
        selectedStudent.value.professor = professor;
        selectedStudent.value.professorCommission = typeof professor.commission === 'number' 
          ? professor.commission 
          : parseFloat(professor.commission) || 0;
      } else {
        professorName.value = 'Professor não encontrado';
        selectedStudent.value.professorCommission = 0;
      }
    } else {
      professorName.value = '';
      selectedStudent.value.professorCommission = 0;
    }
    
    // Calculate payment amount
    calculatePaymentAmount();
    await loadUnpaidClasses(selectedStudent.value);
    
  } catch (error) {
    console.error('Error loading student details:', error);
  } finally {
    loading.value = false;
  }
};

const calculatePaymentAmount = () => {
  if (!selectedStudent.value || !selectedStudent.value.plan) return;
  
  // Update payment data calculations
  paymentData.value.originalAmount = originalAmount.value;
  paymentData.value.discountPercent = discount.value;
  paymentData.value.discountAmount = discountAmount.value;
  paymentData.value.finalAmount = finalAmount.value;
  paymentData.value.commissionPercent = commissionPercent.value;
  paymentData.value.commissionAmount = commissionAmount.value;
};

const getMonthRangeText = () => {
  const startDate = new Date(paymentData.value.paymentDate);
  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  
  let text = monthNames[startDate.getMonth()] + '/' + startDate.getFullYear();
  
  if (paymentData.value.periodMonths > 1) {
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + parseInt(paymentData.value.periodMonths) - 1);
    text += ' até ' + monthNames[endDate.getMonth()] + '/' + endDate.getFullYear();
  }
  
  return text;
};

const formatClassDate = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
};

const professorLabel = (professorId) => {
  const professor = professors.value.find(item => item.id === professorId);
  if (!professor) return t('admin.professorNotAssigned');
  return professor.name || `${professor.firstName || ''} ${professor.lastName || ''}`.trim() || t('admin.professorNotAssigned');
};

const loadUnpaidClasses = async (student) => {
  unpaidClasses.value = [];
  paymentHistory.value = [];
  if (!student?.id || !studentHasOnDemandPlan(student)) return;

  loadingUnpaidClasses.value = true;
  try {
    const [classesSnapshot, paymentsSnapshot] = await Promise.all([
      getDocs(query(collection(db, 'scheduledClasses'), where('studentId', '==', student.id))),
      getDocs(query(
        collection(db, 'studentPayments'),
        where('companyId', '==', authStore.companyId),
        where('studentId', '==', student.id)
      ))
    ]);

    const paidClassIds = new Set(
      paymentsSnapshot.docs
        .map(paymentDoc => paymentDoc.data().scheduledClassId)
        .filter(Boolean)
    );

    const onDemandPlans = getStudentOnDemandPlans(student);
    const onDemandPlanIds = new Set(onDemandPlans.map((p) => p.id));
    const fallbackOdPlan = onDemandPlans[0] || (student.plan?.onDemand ? student.plan : null);
    const plansMap = Object.fromEntries(companyPlans.value.map((p) => [p.id, p]));

    unpaidClasses.value = classesSnapshot.docs
      .filter((classDoc) => {
        const data = classDoc.data();
        if (data.present !== true || paidClassIds.has(classDoc.id)) return false;
        // Prefer classes stamped with an on-demand plan; legacy classes without planId
        // still count when the student has OD enrollment.
        if (data.planId) {
          const plan = plansMap[data.planId];
          if (plan?.onDemand === true) return true;
          if (onDemandPlanIds.has(data.planId)) return true;
          return false;
        }
        return true;
      })
      .map((classDoc) => {
        const data = classDoc.data();
        const plan = (data.planId && plansMap[data.planId])
          || fallbackOdPlan
          || null;
        return {
          id: classDoc.id,
          date: firebaseTimestampToLocalDate(data.date),
          startTime: data.startTime || '',
          professorId: data.professorId || null,
          professorName: professorLabel(data.professorId),
          planId: plan?.id || data.planId || null,
          planTitle: plan?.title || '',
          price: Number(plan?.price) || 0
        };
      })
      .sort((a, b) => a.date - b.date);

    paymentHistory.value = paymentsSnapshot.docs
      .map((paymentDoc) => {
        const data = paymentDoc.data();
        if (data.onDemand !== true && !data.scheduledClassId) return null;
        const rawDate = data.paymentDate;
        const date = typeof rawDate?.toDate === 'function' ? rawDate.toDate() : new Date(rawDate);
        return {
          id: paymentDoc.id,
          date,
          amount: Number(data.finalAmount ?? data.amount) || 0,
          professorName: professorLabel(data.professorId)
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.date - a.date);
  } catch (error) {
    console.error('Error loading unpaid classes:', error);
    unpaidClasses.value = [];
    paymentHistory.value = [];
  } finally {
    loadingUnpaidClasses.value = false;
  }
};

const markClassPaid = async (classItem) => {
  if (!selectedStudent.value || payingClassId.value) return;
  payingClassId.value = classItem.id;
  try {
    const student = selectedStudent.value;
    await paymentsStore.markOnDemandClassPaid({
      classId: classItem.id,
      studentId: student.id,
      studentName: student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim(),
      professorId: classItem.professorId,
      price: classItem.price,
      classDate: classItem.date,
      planId: classItem.planId || null
    });
    await loadUnpaidClasses(student);
    showSuccess(t('admin.paymentRegisteredSuccess'));
  } catch (error) {
    console.error('Error marking class paid:', error);
    window.showErrorToast?.('Erro ao registrar pagamento: ' + error.message);
  } finally {
    payingClassId.value = null;
  }
};

const registerPayment = async () => {
  if (!hasMonthlyPlan.value || !canSubmit.value) return;
  
  loading.value = true;
  try {
    // Prepare payment data
    const monthlyPlanId = selectedMonthlyPlan.value?.id || paymentData.value.planId || null;
    const paymentToSave = {
      ...paymentData.value,
      planId: monthlyPlanId,
      paymentPeriod: getMonthRangeText()
    };
    
    // Register student payment
    const savedStudentPayment = await paymentsStore.addStudentPayment(paymentToSave);
    
    // Also create a professor payment record if there's a professor assigned
    if (selectedStudent.value.professorId && commissionAmount.value > 0) {
      const professorPayment = {
        professorId: selectedStudent.value.professorId,
        studentId: selectedStudent.value.id,
        studentPaymentId: savedStudentPayment.id,
        planId: monthlyPlanId,
        paymentDate: paymentData.value.paymentDate,
        amount: paymentData.value.commissionAmount,
        commissionPercent: paymentData.value.commissionPercent, // Store the commission percentage
        originalStudentPayment: paymentData.value.finalAmount,
        notes: `Comissão referente ao pagamento de ${paymentData.value.periodMonths} ${paymentData.value.periodMonths === 1 ? 'mês' : 'meses'} do aluno ${selectedStudent.value.name || `${selectedStudent.value.firstName} ${selectedStudent.value.lastName}`}`
      };
      
      await paymentsStore.addProfessorPayment(professorPayment);
    }
    
    showSuccess(t('admin.paymentRegisteredSuccess'));
    router.push({ path: authStore.isReception ? '/reception' : '/admin' });
  } catch (error) {
    console.error('Error registering payment:', error);
    window.showErrorToast?.('Erro ao registrar pagamento: ' + error.message);
  } finally {
    loading.value = false;
  }
};

// Add breadcrumb items
const breadcrumbItems = computed(() => {
  const segments = route.path.split('/').filter(Boolean);

  return segments.map((segment, index) => {
    let path = '/' + segments.slice(0, index + 1).join('/');
    let name = segment.charAt(0).toUpperCase() + segment.slice(1);

    if (segment === 'admin' && authStore.isReception) {
      name = t('admin.receptionDashboard');
      path = '/reception';
    } else if (segment === 'payments') {
      name = t('admin.payments');
      path = authStore.isReception ? '/reception' : '/admin';
    } else if (segment === 'new') {
      name = t('admin.newPayment');
    }

    return { name, path };
  });
});

// Lifecycle hooks
onMounted(async () => {
  try {
    // Check for studentId in URL query parameters first
    const studentId = router.currentRoute.value.query.studentId;
    
    // If we have a studentId, load that student's details immediately
    if (studentId) {
      selectedStudentId.value = studentId;
      await loadStudentDetails();
    }
    
    // Load students, professors, and current month payments in parallel
    await Promise.all([
      fetchStudents(),
      fetchProfessors(),
      paymentsStore.fetchStudentPayments().then(payments => {
        currentMonthPayments.value = payments;
      })
    ]);
    
  } catch (error) {
    console.error('Error during component initialization:', error);
  }
});
</script>
