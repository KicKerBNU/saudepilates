import { defineStore } from 'pinia';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDocs,
  query,
  where,
  Timestamp
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuthStore } from './auth';
import {
  isOnDemandPlan,
  resolvePrimaryPlanId
} from '../utils/studentPlans';

export const useStudentPlansStore = defineStore('studentPlans', {
  state: () => ({
    byStudentId: {},
    loading: false,
    error: null
  }),

  actions: {
    async fetchByStudent(studentId) {
      const authStore = useAuthStore();
      const companyId = authStore.companyId || authStore.userProfile?.companyId;
      if (!studentId || !companyId) return [];

      const snapshot = await getDocs(query(
        collection(db, 'studentPlans'),
        where('companyId', '==', companyId),
        where('studentId', '==', studentId)
      ));

      const enrollments = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      this.byStudentId[studentId] = enrollments;
      return enrollments;
    },

    async fetchActiveByCompany() {
      const authStore = useAuthStore();
      const companyId = authStore.companyId || authStore.userProfile?.companyId;
      if (!companyId) return [];

      this.loading = true;
      this.error = null;
      try {
        const snapshot = await getDocs(query(
          collection(db, 'studentPlans'),
          where('companyId', '==', companyId),
          where('status', '==', 'active')
        ));
        const enrollments = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

        const grouped = {};
        for (const enrollment of enrollments) {
          if (!grouped[enrollment.studentId]) grouped[enrollment.studentId] = [];
          grouped[enrollment.studentId].push(enrollment);
        }
        this.byStudentId = { ...this.byStudentId, ...grouped };
        return enrollments;
      } catch (error) {
        console.error('Error fetching student plans:', error);
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },

    /**
     * Sync active enrollments for a student to match planIds.
     * Ends removed enrollments; creates missing ones; sets isPrimary.
     * Returns { primaryPlanId }.
     */
    async setStudentPlans(studentId, planIds, { plansById = {}, primaryPlanId = null } = {}) {
      const authStore = useAuthStore();
      const companyId = authStore.companyId || authStore.userProfile?.companyId;
      if (!authStore.isAdmin && !authStore.isReception) {
        throw new Error('Only admins or reception can manage student plans');
      }
      if (!companyId) throw new Error('Company is required');
      if (!studentId) throw new Error('Student is required');

      const uniquePlanIds = [...new Set((planIds || []).filter(Boolean))];

      // Enforce max 1 monthly
      const monthlyIds = uniquePlanIds.filter((id) => !isOnDemandPlan(plansById[id]));
      if (monthlyIds.length > 1) {
        throw new Error('Only one monthly plan is allowed');
      }

      const resolvedPrimary = primaryPlanId && uniquePlanIds.includes(primaryPlanId)
        ? primaryPlanId
        : resolvePrimaryPlanId(uniquePlanIds, plansById);

      const existing = await this.fetchByStudent(studentId);
      const active = existing.filter((e) => e.status === 'active');
      const activeByPlanId = new Map(active.map((e) => [e.planId, e]));
      const desired = new Set(uniquePlanIds);
      const now = Timestamp.now();

      // End enrollments no longer desired
      await Promise.all(
        active
          .filter((e) => !desired.has(e.planId))
          .map((e) => updateDoc(doc(db, 'studentPlans', e.id), {
            status: 'ended',
            isPrimary: false,
            endedAt: now
          }))
      );

      // Create missing enrollments
      for (const planId of uniquePlanIds) {
        if (activeByPlanId.has(planId)) continue;
        await addDoc(collection(db, 'studentPlans'), {
          companyId,
          studentId,
          planId,
          status: 'active',
          isPrimary: planId === resolvedPrimary,
          startedAt: now,
          createdAt: now,
          createdBy: authStore.userId || null
        });
      }

      // Refresh and fix isPrimary flags on remaining active
      const refreshed = await this.fetchByStudent(studentId);
      const refreshedActive = refreshed.filter((e) => e.status === 'active');
      await Promise.all(
        refreshedActive.map((e) => {
          const shouldPrimary = e.planId === resolvedPrimary;
          if (e.isPrimary === shouldPrimary) return Promise.resolve();
          return updateDoc(doc(db, 'studentPlans', e.id), { isPrimary: shouldPrimary });
        })
      );

      this.byStudentId[studentId] = await this.fetchByStudent(studentId);
      return { primaryPlanId: resolvedPrimary };
    }
  }
});
