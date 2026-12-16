import { createRouter, createWebHistory } from 'vue-router'
import Home from '../components/Home.vue'
import Pricing from '../components/Pricing.vue'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import Contact from '../views/Contact.vue'
import GuideView from '../views/GuideView.vue'
import QAView from '../views/QAView.vue'
import SystemInfo from '../views/SystemInfo.vue'
import InstallApp from '../views/InstallApp.vue'
import SuperAdminDashboard from '../views/super-admin/Dashboard.vue'
import SuperAdminUsage from '../views/super-admin/Usage.vue'
import SuperAdminOperators from '../views/super-admin/Operators.vue'
import AdminDashboard from '../views/admin/Dashboard.vue'
import ProfessorsManagement from '../views/admin/ProfessorsManagement.vue'
import StudentsManagement from '../views/admin/StudentsManagement.vue'
import ProfessorDashboard from '../views/professor/Dashboard.vue'
import ProfessorStudents from '../views/professor/Students.vue'
import ProfessorEarnings from '../views/professor/EarningsHistory.vue'
import ProfessorAttendanceControl from '../views/professor/AttendanceControl.vue'
import ProfessorEvolution from '../views/professor/Evolution.vue'
import ProfessorSchedule from '../views/professor/Schedule.vue'
import StudentDashboard from '../views/student/Dashboard.vue'
import PlansManagement from '../views/admin/PlansManagement.vue'
import PaymentRegistration from '../views/admin/PaymentRegistration.vue'
import MonthlyPayments from '../views/admin/MonthlyPayments.vue'
import SubscriptionPayment from '../views/admin/SubscriptionPayment.vue'
import PaymentVisualization from '../views/admin/PaymentVisualization.vue'
import ProfessorPayments from '../views/admin/ProfessorPayments.vue'
import CompanySettings from '../views/admin/CompanySettings.vue'
import AdminSchedule from '../views/admin/Schedule.vue'
import ReceptionDashboard from '../views/reception/Dashboard.vue'
import ReceptionManagement from '../views/admin/ReceptionManagement.vue'
import ProfessorMessages from '../views/professor/Messages.vue'
import Anamnesis from '../views/Anamnesis.vue'
import NotFound from '../views/NotFound.vue'
import PrivacyPolicy from '../views/PrivacyPolicy.vue'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/pricing',
    name: 'Pricing',
    component: Pricing
  },
  {
    path: '/login',
    name: 'Login',
    component: Login
  },
  {
    path: '/register',
    name: 'Register',
    component: Register
  },
  {
    path: '/contact',
    name: 'Contact',
    component: Contact
  },
  {
    path: '/guia',
    name: 'Guide',
    component: GuideView
  },
  {
    path: '/qa',
    name: 'QA',
    component: QAView,
    meta: { requiresAuth: true }
  },
  {
    path: '/sistema',
    name: 'SystemInfo',
    component: SystemInfo
  },
  {
    path: '/aplicativo',
    name: 'InstallApp',
    component: InstallApp
  },
  {
    path: '/privacy',
    name: 'PrivacyPolicy',
    component: PrivacyPolicy
  },
  {
    path: '/super-admin',
    name: 'SuperAdminDashboard',
    component: SuperAdminDashboard,
    meta: { requiresAuth: true, superAdmin: true }
  },
  {
    path: '/super-admin/usage',
    name: 'SuperAdminUsage',
    component: SuperAdminUsage,
    meta: { requiresAuth: true, superAdmin: true }
  },
  {
    path: '/super-admin/operators',
    name: 'SuperAdminOperators',
    component: SuperAdminOperators,
    meta: { requiresAuth: true, superAdmin: true }
  },
  {
    path: '/admin',
    name: 'AdminDashboard',
    component: AdminDashboard,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/professors',
    name: 'ProfessorsManagement',
    component: ProfessorsManagement,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/students',
    name: 'StudentsManagement',
    component: StudentsManagement,
    meta: { requiresAuth: true, roles: ['admin', 'reception'] }
  },
  {
    path: '/admin/plans',
    name: 'PlansManagement',
    component: PlansManagement,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/payments',
    redirect: '/admin'
  },
  {
    path: '/admin/payments/new',
    name: 'PaymentRegistration',
    component: PaymentRegistration,
    meta: { requiresAuth: true, roles: ['admin', 'reception'] }
  },
  {
    path: '/admin/payments/monthly',
    name: 'MonthlyPayments',
    component: MonthlyPayments,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/subscription',
    name: 'SubscriptionPayment',
    component: SubscriptionPayment,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/payments/visualization',
    name: 'PaymentVisualization',
    component: PaymentVisualization,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/payments/professors',
    name: 'ProfessorPayments',
    component: ProfessorPayments,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/settings',
    name: 'CompanySettings',
    component: CompanySettings,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/schedule',
    name: 'AdminSchedule',
    component: AdminSchedule,
    meta: { requiresAuth: true, roles: ['admin', 'reception'] }
  },
  {
    path: '/admin/anamnesis',
    name: 'AdminAnamnesis',
    component: Anamnesis,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/evolution',
    name: 'AdminEvolution',
    component: ProfessorEvolution,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/reception',
    name: 'ReceptionManagement',
    component: ReceptionManagement,
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/reception',
    name: 'ReceptionDashboard',
    component: ReceptionDashboard,
    meta: { requiresAuth: true, role: 'reception' }
  },
  {
    path: '/professor',
    name: 'ProfessorDashboard',
    component: ProfessorDashboard,
    meta: { requiresAuth: true, role: 'professor' }
  },
  {
    path: '/professor/students',
    name: 'ProfessorStudents',
    component: ProfessorStudents,
    meta: { requiresAuth: true, role: 'professor' }
  },
  {
    path: '/professor/earnings',
    name: 'ProfessorEarnings',
    component: ProfessorEarnings,
    meta: { requiresAuth: true, role: 'professor' }
  },
  {
    path: '/professor/attendance-control',
    name: 'ProfessorAttendanceControl',
    component: ProfessorAttendanceControl,
    meta: { requiresAuth: true, role: 'professor' }
  },
  {
    path: '/professor/evolution',
    name: 'ProfessorEvolution',
    component: ProfessorEvolution,
    meta: { requiresAuth: true, role: 'professor' }
  },
  {
    path: '/professor/schedule',
    name: 'ProfessorSchedule',
    component: ProfessorSchedule,
    meta: { requiresAuth: true, role: 'professor' }
  },
  {
    path: '/professor/messages',
    name: 'ProfessorMessages',
    component: ProfessorMessages,
    meta: { requiresAuth: true, role: 'professor' }
  },
  {
    path: '/professor/anamnesis',
    name: 'ProfessorAnamnesis',
    component: Anamnesis,
    meta: { requiresAuth: true, role: 'professor' }
  },
  {
    path: '/student',
    name: 'StudentDashboard',
    component: StudentDashboard,
    meta: { requiresAuth: true, role: 'student' }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: NotFound,
    meta: { requiresAuth: false }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Navigation guard for authenticated routes and role-based access
router.beforeEach(async (to, from, next) => {
  try {
    // Import and initialize the auth store
    const authModule = await import('../stores/auth');
    const authStore = authModule.useAuthStore();
    
    // Initialize the auth store if not already initialized
    // This ensures the Firebase auth listener is set up
    if (!authStore._initialized) {
      await authStore.init();
    }
    
    // Only check authentication for protected routes
    if (to.matched.some(record => record.meta.requiresAuth)) {
      // Check if the user is authenticated
      if (!authStore.isAuthenticated) {
        // Redirect to login
        next({ name: 'Login' });
        return;
      }
      
      if (to.meta.superAdmin) {
        if (!authStore.isSuperAdmin) {
          next({ name: 'Home' });
          return;
        }
        if (authStore.isProxying) {
          await authStore.exitCompany();
        }
        next();
        return;
      }

      const hasRole = (role) => {
        if (role === 'admin') return authStore.isAdmin;
        if (role === 'professor') return authStore.isProfessor;
        if (role === 'student') return authStore.isStudent;
        if (role === 'reception') return authStore.isReception;
        return false;
      };

      const allowedRoles = to.meta.roles || (to.meta.role ? [to.meta.role] : null);
      if (allowedRoles && !allowedRoles.some(hasRole)) {
        if (authStore.isSuperAdmin && !authStore.isProxying && allowedRoles.includes('admin')) {
          next({ name: 'SuperAdminDashboard' });
          return;
        }
        next({ name: 'Home' });
        return;
      }

      // Super admin must choose a company before using admin screens
      if (authStore.isSuperAdmin && !authStore.isProxying && to.path.startsWith('/admin')) {
        next({ name: 'SuperAdminDashboard' });
        return;
      }
      
      // Check subscription status for admin users (skip while super-admin is proxying)
      if (authStore.isAdmin && !authStore.isSuperAdmin && to.name !== 'SubscriptionPayment') {
        try {
          // Import subscription store
          const subscriptionModule = await import('../stores/subscription');
          const subscriptionStore = subscriptionModule.useSubscriptionStore();
          
          // Fetch subscription status
          await subscriptionStore.fetchSubscription();
          
          // If subscription is not valid, redirect to subscription payment page
          if (!subscriptionStore.isValid) {
            next({ name: 'SubscriptionPayment' });
            return;
          }
        } catch (error) {
          console.error('Subscription check error:', error);
        }
      }

      if (authStore.isReception && to.name !== 'ReceptionDashboard') {
        try {
          const subscriptionModule = await import('../stores/subscription');
          const subscriptionStore = subscriptionModule.useSubscriptionStore();
          await subscriptionStore.fetchSubscription();
          if (!subscriptionStore.isValid) {
            next({ name: 'ReceptionDashboard' });
            return;
          }
        } catch (error) {
          console.error('Subscription check error:', error);
        }
      }
    }
    
    // Continue navigation
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    next({ name: 'Home' });
  }
});

router.afterEach((to) => {
  import('../firebase/analytics').then(({ initFirebaseAnalytics, trackPageView }) => {
    initFirebaseAnalytics().then(() => {
      trackPageView(to.fullPath, to.meta?.title || to.name || to.path);
    });
  });
});

export default router
