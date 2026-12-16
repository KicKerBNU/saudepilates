import { defineStore } from 'pinia';
import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  getDoc, 
  query, 
  where,
  orderBy,
  Timestamp
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuthStore } from './auth';
import { firebaseTimestampToLocalDate } from '../utils/dateUtils';

let experimentalBackfillPromise = null;

function startExperimentalBackfill(store) {
  const authStore = useAuthStore();
  if (!authStore.isAdmin && !authStore.isProfessor && !authStore.isReception) {
    return Promise.resolve({ created: 0 });
  }
  if (!experimentalBackfillPromise) {
    experimentalBackfillPromise = store.backfillExperimentalClassPayments().catch((error) => {
      experimentalBackfillPromise = null;
      console.error('Error recording existing trial payments:', error);
      return { created: 0 };
    });
  }
  return experimentalBackfillPromise;
}

const toDate = (val) => {
  if (!val) return null;
  if (typeof val.toDate === 'function') return val.toDate();
  return new Date(val);
};

const isSameDay = (dateA, dateB) => {
  const a = toDate(dateA);
  const b = toDate(dateB);
  if (!a || !b || Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return false;
  return a.toDateString() === b.toDateString();
};

const getStudentPaymentAmount = (payment) => payment.finalAmount ?? payment.amount ?? 0;

const fetchCompanyStudentPayments = async (companyId) => {
  const paymentsQuery = query(
    collection(db, 'studentPayments'),
    where('companyId', '==', companyId)
  );
  const snapshot = await getDocs(paymentsQuery);

  return snapshot.docs.map(docSnap => ({
    id: docSnap.id,
    ...docSnap.data(),
    paymentDate: docSnap.data().paymentDate?.toDate?.()
      ? docSnap.data().paymentDate.toDate().toISOString()
      : docSnap.data().paymentDate
  }));
};

export const filterActiveProfessorPayments = (professorPayments, studentPayments) => {
  const available = [...studentPayments].sort((a, b) => {
    const aTime = toDate(a.createdAt)?.getTime() || toDate(a.paymentDate)?.getTime() || 0;
    const bTime = toDate(b.createdAt)?.getTime() || toDate(b.paymentDate)?.getTime() || 0;
    return aTime - bTime;
  });

  const sortedProfessorPayments = [...professorPayments].sort((a, b) => {
    const aTime = toDate(a.createdAt)?.getTime() || toDate(a.paymentDate)?.getTime() || 0;
    const bTime = toDate(b.createdAt)?.getTime() || toDate(b.paymentDate)?.getTime() || 0;
    return aTime - bTime;
  });

  const active = [];

  for (const professorPayment of sortedProfessorPayments) {
    let matchIdx = -1;

    if (professorPayment.studentPaymentId) {
      matchIdx = available.findIndex(studentPayment => studentPayment.id === professorPayment.studentPaymentId);
    } else {
      matchIdx = available.findIndex(studentPayment =>
        studentPayment.studentId === professorPayment.studentId &&
        isSameDay(studentPayment.paymentDate, professorPayment.paymentDate) &&
        getStudentPaymentAmount(studentPayment) === professorPayment.originalStudentPayment
      );
    }

    if (matchIdx >= 0) {
      active.push(professorPayment);
      available.splice(matchIdx, 1);
    }
  }

  return active;
};

export const usePaymentsStore = defineStore('payments', {
  state: () => ({
    studentPayments: [],
    professorPayments: [],
    professorPayouts: [],
    loading: false,
    error: null
  }),
  
  getters: {
    // Student payment getters
    studentPaymentsByMonth: (state) => (month, year) => {
      return state.studentPayments.filter(payment => {
        const paymentDate = new Date(payment.paymentDate);
        return paymentDate.getMonth() === month && paymentDate.getFullYear() === year;
      });
    },
    
    // Get payments for a specific student
    getStudentPayments: (state) => (studentId) => {
      return state.studentPayments.filter(payment => payment.studentId === studentId);
    },
    
    // Professor payment getters
    professorPaymentsByMonth: (state) => (month, year) => {
      return state.professorPayments.filter(payment => {
        const paymentDate = new Date(payment.paymentDate);
        return paymentDate.getMonth() === month && paymentDate.getFullYear() === year;
      });
    },
    
    // Get payments for a specific professor
    getProfessorPayments: (state) => (professorId) => {
      return state.professorPayments.filter(payment => payment.professorId === professorId);
    },
    
    // Get current month's earnings for a professor
    currentMonthEarnings: (state) => (professorId) => {
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      
      const payments = state.professorPayments.filter(payment => {
        const paymentDate = new Date(payment.paymentDate);
        return (
          payment.professorId === professorId &&
          paymentDate.getMonth() === currentMonth &&
          paymentDate.getFullYear() === currentYear
        );
      });
      
      return payments.reduce((total, payment) => total + payment.amount, 0);
    }
  },
  
  actions: {
    // Student Payment Actions
    async fetchStudentPayments(studentId = null) {
      this.loading = true;
      this.error = null;
      const authStore = useAuthStore();
      
      try {
        let paymentsQuery;
        
        // Always filter by companyId first
        if (!authStore.companyId) {
          return [];
        }

        await startExperimentalBackfill(this);

        if (studentId) {
          // Fetch payments for a specific student in this company
          paymentsQuery = query(
            collection(db, 'studentPayments'),
            where('companyId', '==', authStore.companyId),
            where('studentId', '==', studentId),
            orderBy('paymentDate', 'desc')
          );
        } else if (authStore.isAdmin || authStore.isReception) {
          paymentsQuery = query(
            collection(db, 'studentPayments'),
            where('companyId', '==', authStore.companyId),
            orderBy('paymentDate', 'desc')
          );
        } else if (authStore.isProfessor) {
          // Professor can only see payments for their students in their company
          paymentsQuery = query(
            collection(db, 'studentPayments'),
            where('companyId', '==', authStore.companyId),
            where('professorId', '==', authStore.userId),
            orderBy('paymentDate', 'desc')
          );
        } else if (authStore.isStudent) {
          // Students can only see their own payments within their company
          paymentsQuery = query(
            collection(db, 'studentPayments'),
            where('companyId', '==', authStore.companyId),
            where('studentId', '==', authStore.userId),
            orderBy('paymentDate', 'desc')
          );
        } else {
          return [];
        }
        
        const snapshot = await getDocs(paymentsQuery);
        this.studentPayments = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          paymentDate: doc.data().paymentDate.toDate().toISOString()
        }));
        
        return this.studentPayments;
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async addStudentPayment(paymentData) {
      this.loading = true;
      this.error = null;
      const authStore = useAuthStore();
      
      try {
        if (!authStore.isAdmin && !authStore.isReception) {
          throw new Error('Only admins can add payments');
        }
        
        // Add created timestamp and company ID
        const newPaymentData = {
          ...paymentData,
          companyId: authStore.companyId, // Ensure payment is associated with admin's company
          paymentDate: Timestamp.fromDate(new Date(paymentData.paymentDate || new Date())),
          createdAt: Timestamp.now(),
          createdBy: authStore.userId
        };
        
        // Validate company ID exists
        if (!newPaymentData.companyId) {
          throw new Error('Payment must be associated with a company');
        }
        
        const docRef = await addDoc(collection(db, 'studentPayments'), newPaymentData);
        
        // Add to local state
        const newPayment = {
          id: docRef.id,
          ...newPaymentData,
          paymentDate: newPaymentData.paymentDate.toDate().toISOString()
        };
        
        this.studentPayments.unshift(newPayment);
        
        return newPayment;
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async updateStudentPayment(paymentId, updatedData) {
      this.loading = true;
      this.error = null;
      const authStore = useAuthStore();
      
      try {
        // Only admins can update payments
        if (!authStore.isAdmin) {
          throw new Error('Only admins can update payments');
        }
        
        const paymentRef = doc(db, 'studentPayments', paymentId);
        
        // Handle date conversion if present
        const dataToUpdate = { ...updatedData };
        if (dataToUpdate.paymentDate) {
          dataToUpdate.paymentDate = Timestamp.fromDate(new Date(dataToUpdate.paymentDate));
        }
        
        await updateDoc(paymentRef, dataToUpdate);
        
        // Update in local state
        const index = this.studentPayments.findIndex(payment => payment.id === paymentId);
        if (index !== -1) {
          this.studentPayments[index] = {
            ...this.studentPayments[index],
            ...updatedData,
            paymentDate: dataToUpdate.paymentDate ? 
              dataToUpdate.paymentDate.toDate().toISOString() : 
              this.studentPayments[index].paymentDate
          };
        }
        
        return this.studentPayments[index];
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async deleteLinkedProfessorPayments(studentPayment) {
      const authStore = useAuthStore();

      if (!authStore.companyId || !studentPayment?.studentId) {
        return;
      }

      const linkedPaymentsQuery = query(
        collection(db, 'professorPayments'),
        where('companyId', '==', authStore.companyId),
        where('studentId', '==', studentPayment.studentId)
      );
      const snapshot = await getDocs(linkedPaymentsQuery);

      let candidates = snapshot.docs;

      const linkedByStudentPaymentId = candidates.filter(
        docSnap => docSnap.data().studentPaymentId === studentPayment.id
      );

      if (linkedByStudentPaymentId.length > 0) {
        candidates = linkedByStudentPaymentId;
      } else {
        const studentAmount = getStudentPaymentAmount(studentPayment);
        candidates = candidates.filter(docSnap => {
          const data = docSnap.data();
          if (data.studentPaymentId) return false;
          return isSameDay(data.paymentDate, studentPayment.paymentDate) &&
            data.originalStudentPayment === studentAmount;
        });
      }

      if (candidates.length === 0) {
        return;
      }

      const studentCreatedAt = toDate(studentPayment.createdAt)?.getTime() || 0;
      candidates.sort((a, b) => {
        const aTime = toDate(a.data().createdAt)?.getTime() || 0;
        const bTime = toDate(b.data().createdAt)?.getTime() || 0;
        return Math.abs(aTime - studentCreatedAt) - Math.abs(bTime - studentCreatedAt);
      });

      const linkedProfessorPaymentId = candidates[0].id;
      await deleteDoc(doc(db, 'professorPayments', linkedProfessorPaymentId));
      this.professorPayments = this.professorPayments.filter(
        payment => payment.id !== linkedProfessorPaymentId
      );
    },

    async deleteStudentPayment(paymentId) {
      this.loading = true;
      this.error = null;
      const authStore = useAuthStore();
      
      try {
        // Only admins can delete payments
        if (!authStore.isAdmin) {
          throw new Error('Only admins can delete payments');
        }

        const paymentRef = doc(db, 'studentPayments', paymentId);
        const paymentSnap = await getDoc(paymentRef);

        if (!paymentSnap.exists()) {
          throw new Error('Payment not found');
        }

        const studentPayment = {
          id: paymentSnap.id,
          ...paymentSnap.data()
        };

        await this.deleteLinkedProfessorPayments(studentPayment);
        await deleteDoc(paymentRef);
        
        // Remove from local state
        this.studentPayments = this.studentPayments.filter(payment => payment.id !== paymentId);
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    // Professor Payment Actions
    async fetchProfessorPayments(professorId = null) {
      this.loading = true;
      this.error = null;
      const authStore = useAuthStore();
      
      try {
        if (authStore.companyId) {
          await startExperimentalBackfill(this);
        }

        let paymentsQuery;
        
        if (professorId) {
          paymentsQuery = query(
            collection(db, 'professorPayments'),
            where('professorId', '==', professorId)
          );
        } else if (authStore.isAdmin) {
          if (!authStore.companyId) {
            return [];
          }
          paymentsQuery = query(
            collection(db, 'professorPayments'),
            where('companyId', '==', authStore.companyId)
          );
        } else if (authStore.isProfessor) {
          paymentsQuery = query(
            collection(db, 'professorPayments'),
            where('professorId', '==', authStore.userId)
          );
        } else {
          return [];
        }

        const snapshot = await getDocs(paymentsQuery);
        const toDateString = (val) => {
          if (!val) return new Date().toISOString();
          if (typeof val.toDate === 'function') return val.toDate().toISOString();
          if (typeof val === 'string') return val;
          return new Date(val).toISOString();
        };
        const professorPayments = snapshot.docs.map(docSnap => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            ...data,
            paymentDate: toDateString(data.paymentDate)
          };
        });

        const studentPayments = authStore.companyId
          ? await fetchCompanyStudentPayments(authStore.companyId)
          : [];
        this.professorPayments = filterActiveProfessorPayments(professorPayments, studentPayments);
        this.professorPayments.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));

        return this.professorPayments;
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async addProfessorPayment(paymentData) {
      this.loading = true;
      this.error = null;
      const authStore = useAuthStore();
      
      try {
        if (!authStore.isAdmin && !authStore.isReception) {
          throw new Error('Only admins can add professor payments');
        }
        
        // Add created timestamp and company ID
        const newPaymentData = {
          ...paymentData,
          companyId: authStore.companyId, // Ensure payment is associated with admin's company
          paymentDate: Timestamp.fromDate(new Date(paymentData.paymentDate || new Date())),
          createdAt: Timestamp.now(),
          createdBy: authStore.userId
        };
        
        // Validate company ID exists
        if (!newPaymentData.companyId) {
          throw new Error('Payment must be associated with a company');
        }
        
        const docRef = await addDoc(collection(db, 'professorPayments'), newPaymentData);
        
        // Add to local state
        const newPayment = {
          id: docRef.id,
          ...newPaymentData,
          paymentDate: newPaymentData.paymentDate.toDate().toISOString()
        };
        
        this.professorPayments.unshift(newPayment);
        
        return newPayment;
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async updateProfessorPayment(paymentId, updatedData) {
      this.loading = true;
      this.error = null;
      const authStore = useAuthStore();
      
      try {
        // Only admins can update professor payments
        if (!authStore.isAdmin) {
          throw new Error('Only admins can update professor payments');
        }
        
        const paymentRef = doc(db, 'professorPayments', paymentId);
        
        // Handle date conversion if present
        const dataToUpdate = { ...updatedData };
        if (dataToUpdate.paymentDate) {
          dataToUpdate.paymentDate = Timestamp.fromDate(new Date(dataToUpdate.paymentDate));
        }
        
        await updateDoc(paymentRef, dataToUpdate);
        
        // Update in local state
        const index = this.professorPayments.findIndex(payment => payment.id === paymentId);
        if (index !== -1) {
          this.professorPayments[index] = {
            ...this.professorPayments[index],
            ...updatedData,
            paymentDate: dataToUpdate.paymentDate ? 
              dataToUpdate.paymentDate.toDate().toISOString() : 
              this.professorPayments[index].paymentDate
          };
        }
        
        return this.professorPayments[index];
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async deleteProfessorPayment(paymentId) {
      this.loading = true;
      this.error = null;
      const authStore = useAuthStore();
      
      try {
        // Only admins can delete professor payments
        if (!authStore.isAdmin) {
          throw new Error('Only admins can delete professor payments');
        }
        
        await deleteDoc(doc(db, 'professorPayments', paymentId));
        
        // Remove from local state
        this.professorPayments = this.professorPayments.filter(payment => payment.id !== paymentId);
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchProfessorPayouts(month, year) {
      const authStore = useAuthStore();
      if (!authStore.companyId) return [];

      const q = query(
        collection(db, 'professorPayouts'),
        where('companyId', '==', authStore.companyId),
        where('month', '==', month),
        where('year', '==', year)
      );
      const snapshot = await getDocs(q);
      this.professorPayouts = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      return this.professorPayouts;
    },

    async markProfessorPaid(professorId, month, year, totalAmount) {
      const authStore = useAuthStore();
      if (!authStore.isAdmin) throw new Error('Only admins can mark professors as paid');

      const payoutData = {
        professorId,
        companyId: authStore.companyId,
        month,
        year,
        totalAmount,
        paidAt: Timestamp.now(),
        paidBy: authStore.userId
      };

      const docRef = await addDoc(collection(db, 'professorPayouts'), payoutData);
      const newPayout = { id: docRef.id, ...payoutData };
      this.professorPayouts.push(newPayout);
      return newPayout;
    },

    async unmarkProfessorPaid(payoutId) {
      const authStore = useAuthStore();
      if (!authStore.isAdmin) throw new Error('Only admins can update professor payouts');

      await deleteDoc(doc(db, 'professorPayouts', payoutId));
      this.professorPayouts = this.professorPayouts.filter(p => p.id !== payoutId);
    },

    async recordExperimentalClassPayment({ classId, studentId, studentName, professorId, price, classDate }) {
      const authStore = useAuthStore();
      if (!authStore.isAdmin && !authStore.isProfessor && !authStore.isReception) {
        throw new Error('Only administrators and professors can record a trial payment');
      }
      if (!authStore.companyId) {
        throw new Error('Payment must be associated with a company');
      }

      const amount = Number(price);
      if (!classId || !studentId || !Number.isFinite(amount) || amount <= 0) return null;

      const existingSnapshot = await getDocs(query(
        collection(db, 'studentPayments'),
        where('scheduledClassId', '==', classId)
      ));
      if (!existingSnapshot.empty) {
        const existingPayment = existingSnapshot.docs[0];
        const existingData = existingPayment.data();
        if (professorId && Number(existingData.commissionAmount) > 0) {
          const professorSnapshot = await getDocs(query(
            collection(db, 'professorPayments'),
            where('scheduledClassId', '==', classId)
          ));
          if (professorSnapshot.empty) {
            await addDoc(collection(db, 'professorPayments'), {
              amount: Number(existingData.commissionAmount),
              originalStudentPayment: amount,
              commissionPercent: Number(existingData.commissionPercent) || 0,
              studentPaymentId: existingPayment.id,
              scheduledClassId: classId,
              studentId,
              studentName: studentName || existingData.studentName || '',
              professorId,
              paymentDate: existingData.paymentDate,
              experimental: true,
              companyId: authStore.companyId,
              createdAt: Timestamp.now(),
              createdBy: authStore.userId
            });
          }
        }
        return { studentPaymentId: existingPayment.id, alreadyRecorded: true };
      }

      let commissionPercent = 0;
      if (professorId) {
        const professorSnap = await getDoc(doc(db, 'users', professorId));
        if (professorSnap.exists()) {
          const commission = professorSnap.data().commission;
          commissionPercent = typeof commission === 'number' ? commission : parseFloat(commission) || 0;
        }
      }
      if (!Number.isFinite(commissionPercent) || commissionPercent < 0) commissionPercent = 0;

      const commissionAmount = (amount * commissionPercent) / 100;
      const paymentDate = classDate instanceof Date ? classDate : new Date(classDate);
      const now = Timestamp.now();
      const paymentTimestamp = Timestamp.fromDate(paymentDate);

      const studentPayment = {
        finalAmount: amount,
        amount,
        originalAmount: amount,
        discountAmount: 0,
        discountPercent: 0,
        paymentDate: paymentTimestamp,
        studentId,
        studentName: studentName || '',
        professorId: professorId || null,
        experimental: true,
        scheduledClassId: classId,
        companyId: authStore.companyId,
        commissionPercent,
        commissionAmount,
        period: 'month',
        createdAt: now,
        createdBy: authStore.userId
      };

      const studentRef = await addDoc(collection(db, 'studentPayments'), studentPayment);

      if (professorId && commissionAmount > 0) {
        await addDoc(collection(db, 'professorPayments'), {
          amount: commissionAmount,
          originalStudentPayment: amount,
          commissionPercent,
          studentPaymentId: studentRef.id,
          scheduledClassId: classId,
          studentId,
          studentName: studentName || '',
          professorId,
          paymentDate: paymentTimestamp,
          experimental: true,
          companyId: authStore.companyId,
          createdAt: now,
          createdBy: authStore.userId
        });
      }

      return { studentPaymentId: studentRef.id };
    },

    async markOnDemandClassPaid({ classId, studentId, studentName, professorId, price, classDate, planId = null }) {
      const authStore = useAuthStore();
      if (!authStore.isAdmin && !authStore.isReception) {
        throw new Error('Only admins can register payments');
      }
      if (!authStore.companyId) {
        throw new Error('Payment must be associated with a company');
      }

      const amount = Number(price);
      if (!classId || !studentId || !Number.isFinite(amount) || amount <= 0) return null;

      const paymentDate = classDate instanceof Date ? classDate : new Date(classDate);
      if (Number.isNaN(paymentDate.getTime())) {
        throw new Error('Invalid class date');
      }

      const existingSnapshot = await getDocs(query(
        collection(db, 'studentPayments'),
        where('scheduledClassId', '==', classId)
      ));
      if (!existingSnapshot.empty) {
        return { studentPaymentId: existingSnapshot.docs[0].id, alreadyRecorded: true };
      }

      let commissionPercent = 0;
      if (professorId) {
        const professorSnap = await getDoc(doc(db, 'users', professorId));
        if (professorSnap.exists()) {
          const commission = professorSnap.data().commission;
          commissionPercent = typeof commission === 'number' ? commission : parseFloat(commission) || 0;
        }
      }
      if (!Number.isFinite(commissionPercent) || commissionPercent < 0) commissionPercent = 0;

      const commissionAmount = (amount * commissionPercent) / 100;
      const now = Timestamp.now();
      const paymentTimestamp = Timestamp.fromDate(paymentDate);

      const studentPaymentPayload = {
        finalAmount: amount,
        amount,
        originalAmount: amount,
        discountAmount: 0,
        discountPercent: 0,
        paymentDate: paymentTimestamp,
        studentId,
        studentName: studentName || '',
        professorId: professorId || null,
        onDemand: true,
        scheduledClassId: classId,
        companyId: authStore.companyId,
        commissionPercent,
        commissionAmount,
        period: 'month',
        createdAt: now,
        createdBy: authStore.userId
      };
      if (planId) studentPaymentPayload.planId = planId;

      const studentRef = await addDoc(collection(db, 'studentPayments'), studentPaymentPayload);

      if (professorId && commissionAmount > 0) {
        const professorPaymentPayload = {
          amount: commissionAmount,
          originalStudentPayment: amount,
          commissionPercent,
          studentPaymentId: studentRef.id,
          scheduledClassId: classId,
          studentId,
          studentName: studentName || '',
          professorId,
          paymentDate: paymentTimestamp,
          onDemand: true,
          companyId: authStore.companyId,
          createdAt: now,
          createdBy: authStore.userId
        };
        if (planId) professorPaymentPayload.planId = planId;
        await addDoc(collection(db, 'professorPayments'), professorPaymentPayload);
      }

      return { studentPaymentId: studentRef.id };
    },

    async removeExperimentalClassPayments(classId) {
      if (!classId) return;

      const collectionsToClear = ['studentPayments', 'professorPayments'];
      for (const name of collectionsToClear) {
        const snapshot = await getDocs(query(
          collection(db, name),
          where('scheduledClassId', '==', classId)
        ));
        for (const docSnap of snapshot.docs) {
          await deleteDoc(docSnap.ref);
        }
      }
    },

    async backfillExperimentalClassPayments() {
      const authStore = useAuthStore();
      if (!authStore.isAdmin && !authStore.isProfessor) return { created: 0 };
      if (!authStore.companyId) return { created: 0 };

      const usersSnapshot = await getDocs(query(
        collection(db, 'users'),
        where('companyId', '==', authStore.companyId)
      ));
      const companyUserIds = new Set(usersSnapshot.docs.map(userDoc => userDoc.id));

      const classesSnapshot = await getDocs(query(
        collection(db, 'scheduledClasses'),
        where('experimental', '==', true)
      ));

      const paymentsSnapshot = await getDocs(query(
        collection(db, 'studentPayments'),
        where('companyId', '==', authStore.companyId)
      ));
      const recordedClassIds = new Set(
        paymentsSnapshot.docs
          .map(paymentDoc => paymentDoc.data().scheduledClassId)
          .filter(Boolean)
      );

      let created = 0;
      for (const classDoc of classesSnapshot.docs) {
        const data = classDoc.data();
        if (!companyUserIds.has(data.professorId)) continue;
        if (recordedClassIds.has(classDoc.id)) continue;

        const price = Number(data.experimentalPrice);
        if (!Number.isFinite(price) || price <= 0) continue;
        if (!data.date || typeof data.date.toDate !== 'function') continue;

        await this.recordExperimentalClassPayment({
          classId: classDoc.id,
          studentId: data.studentId || `experimental_${classDoc.id}`,
          studentName: data.experimentalStudentName || '',
          professorId: data.professorId,
          price,
          classDate: firebaseTimestampToLocalDate(data.date)
        });
        recordedClassIds.add(classDoc.id);
        created += 1;
      }

      return { created };
    },

    async moveExperimentalClassPayments(classId, newDate) {
      if (!classId || !newDate) return;
      const paymentDate = newDate instanceof Date ? newDate : new Date(newDate);
      if (Number.isNaN(paymentDate.getTime())) return;

      const paymentTimestamp = Timestamp.fromDate(paymentDate);
      const collectionsToMove = ['studentPayments', 'professorPayments'];
      for (const name of collectionsToMove) {
        const snapshot = await getDocs(query(
          collection(db, name),
          where('scheduledClassId', '==', classId)
        ));
        for (const docSnap of snapshot.docs) {
          await updateDoc(docSnap.ref, {
            paymentDate: paymentTimestamp,
            updatedAt: Timestamp.now()
          });
        }
      }
    }
  }
});
