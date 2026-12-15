import { defineStore } from 'pinia';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  getAuth,
  connectAuthEmulator
} from 'firebase/auth';
import { doc, getDoc, setDoc, collection, addDoc, query, where, getDocs, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { initializeApp } from 'firebase/app';
import { firebaseConfig } from '../firebase/config';

const PROXY_COMPANY_KEY = 'proxiedCompanyId';

function readProxiedCompanyId() {
  try {
    return sessionStorage.getItem(PROXY_COMPANY_KEY);
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    userProfile: null,
    companyInfo: null,
    proxiedCompanyId: readProxiedCompanyId(),
    loading: false,
    error: null
  }),
  
  getters: {
    isSuperAdmin: (state) => state.userProfile?.superAdmin === true,
    isAdmin: (state) => {
      if (state.userProfile?.superAdmin === true) {
        return !!state.proxiedCompanyId;
      }
      return state.userProfile?.role === 'admin';
    },
    isProfessor: (state) => state.userProfile?.role === 'professor',
    isStudent: (state) => state.userProfile?.role === 'student',
    isReception: (state) => state.userProfile?.role === 'reception',
    isAuthenticated: (state) => !!state.user,
    userId: (state) => state.user?.uid,
    companyId: (state) => state.proxiedCompanyId || state.userProfile?.companyId || null,
    companyName: (state) => state.companyInfo?.name || null,
    companyLanguage: (state) => state.companyInfo?.language || 'pt',
    isProxying: (state) => !!(state.userProfile?.superAdmin && state.proxiedCompanyId)
  },
  
  actions: {
    async register(email, password, companyData, userData) {
      this.loading = true;
      this.error = null;
      
      try {
        // For new registrations, role is always admin
        const role = 'admin';
        
        // Create user with Firebase Authentication
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        
        // Create a company first
        const companyRef = await addDoc(collection(db, 'companies'), {
          name: companyData.name,
          createdAt: new Date().toISOString(),
          ownerId: user.uid
        });
        
        // Create user profile in Firestore with role and company ID
        const userProfile = {
          email: user.email,
          role,
          companyId: companyRef.id,
          createdAt: new Date().toISOString(),
          ...userData
        };
        
        await setDoc(doc(db, 'users', user.uid), userProfile);
        
        // Update local state
        this.user = user;
        this.userProfile = userProfile;
        this.companyInfo = { 
          id: companyRef.id,
          name: companyData.name
        };
        
        return user;
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async login(email, password) {
      this.loading = true;
      this.error = null;
      
      try {
        const { user } = await signInWithEmailAndPassword(auth, email, password);
        
        // Set user state immediately
        this.user = {
          uid: user.uid,
          email: user.email,
          emailVerified: user.emailVerified
        };
        
        // Fetch user profile
        await this.fetchUserProfile(user.uid);
        

        return user;
      } catch (error) {

        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async logout() {
      try {
        await this.exitCompany({ silent: true });
        await signOut(auth);
        this.user = null;
        this.userProfile = null;
        this.companyInfo = null;
      } catch (error) {
        this.error = error.message;
        throw error;
      }
    },
    
    async fetchUserProfile(userId) {
      if (!userId) {
        this.loading = false;
        return;
      }

      this.loading = true;
      
      try {
        // Create document reference
        const userRef = doc(db, 'users', userId);
      
        // Get the document
        const docSnapshot = await getDoc(userRef);
      
        // Check if document exists and has data
        const exists = docSnapshot && typeof docSnapshot.exists === 'function' ? docSnapshot.exists() : false;
      
        if (exists) {
          // Document exists, get data
          const data = docSnapshot.data();

          // Ensure we have a valid name property
          const userProfile = {
            ...data,
            name: data.name || data.displayName || `${data.firstName || ''} ${data.lastName || ''}`.trim() || 'Usuário'
          };

          this.userProfile = userProfile;

          if (this.proxiedCompanyId && userProfile.superAdmin === true) {
            await this.fetchCompanyInfo(this.proxiedCompanyId);
          } else if (this.proxiedCompanyId && userProfile.superAdmin !== true) {
            this.clearProxySession();
            if (data.companyId) await this.fetchCompanyInfo(data.companyId);
          } else if (data.companyId) {
            await this.fetchCompanyInfo(data.companyId);
          }
        } else {
          // Document doesn't exist, create a basic profile
          this.error = 'User profile not found';
          
          // Create a basic profile with a default name
          const basicProfile = {
            email: this.user?.email || 'unknown',
            role: 'student', // Default role
            createdAt: new Date().toISOString(),
            name: this.user?.email?.split('@')[0] || 'Usuário'
          };
          
          try {
            await setDoc(userRef, basicProfile);
            this.userProfile = basicProfile;
          } catch (createError) {
            console.error('Error creating basic profile:', createError);
          }
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
        this.error = error.message;
      } finally {
        this.loading = false;
      }
    },
    
    async fetchCompanyInfo(companyId) {
      try {
        const companyRef = doc(db, 'companies', companyId);
        const companyDoc = await getDoc(companyRef);
        
        if (companyDoc.exists()) {
          this.companyInfo = {
            id: companyId,
            ...companyDoc.data()
          };

        } else {

          this.companyInfo = null;
        }
      } catch (error) {

        this.companyInfo = null;
      }
    },
    
    async createUserForCompany(email, password, role, userData) {
      const receptionCreatingStudent = this.isReception && role === 'student';
      if (!this.isAdmin && !receptionCreatingStudent) {
        throw new Error('Only administrators can create new users');
      }
      
      if (!this.companyId) {
        throw new Error('Admin must belong to a company to add users');
      }
      
      this.loading = true;
      this.error = null;
      
      try {
        // Save admin state
        const adminUser = { ...this.user };
        const adminProfile = { ...this.userProfile };
        const adminCompanyInfo = { ...this.companyInfo };
        const effectiveCompanyId = this.companyId;
        const savedProxy = this.proxiedCompanyId;
        
        // Create a secondary app with a unique name using a timestamp
        const uniqueAppName = `secondary-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        let secondaryApp;
        
        try {
          secondaryApp = initializeApp(firebaseConfig, uniqueAppName);
        } catch (error) {
          // If app initialization fails (perhaps due to duplicates), 
          // try again with a different name
          const retryName = `secondary-retry-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          secondaryApp = initializeApp(firebaseConfig, retryName);
        }
        
        const secondaryAuth = getAuth(secondaryApp);
        
        // Create user with secondary auth
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
        const newUser = userCredential.user;
        
        // Create user profile with the effective company ID (supports super-admin proxy)
        const userProfile = {
          email: newUser.email,
          role,
          companyId: effectiveCompanyId,
          createdAt: new Date().toISOString(),
          ...userData
        };
        
        await setDoc(doc(db, 'users', newUser.uid), userProfile);
        
        // Sign out from secondary auth
        await signOut(secondaryAuth);
        
        // Ensure our main store still has admin info
        this.user = adminUser;
        this.userProfile = adminProfile;
        this.companyInfo = adminCompanyInfo;
        this.proxiedCompanyId = savedProxy;
        
        return newUser;
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    init() {
      // Already initialized, don't do it again
      if (this._initialized) return Promise.resolve(this.user);
      
      return new Promise((resolve) => {
        // Keep a reference to the unsubscribe function
        this._authUnsubscribe = onAuthStateChanged(auth, async (user) => {

          this.loading = true;
          this.user = user;
          
          try {
            if (user) {
              await this.fetchUserProfile(user.uid);
            } else {
              this.userProfile = null;
            }
          } catch (error) {

            this.error = 'Failed to load user profile';
          } finally {
            this.loading = false;
            this._initialized = true;
            resolve(user);
          }
        });
      });
    },
    
    // Clean up auth listener when no longer needed (e.g., app unmount)
    cleanup() {
      if (this._authUnsubscribe) {
        this._authUnsubscribe();
        this._authUnsubscribe = null;
      }
      this._initialized = false;
    },
    
    clearProxySession() {
      this.proxiedCompanyId = null;
      try {
        sessionStorage.removeItem(PROXY_COMPANY_KEY);
      } catch {
        /* ignore */
      }
    },

    async writeSuperAdminAudit(action, companyId) {
      try {
        await addDoc(collection(db, 'superAdminAudit'), {
          action,
          companyId: companyId || null,
          userId: this.userId,
          email: this.user?.email || this.userProfile?.email || null,
          createdAt: new Date().toISOString()
        });
      } catch (error) {
        console.error('Super admin audit error:', error);
      }
    },

    async enterCompany(companyId) {
      if (!this.isSuperAdmin) {
        throw new Error('Only super admins can enter a company');
      }
      const id = String(companyId || '').trim();
      if (!id) throw new Error('Company ID is required');

      await this.fetchCompanyInfo(id);
      if (!this.companyInfo) {
        throw new Error('Company not found');
      }

      this.proxiedCompanyId = id;
      try {
        sessionStorage.setItem(PROXY_COMPANY_KEY, id);
      } catch {
        /* ignore */
      }
      await this.writeSuperAdminAudit('enter_company', id);
      return this.companyInfo;
    },

    async exitCompany({ silent = false } = {}) {
      const previous = this.proxiedCompanyId;
      this.clearProxySession();
      if (previous && !silent) {
        await this.writeSuperAdminAudit('exit_company', previous);
      }
      if (this.userProfile?.companyId) {
        await this.fetchCompanyInfo(this.userProfile.companyId);
      } else {
        this.companyInfo = null;
      }
    },

    async listCompanies() {
      if (!this.isSuperAdmin) {
        throw new Error('Only super admins can list companies');
      }
      const snapshot = await getDocs(collection(db, 'companies'));
      const companies = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));

      // Resolve primary admin email (company owner, then first company admin).
      const ownerIds = [...new Set(companies.map((c) => c.ownerId).filter(Boolean))];
      const ownerEmailById = {};
      await Promise.all(
        ownerIds.map(async (ownerId) => {
          try {
            const snap = await getDoc(doc(db, 'users', ownerId));
            if (snap.exists()) {
              ownerEmailById[ownerId] = snap.data()?.email || null;
            }
          } catch (error) {
            console.warn('Could not load company owner', ownerId, error);
          }
        })
      );

      const missingOwnerCompanyIds = companies
        .filter((c) => !ownerEmailById[c.ownerId])
        .map((c) => c.id);

      const fallbackEmailByCompany = {};
      await Promise.all(
        missingOwnerCompanyIds.map(async (companyId) => {
          try {
            const adminsSnap = await getDocs(
              query(
                collection(db, 'users'),
                where('companyId', '==', companyId),
                where('role', '==', 'admin')
              )
            );
            const first = adminsSnap.docs
              .map((d) => d.data())
              .find((u) => u?.email);
            if (first?.email) fallbackEmailByCompany[companyId] = first.email;
          } catch (error) {
            console.warn('Could not load company admins', companyId, error);
          }
        })
      );

      return companies
        .map((company) => ({
          ...company,
          primaryEmail:
            ownerEmailById[company.ownerId] ||
            fallbackEmailByCompany[company.id] ||
            null
        }))
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt'));
    },

    async listSuperAdmins() {
      if (!this.isSuperAdmin) {
        throw new Error('Only super admins can list operators');
      }
      const q = query(collection(db, 'users'), where('superAdmin', '==', true));
      const snapshot = await getDocs(q);
      return snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .sort((a, b) => String(a.email || '').localeCompare(String(b.email || ''), 'pt'));
    },

    async grantSuperAdmin(email) {
      if (!this.isSuperAdmin) {
        throw new Error('Only super admins can grant access');
      }
      const raw = String(email || '').trim();
      const address = raw.toLowerCase();
      if (!address) throw new Error('Email is required');

      let target = null;
      for (const candidate of new Set([address, raw])) {
        const snapshot = await getDocs(query(collection(db, 'users'), where('email', '==', candidate)));
        if (!snapshot.empty) {
          target = snapshot.docs[0];
          break;
        }
      }
      if (!target) {
        throw new Error('User not found');
      }
      await updateDoc(doc(db, 'users', target.id), {
        superAdmin: true,
        updatedAt: new Date().toISOString()
      });
      await this.writeSuperAdminAudit('grant_super_admin', null);
      return { id: target.id, ...target.data(), superAdmin: true };
    },

    async revokeSuperAdmin(userId) {
      if (!this.isSuperAdmin) {
        throw new Error('Only super admins can revoke access');
      }
      if (userId === this.userId) {
        throw new Error('Cannot revoke your own access');
      }
      const operators = await this.listSuperAdmins();
      if (operators.length <= 1) {
        throw new Error('Cannot remove the last super admin');
      }
      await updateDoc(doc(db, 'users', userId), {
        superAdmin: false,
        updatedAt: new Date().toISOString()
      });
      await this.writeSuperAdminAudit('revoke_super_admin', null);
    },

    async getUsersByCompany(role = null) {
      if (!this.companyId) {
        return [];
      }
      
      try {
        let q;
        if (role) {
          q = query(
            collection(db, 'users'), 
            where('companyId', '==', this.companyId),
            where('role', '==', role)
          );
        } else {
          q = query(
            collection(db, 'users'), 
            where('companyId', '==', this.companyId)
          );
        }
        
        const querySnapshot = await getDocs(q);
        const users = [];
        
        querySnapshot.forEach((doc) => {
          users.push({
            id: doc.id,
            ...doc.data()
          });
        });
        
        return users;
      } catch (error) {

        this.error = error.message;
        return [];
      }
    },

    async updateUser(userId, userData) {
      if (!this.companyId) {
        throw new Error('No company ID found for current user');
      }
      
      if (!this.isAdmin && !this.isReception) {
        throw new Error('Only admins can update users');
      }
      
      this.loading = true;
      this.error = null;
      
      try {
        // Add updated timestamp
        const dataToUpdate = {
          ...userData,
          updatedAt: new Date().toISOString()
        };
        
        // Update the user document in Firestore
        const userRef = doc(db, 'users', userId);
        if (this.isReception) {
          const existing = await getDoc(userRef);
          const existingData = existing.data();
          if (!existing.exists() || existingData?.role !== 'student' || existingData?.companyId !== this.companyId) {
            throw new Error('Reception can only edit students');
          }
          delete dataToUpdate.role;
          delete dataToUpdate.companyId;
        }
        await updateDoc(userRef, dataToUpdate);
        
        return { id: userId, ...dataToUpdate };
      } catch (error) {

        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async sendPasswordReset(email) {
      if (!this.isAdmin) {
        throw new Error('Only administrators can send password reset emails');
      }
      await this.requestPasswordReset(email);
    },

    async requestPasswordReset(email) {
      const address = String(email || '').trim();
      if (!address) {
        throw new Error('Email is required');
      }

      const { sendPasswordResetEmail } = await import('firebase/auth');
      await sendPasswordResetEmail(auth, address);
    },
    
    async deleteUser(userId) {
      if (!this.companyId) {
        throw new Error('No company ID found for current user');
      }

      if (!this.isAdmin) {
        throw new Error('Only admins can delete users');
      }

      this.loading = true;
      this.error = null;

      try {
        const userRef = doc(db, 'users', userId);
        await updateDoc(userRef, { isActive: false, deactivatedAt: new Date() });
        return true;
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async reactivateUser(userId) {
      if (!this.companyId) {
        throw new Error('No company ID found for current user');
      }

      if (!this.isAdmin) {
        throw new Error('Only admins can reactivate users');
      }

      this.loading = true;
      this.error = null;

      try {
        const userRef = doc(db, 'users', userId);
        await updateDoc(userRef, { isActive: true, deactivatedAt: null });
        return true;
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // Plans Management
    async getPlans() {
      if (!this.companyId) {
        throw new Error('No company ID found for current user');
      }

      this.loading = true;
      this.error = null;

      try {
        const plansRef = collection(db, 'plans');
        const q = query(plansRef, where('companyId', '==', this.companyId));
        const querySnapshot = await getDocs(q);

        return querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
      } catch (error) {

        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async addPlan(planData) {
      if (!this.companyId) {
        throw new Error('No company ID found for current user');
      }

      if (!this.isAdmin) {
        throw new Error('Only admins can add plans');
      }

      this.loading = true;
      this.error = null;

      try {
        const plansRef = collection(db, 'plans');
        const newPlan = {
          ...planData,
          companyId: this.companyId,
          createdAt: new Date().toISOString()
        };

        const docRef = await addDoc(plansRef, newPlan);
        return {
          id: docRef.id,
          ...newPlan
        };
      } catch (error) {

        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async updatePlan(planId, planData) {
      if (!this.companyId) {
        throw new Error('No company ID found for current user');
      }

      if (!this.isAdmin) {
        throw new Error('Only admins can update plans');
      }

      this.loading = true;
      this.error = null;

      try {
        const planRef = doc(db, 'plans', planId);
        const dataToUpdate = {
          ...planData,
          updatedAt: new Date().toISOString()
        };

        await updateDoc(planRef, dataToUpdate);
        return {
          id: planId,
          ...dataToUpdate
        };
      } catch (error) {

        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async deletePlan(planId) {
      if (!this.companyId) {
        throw new Error('No company ID found for current user');
      }

      if (!this.isAdmin) {
        throw new Error('Only admins can delete plans');
      }

      this.loading = true;
      this.error = null;

      try {
        const planRef = doc(db, 'plans', planId);
        await deleteDoc(planRef);
        return true;
      } catch (error) {

        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    },
    
    async updateCompanyLanguage(companyId, language) {
      return this.updateCompanySettings(companyId, { language });
    },

    async updateCompanySettings(companyId, fields) {
      if (!this.isAdmin) {
        throw new Error('Only administrators can update company settings');
      }
      
      this.loading = true;
      this.error = null;
      
      try {
        const companyRef = doc(db, 'companies', companyId);
        await updateDoc(companyRef, {
          ...fields,
          updatedAt: new Date().toISOString()
        });
        
        // Update local state
        if (this.companyInfo && this.companyInfo.id === companyId) {
          this.companyInfo = {
            ...this.companyInfo,
            ...fields
          };
        }
        
        return true;
      } catch (error) {
        this.error = error.message;
        throw error;
      } finally {
        this.loading = false;
      }
    }
  }
});
