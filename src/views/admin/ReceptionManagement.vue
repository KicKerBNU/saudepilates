<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto py-4 px-4 sm:py-6 sm:px-6 lg:px-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">{{ $t('admin.reception') }}</h1>
        <button
          type="button"
          class="inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          @click="openAdd"
        >
          {{ $t('admin.addReception') }}
        </button>
      </div>
    </header>

    <main class="max-w-7xl mx-auto py-4 sm:py-6 px-4 sm:px-6 lg:px-8">
      <div class="mb-4">
        <Breadcrumb :items="breadcrumbItems" />
      </div>

      <p v-if="error" class="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{{ error }}</p>

      <div class="bg-white shadow overflow-hidden sm:rounded-lg">
        <div class="px-4 py-5 sm:px-6">
          <h3 class="text-lg font-medium text-gray-900">{{ $t('admin.receptionList') }}</h3>
          <p class="mt-1 text-sm text-gray-500">{{ $t('admin.receptionAssociated') }}</p>
        </div>

        <div v-if="loading" class="border-t border-gray-200 px-4 py-6 text-sm text-gray-500">
          {{ $t('admin.loadingReception') }}
        </div>
        <div v-else-if="users.length === 0" class="border-t border-gray-200 px-4 py-6 text-sm text-gray-500">
          {{ $t('admin.noReceptionYet') }}
        </div>
        <ul v-else class="divide-y divide-gray-200 border-t border-gray-200">
          <li v-for="person in users" :key="person.id" class="px-4 py-4 sm:px-6">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0">
                <p class="text-sm font-medium text-gray-900">{{ person.name }}</p>
                <p class="text-sm text-gray-500">{{ person.email }}</p>
                <p v-if="person.phone" class="text-sm text-gray-500">{{ person.phone }}</p>
                <p v-if="person.isActive === false" class="mt-1 text-xs font-medium text-red-600">{{ $t('admin.inactive') }}</p>
              </div>
              <div class="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  class="inline-flex items-center justify-center rounded-md bg-indigo-100 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-200"
                  @click="openEdit(person)"
                >
                  {{ $t('common.edit') }}
                </button>
                <button
                  v-if="person.isActive !== false"
                  type="button"
                  class="inline-flex items-center justify-center rounded-md bg-red-100 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-200"
                  @click="personToDeactivate = person"
                >
                  {{ $t('admin.deactivate') }}
                </button>
                <button
                  v-else
                  type="button"
                  class="inline-flex items-center justify-center rounded-md bg-green-100 px-3 py-1.5 text-sm font-medium text-green-700 hover:bg-green-200"
                  @click="reactivate(person)"
                >
                  {{ $t('admin.reactivate') }}
                </button>
              </div>
            </div>
          </li>
        </ul>
      </div>
    </main>

    <div v-if="showForm" class="fixed inset-0 z-10 overflow-y-auto" role="dialog" aria-modal="true">
      <div class="flex min-h-screen items-end justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
        <div class="fixed inset-0 bg-gray-500/75" @click="closeForm"></div>
        <span class="hidden sm:inline-block sm:h-screen sm:align-middle" aria-hidden="true">&#8203;</span>
        <div class="inline-block w-full transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-left align-bottom shadow-xl sm:my-8 sm:max-w-lg sm:p-6 sm:align-middle">
          <h3 class="text-lg font-medium text-gray-900">
            {{ editing ? $t('admin.editReception') : $t('admin.addReception') }}
          </h3>
          <form class="mt-4 space-y-4" @submit.prevent="save">
            <div>
              <label class="block text-sm font-medium text-gray-700" for="reception-name">{{ $t('common.name') }}</label>
              <input id="reception-name" v-model="form.name" required type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700" for="reception-email">{{ $t('common.email') }}</label>
              <input id="reception-email" v-model="form.email" :readonly="editing" required type="email" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 read-only:bg-gray-50 sm:text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700" for="reception-phone">{{ $t('common.phone') }}</label>
              <input id="reception-phone" v-model="form.phone" type="tel" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
            </div>
            <template v-if="!editing">
              <div>
                <label class="block text-sm font-medium text-gray-700" for="reception-password">{{ $t('common.password') }}</label>
                <input id="reception-password" v-model="form.password" required minlength="6" type="password" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700" for="reception-confirm">{{ $t('common.confirmPassword') }}</label>
                <input id="reception-confirm" v-model="confirmPassword" required minlength="6" type="password" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
              </div>
            </template>
            <div v-else class="rounded-md bg-gray-50 p-3">
              <p class="text-sm text-gray-600">{{ $t('admin.passwordResetHint') }}</p>
              <button
                type="button"
                class="mt-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                :disabled="sendingReset || !form.email"
                @click="sendReset"
              >
                {{ sendingReset ? $t('admin.sendingPasswordReset') : $t('admin.sendPasswordReset') }}
              </button>
              <p v-if="resetSent" class="mt-2 text-sm text-green-700">{{ $t('admin.passwordResetSent') }}</p>
            </div>
            <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
            <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50" @click="closeForm">
                {{ $t('common.cancel') }}
              </button>
              <button type="submit" class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50" :disabled="isSaving">
                {{ isSaving ? $t('common.saving') : $t('common.save') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <div v-if="personToDeactivate" class="fixed inset-0 z-10 overflow-y-auto" role="dialog" aria-modal="true">
      <div class="flex min-h-screen items-end justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
        <div class="fixed inset-0 bg-gray-500/75" @click="personToDeactivate = null"></div>
        <span class="hidden sm:inline-block sm:h-screen sm:align-middle" aria-hidden="true">&#8203;</span>
        <div class="inline-block w-full transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-left align-bottom shadow-xl sm:my-8 sm:max-w-lg sm:p-6 sm:align-middle">
          <h3 class="text-lg font-medium text-gray-900">{{ $t('admin.deactivateReception') }}</h3>
          <p class="mt-2 text-sm text-gray-500">{{ $t('admin.deactivateReceptionMessage', { name: personToDeactivate.name }) }}</p>
          <div class="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50" @click="personToDeactivate = null">
              {{ $t('common.cancel') }}
            </button>
            <button type="button" class="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50" :disabled="isSaving" @click="deactivate">
              {{ $t('admin.deactivate') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../../stores/auth';
import Breadcrumb from '@/components/Breadcrumb.vue';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const loading = ref(true);
const error = ref('');
const formError = ref('');
const users = ref([]);
const showForm = ref(false);
const editing = ref(false);
const isSaving = ref(false);
const sendingReset = ref(false);
const resetSent = ref(false);
const confirmPassword = ref('');
const personToDeactivate = ref(null);

const form = reactive({
  id: '',
  name: '',
  email: '',
  phone: '',
  password: ''
});

const breadcrumbItems = computed(() => [
  { name: t('admin.dashboard'), path: '/admin' },
  { name: t('admin.reception'), path: '/admin/reception' }
]);

const resetForm = () => {
  form.id = '';
  form.name = '';
  form.email = '';
  form.phone = '';
  form.password = '';
  confirmPassword.value = '';
  formError.value = '';
  resetSent.value = false;
};

const fetchUsers = async () => {
  loading.value = true;
  error.value = '';
  try {
    const list = await authStore.getUsersByCompany('reception');
    users.value = [...list].sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }));
  } catch (err) {
    error.value = err.message || t('common.tryAgain');
  } finally {
    loading.value = false;
  }
};

const openAdd = () => {
  resetForm();
  editing.value = false;
  showForm.value = true;
};

const openEdit = (person) => {
  resetForm();
  editing.value = true;
  form.id = person.id;
  form.name = person.name || '';
  form.email = person.email || '';
  form.phone = person.phone || '';
  showForm.value = true;
};

const closeForm = () => {
  showForm.value = false;
  resetForm();
};

const creationErrorMessage = (err) => {
  if (err.code === 'auth/email-already-in-use') return t('auth.emailInUse');
  if (err.code === 'auth/weak-password') return t('auth.weakPassword');
  if (err.code === 'auth/invalid-email') return t('auth.invalidEmail');
  return err.message || t('common.tryAgain');
};

const save = async () => {
  if (isSaving.value) return;
  formError.value = '';

  if (!editing.value && form.password !== confirmPassword.value) {
    formError.value = t('auth.passwordsDontMatch');
    return;
  }

  isSaving.value = true;
  try {
    if (editing.value) {
      await authStore.updateUser(form.id, {
        name: form.name.trim(),
        phone: form.phone.trim()
      });
    } else {
      await authStore.createUserForCompany(form.email.trim(), form.password, 'reception', {
        name: form.name.trim(),
        phone: form.phone.trim()
      });
    }
    await fetchUsers();
    closeForm();
  } catch (err) {
    formError.value = creationErrorMessage(err);
  } finally {
    isSaving.value = false;
  }
};

const sendReset = async () => {
  if (!form.email || sendingReset.value) return;
  sendingReset.value = true;
  resetSent.value = false;
  formError.value = '';
  try {
    await authStore.sendPasswordReset(form.email);
    resetSent.value = true;
  } catch (err) {
    formError.value = err?.code === 'auth/user-not-found'
      ? t('admin.passwordResetUserNotFound')
      : (err?.message || t('admin.passwordResetFailed'));
  } finally {
    sendingReset.value = false;
  }
};

const deactivate = async () => {
  if (!personToDeactivate.value || isSaving.value) return;
  isSaving.value = true;
  error.value = '';
  try {
    await authStore.deleteUser(personToDeactivate.value.id);
    personToDeactivate.value = null;
    await fetchUsers();
  } catch (err) {
    error.value = err.message || t('common.tryAgain');
  } finally {
    isSaving.value = false;
  }
};

const reactivate = async (person) => {
  error.value = '';
  try {
    await authStore.reactivateUser(person.id);
    await fetchUsers();
  } catch (err) {
    error.value = err.message || t('common.tryAgain');
  }
};

onMounted(async () => {
  if (!authStore.isAdmin) {
    router.push('/');
    return;
  }
  await fetchUsers();
});
</script>
