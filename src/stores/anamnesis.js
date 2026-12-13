import { defineStore } from 'pinia';
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  collection,
  query,
  where
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../firebase/config';
import { useAuthStore } from './auth';

const ATTACHMENTS = 'attachments';
const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
const ATTACHMENT_FN = '/.netlify/functions/anamnesis-attachment';

function attachmentKind(contentType) {
  if (String(contentType || '').startsWith('image/')) return 'image';
  if (contentType === 'application/pdf') return 'pdf';
  return 'other';
}

async function authBearer() {
  const user = getAuth().currentUser;
  if (!user) throw new Error('Not authenticated');
  return user.getIdToken();
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const useAnamnesisStore = defineStore('anamnesis', {
  state: () => ({
    loading: false,
    error: null
  }),

  actions: {
    /** Get a single anamnesis by document id (for editing) */
    async getById(anamnesisId) {
      if (!anamnesisId) return null;
      this.loading = true;
      this.error = null;
      try {
        const docRef = doc(db, 'anamnesis', anamnesisId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data();
          return { id: snap.id, studentId: data.studentId || snap.id, ...data };
        }
        return null;
      } catch (err) {
        this.error = err.message;
        throw err;
      } finally {
        this.loading = false;
      }
    },

    /** Get all anamneses for a student, sorted by date (newest first) */
    async getAnamnesesByStudentId(studentId) {
      if (!studentId) return [];
      this.loading = true;
      this.error = null;
      try {
        const q = query(
          collection(db, 'anamnesis'),
          where('studentId', '==', studentId)
        );
        const snapshot = await getDocs(q);
        const byId = new Map();
        snapshot.docs.forEach(d => {
          const data = d.data();
          byId.set(d.id, { id: d.id, studentId: data.studentId || d.id, ...data });
        });
        // Legacy: doc id was studentId (one doc per student); fetch it if not in query
        if (!byId.has(studentId)) {
          const legacyRef = doc(db, 'anamnesis', studentId);
          const legacySnap = await getDoc(legacyRef);
          if (legacySnap.exists()) {
            const data = legacySnap.data();
            byId.set(legacySnap.id, { id: legacySnap.id, studentId: data.studentId || studentId, ...data });
          }
        }
        const list = Array.from(byId.values());
        list.sort((a, b) => {
          const dateA = a.performedAt || a.updatedAt || a.createdAt || '';
          const dateB = b.performedAt || b.updatedAt || b.createdAt || '';
          return dateB.localeCompare(dateA);
        });
        return list;
      } catch (err) {
        this.error = err.message;
        throw err;
      } finally {
        this.loading = false;
      }
    },

    /** Save: if anamnesisId provided, update existing; otherwise create new */
    async save(studentId, data, anamnesisId = null) {
      const authStore = useAuthStore();
      const companyId = authStore.companyId || authStore.userProfile?.companyId;
      if (!companyId) throw new Error('Company not found');
      if (!studentId) throw new Error('Student is required');

      this.loading = true;
      this.error = null;
      const now = new Date().toISOString();
      const performedAt = data.performedAt || now.slice(0, 10);
      const performedTime = /^\d{2}:\d{2}/.test(data.performedTime || '') ? data.performedTime.slice(0, 5) : '';
      const payload = {
        studentId,
        companyId,
        performedAt,
        performedTime,
        patientIdentification: data.patientIdentification || '',
        mainComplaint: data.mainComplaint || '',
        currentDiseaseHistory: data.currentDiseaseHistory || '',
        socialHistory: data.socialHistory || '',
        perimeterData: data.perimeterData || '',
        posturalAssessment: data.posturalAssessment || '',
        treatment: data.treatment || '',
        updatedAt: now
      };

      try {
        if (anamnesisId) {
          const docRef = doc(db, 'anamnesis', anamnesisId);
          const existing = await getDoc(docRef);
          if (existing.exists()) {
            payload.createdAt = existing.data().createdAt;
          }
          await updateDoc(docRef, payload);
          return { id: anamnesisId, ...payload };
        } else {
          payload.createdAt = now;
          const docRef = await addDoc(collection(db, 'anamnesis'), payload);
          return { id: docRef.id, ...payload };
        }
      } catch (err) {
        this.error = err.message;
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async listAttachments(anamnesisId) {
      if (!anamnesisId) return [];
      const snap = await getDocs(collection(db, 'anamnesis', anamnesisId, ATTACHMENTS));
      return snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(b.uploadedAt || '').localeCompare(String(a.uploadedAt || '')));
    },

    attachmentUrl(anamnesisId, attachmentId) {
      const params = new URLSearchParams({ anamnesisId, attachmentId });
      return `${ATTACHMENT_FN}?${params}`;
    },

    async fetchAttachmentBlob(anamnesisId, attachmentId) {
      const token = await authBearer();
      const res = await fetch(this.attachmentUrl(anamnesisId, attachmentId), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to load attachment');
      }
      return res.blob();
    },

    async uploadAttachment(anamnesisId, file, { studentId } = {}) {
      const authStore = useAuthStore();
      if (!anamnesisId) throw new Error('Save the anamnesis before uploading files');
      if (!file) throw new Error('File is required');
      if (file.size > MAX_ATTACHMENT_BYTES) {
        throw new Error('FILE_TOO_LARGE');
      }
      const contentType = file.type || 'application/octet-stream';
      if (!contentType.startsWith('image/') && contentType !== 'application/pdf') {
        throw new Error('FILE_TYPE_NOT_ALLOWED');
      }

      const token = await authBearer();
      const dataBase64 = await fileToBase64(file);
      const res = await fetch(ATTACHMENT_FN, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          anamnesisId,
          studentId: studentId || null,
          fileName: file.name || 'file',
          contentType,
          dataBase64
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      const meta = {
        companyId: data.companyId,
        studentId: data.studentId || studentId || null,
        anamnesisId,
        name: data.name || file.name || 'file',
        contentType: data.contentType || contentType,
        size: data.size || file.size,
        blobKey: data.blobKey,
        provider: 'netlify-blobs',
        kind: data.kind || attachmentKind(contentType),
        uploadedBy: data.uploadedBy || authStore.userId || null,
        uploadedAt: data.uploadedAt || new Date().toISOString()
      };
      await setDoc(doc(db, 'anamnesis', anamnesisId, ATTACHMENTS, data.id), meta);
      return { id: data.id, ...meta };
    },

    async deleteAttachment(anamnesisId, attachment) {
      if (!anamnesisId || !attachment?.id) throw new Error('Attachment is required');
      const token = await authBearer();
      try {
        await fetch(ATTACHMENT_FN, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            anamnesisId,
            attachmentId: attachment.id,
            blobKey: attachment.blobKey || null
          })
        });
      } catch (err) {
        console.warn('Blob delete warning:', err);
      }
      await deleteDoc(doc(db, 'anamnesis', anamnesisId, ATTACHMENTS, attachment.id));
    },

    async deleteAllAttachments(anamnesisId) {
      if (!anamnesisId) return;
      const list = await this.listAttachments(anamnesisId);
      for (const item of list) {
        await this.deleteAttachment(anamnesisId, item);
      }
    },

    async delete(anamnesisId) {
      if (!anamnesisId) throw new Error('Anamnesis id is required');
      this.loading = true;
      this.error = null;
      try {
        await this.deleteAllAttachments(anamnesisId);
        await deleteDoc(doc(db, 'anamnesis', anamnesisId));
      } catch (err) {
        this.error = err.message;
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async getAllForCompany() {
      const authStore = useAuthStore();
      if (!authStore.userProfile?.companyId) return [];
      this.loading = true;
      this.error = null;
      try {
        const q = query(
          collection(db, 'anamnesis'),
          where('companyId', '==', authStore.userProfile.companyId)
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(d => {
          const data = d.data();
          return { id: d.id, studentId: data.studentId || d.id, ...data };
        });
      } catch (err) {
        this.error = err.message;
        throw err;
      } finally {
        this.loading = false;
      }
    }
  }
});
