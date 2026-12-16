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
  orderBy
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuthStore } from './auth';
import { useStudentPlansStore } from './studentPlans';
import { enrichStudentWithPlans } from '../utils/studentPlans';

export const useStudentsStore = defineStore('students', {
  state: () => ({
    students: [],
    activeStudent: null,
    loading: false,
    error: null
  }),
  
  getters: {
    activeStudents: (state) => state.students.filter(student => student.isActive),
    inactiveStudents: (state) => state.students.filter(student => !student.isActive),
    professorStudents: (state) => {
      const authStore = useAuthStore();
      return state.students.filter(student => 
        student.professorId === authStore.userId ||
        student.professorId === 'rotation'
      );
    },
    getStudentById: (state) => (id) => {
      return state.students.find(student => student.id === id);
    }
  },
  
  actions: {
    // Fetch a single student by ID
    fetchStudentById(studentId) {
      if (!studentId) return Promise.resolve(null);
      
      this.loading = true;
      return getDoc(doc(db, 'users', studentId))
        .then(docSnap => {
          if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() };
          }
          return null;
        })
        .catch(error => {
          console.error('Error fetching student:', error);
          this.error = error.message;
          throw error;
        })
        .finally(() => {
          this.loading = false;
        });
    },
    
    // Fetch a single plan by ID
    fetchPlanById(planId) {
      if (!planId) return Promise.resolve(null);
      
      return getDoc(doc(db, 'plans', planId))
        .then(docSnap => {
          if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() };
          }
          return null;
        })
        .catch(error => {
          console.error('Error fetching plan:', error);
          throw error;
        });
    },
    
    // Fetch plans for the current company only
    async fetchStudentPlans() {
      this.loading = true;
      this.error = null;
      const authStore = useAuthStore();
      
      try {
        const companyId = authStore.companyId || authStore.userProfile?.companyId;
        if (!companyId) return [];

        const plansQuery = query(
          collection(db, 'plans'),
          where('companyId', '==', companyId)
        );
        const snapshot = await getDocs(plansQuery);
        
        const plans = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        return plans;
      } catch (error) {
        console.error('Error fetching plans:', error);
        this.error = error.message;
        return [];
      } finally {
        this.loading = false;
      }
    },
    async fetchStudents() {
      this.loading = true;
      this.error = null;
      const authStore = useAuthStore();
      
      try {
        const companyId = authStore.companyId || authStore.userProfile?.companyId;
        if (!companyId) {
          this.students = [];
          return [];
        }

        let students;
        
        if (authStore.isAdmin) {
          const snapshot = await getDocs(query(
            collection(db, 'users'),
            where('role', '==', 'student'),
            where('companyId', '==', companyId)
          ));
          students = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } else if (authStore.isProfessor) {
          const [assignedSnapshot, rotationSnapshot] = await Promise.all([
            getDocs(query(
              collection(db, 'users'),
              where('role', '==', 'student'),
              where('companyId', '==', companyId),
              where('professorId', '==', authStore.userId)
            )),
            getDocs(query(
              collection(db, 'users'),
              where('role', '==', 'student'),
              where('companyId', '==', companyId),
              where('professorId', '==', 'rotation')
            ))
          ]);
          const assignedIds = new Set(assignedSnapshot.docs.map(d => d.id));
          const rotationDocs = rotationSnapshot.docs.filter(d => !assignedIds.has(d.id));
          const allDocs = [...assignedSnapshot.docs, ...rotationDocs];
          students = allDocs.map(doc => ({ id: doc.id, ...doc.data() }));
        } else {
          return [];
        }
        
        const studentPlansStore = useStudentPlansStore();
        const allEnrollments = await studentPlansStore.fetchActiveByCompany().catch(() => []);
        const enrollmentsByStudent = {};
        for (const enrollment of allEnrollments) {
          if (!enrollmentsByStudent[enrollment.studentId]) {
            enrollmentsByStudent[enrollment.studentId] = [];
          }
          enrollmentsByStudent[enrollment.studentId].push(enrollment);
        }

        const planIds = [...new Set([
          ...students.filter(s => s.planId).map(s => s.planId),
          ...allEnrollments.map(e => e.planId)
        ].filter(Boolean))];

        const plansData = await Promise.all(
          planIds.map(async (planId) => {
            const planDoc = await getDoc(doc(db, 'plans', planId));
            return planDoc.exists() ? { id: planDoc.id, ...planDoc.data() } : null;
          })
        );

        const plansMap = plansData.reduce((acc, plan) => {
          if (plan) acc[plan.id] = plan;
          return acc;
        }, {});

        const studentsWithPlans = students.map((student) =>
          enrichStudentWithPlans(
            student,
            enrollmentsByStudent[student.id] || [],
            plansMap
          )
        );

        this.students = studentsWithPlans;
        return this.students;
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async getStudentDetails(studentId) {
      this.loading = true;
      this.error = null;
      
      try {
        const docRef = doc(db, 'users', studentId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          this.activeStudent = {
            id: docSnap.id,
            ...docSnap.data()
          };
          return this.activeStudent;
        } else {
          throw new Error('Student not found');
        }
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async addStudent(studentData) {
      this.loading = true;
      this.error = null;
      
      try {
        // Add created timestamp and set active by default
        const newStudentData = {
          ...studentData,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        const docRef = await addDoc(collection(db, 'students'), newStudentData);
        
        // Add to local state
        const newStudent = {
          id: docRef.id,
          ...newStudentData
        };
        
        this.students.unshift(newStudent);
        
        return newStudent;
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async updateStudent(studentId, updatedData) {
      this.loading = true;
      this.error = null;
      
      try {
        const studentRef = doc(db, 'students', studentId);
        
        // Add updated timestamp
        const dataToUpdate = {
          ...updatedData,
          updatedAt: new Date().toISOString()
        };
        
        await updateDoc(studentRef, dataToUpdate);
        
        // Update in local state
        const index = this.students.findIndex(student => student.id === studentId);
        if (index !== -1) {
          this.students[index] = {
            ...this.students[index],
            ...dataToUpdate
          };
        }
        
        // Update active student if it's the one being edited
        if (this.activeStudent && this.activeStudent.id === studentId) {
          this.activeStudent = {
            ...this.activeStudent,
            ...dataToUpdate
          };
        }
        
        return this.students[index];
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async deleteStudent(studentId) {
      this.loading = true;
      this.error = null;
      
      try {
        await deleteDoc(doc(db, 'students', studentId));
        
        // Remove from local state
        this.students = this.students.filter(student => student.id !== studentId);
        
        if (this.activeStudent && this.activeStudent.id === studentId) {
          this.activeStudent = null;
        }
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async toggleStudentStatus(studentId, isActive) {
      return this.updateStudent(studentId, { isActive });
    }
  }
});
