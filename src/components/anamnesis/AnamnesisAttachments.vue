<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAnamnesisStore } from '@/stores/anamnesis';
import ConfirmModal from '@/components/ConfirmModal.vue';

const props = defineProps({
  anamnesisId: { type: String, default: null },
  studentId: { type: String, default: null },
  disabled: { type: Boolean, default: false }
});

const { t } = useI18n();
const anamnesisStore = useAnamnesisStore();

const items = ref([]);
const loading = ref(false);
const uploading = ref(false);
const error = ref('');
const fileInput = ref(null);
const viewer = ref(null);
const viewerUrl = ref('');
const thumbUrls = ref({});
const toDelete = ref(null);
const deleting = ref(false);

const canUpload = computed(() => !!props.anamnesisId && !props.disabled);

const formatSize = (bytes) => {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 ** 2).toFixed(1)} MB`;
};

const revokeUrl = (url) => {
  if (url) URL.revokeObjectURL(url);
};

const clearThumbs = () => {
  Object.values(thumbUrls.value).forEach(revokeUrl);
  thumbUrls.value = {};
};

const loadThumb = async (item) => {
  if (!props.anamnesisId || !item?.id || item.kind !== 'image') return;
  if (thumbUrls.value[item.id]) return;
  try {
    const blob = await anamnesisStore.fetchAttachmentBlob(props.anamnesisId, item.id);
    thumbUrls.value = {
      ...thumbUrls.value,
      [item.id]: URL.createObjectURL(blob)
    };
  } catch {
    /* thumbnail is optional */
  }
};

const load = async () => {
  clearThumbs();
  if (!props.anamnesisId) {
    items.value = [];
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    items.value = await anamnesisStore.listAttachments(props.anamnesisId);
    await Promise.all(items.value.map((item) => loadThumb(item)));
  } catch (err) {
    error.value = err.message || t('anamnesis.attachments.loadError');
  } finally {
    loading.value = false;
  }
};

const onPickFiles = async (event) => {
  const files = Array.from(event.target.files || []);
  event.target.value = '';
  if (!files.length || !canUpload.value) return;

  uploading.value = true;
  error.value = '';
  try {
    for (const file of files) {
      try {
        const uploaded = await anamnesisStore.uploadAttachment(props.anamnesisId, file, {
          studentId: props.studentId
        });
        items.value = [uploaded, ...items.value.filter((i) => i.id !== uploaded.id)];
        await loadThumb(uploaded);
      } catch (err) {
        if (err.message === 'FILE_TOO_LARGE') {
          error.value = t('anamnesis.attachments.tooLarge');
        } else if (err.message === 'FILE_TYPE_NOT_ALLOWED') {
          error.value = t('anamnesis.attachments.typeNotAllowed');
        } else {
          error.value = err.message || t('anamnesis.attachments.uploadError');
        }
      }
    }
  } finally {
    uploading.value = false;
  }
};

const openViewer = async (item) => {
  error.value = '';
  revokeUrl(viewerUrl.value);
  viewerUrl.value = '';
  viewer.value = item;
  try {
    const blob = await anamnesisStore.fetchAttachmentBlob(props.anamnesisId, item.id);
    viewerUrl.value = URL.createObjectURL(blob);
  } catch (err) {
    error.value = err.message || t('anamnesis.attachments.loadError');
    viewer.value = null;
  }
};

const closeViewer = () => {
  revokeUrl(viewerUrl.value);
  viewerUrl.value = '';
  viewer.value = null;
};

const downloadItem = async (item) => {
  error.value = '';
  try {
    const blob = await anamnesisStore.fetchAttachmentBlob(props.anamnesisId, item.id);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.name || 'file';
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    error.value = err.message || t('anamnesis.attachments.loadError');
  }
};

const confirmDelete = (item) => {
  toDelete.value = item;
};

const runDelete = async () => {
  if (!toDelete.value || !props.anamnesisId) return;
  deleting.value = true;
  error.value = '';
  try {
    await anamnesisStore.deleteAttachment(props.anamnesisId, toDelete.value);
    if (thumbUrls.value[toDelete.value.id]) {
      revokeUrl(thumbUrls.value[toDelete.value.id]);
      const next = { ...thumbUrls.value };
      delete next[toDelete.value.id];
      thumbUrls.value = next;
    }
    items.value = items.value.filter((i) => i.id !== toDelete.value.id);
    if (viewer.value?.id === toDelete.value.id) closeViewer();
    toDelete.value = null;
  } catch (err) {
    error.value = err.message || t('anamnesis.attachments.deleteError');
  } finally {
    deleting.value = false;
  }
};

watch(
  () => props.anamnesisId,
  () => {
    closeViewer();
    load();
  }
);

onMounted(load);

onBeforeUnmount(() => {
  clearThumbs();
  closeViewer();
});
</script>

<template>
  <section class="rounded-lg border border-gray-200 bg-gray-50 p-4">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-sm font-semibold text-gray-900">{{ t('anamnesis.attachments.title') }}</h3>
        <p class="mt-1 text-sm text-gray-600">{{ t('anamnesis.attachments.lead') }}</p>
      </div>
      <div class="flex flex-col items-stretch gap-1 sm:items-end">
        <input
          ref="fileInput"
          type="file"
          class="hidden"
          accept="image/*,application/pdf,.pdf,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif"
          multiple
          :disabled="!canUpload || uploading"
          @change="onPickFiles"
        />
        <button
          type="button"
          class="inline-flex min-h-10 items-center justify-center rounded-md border border-indigo-200 bg-white px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="!canUpload || uploading"
          @click="fileInput?.click()"
        >
          {{ uploading ? t('anamnesis.attachments.uploading') : t('anamnesis.attachments.add') }}
        </button>
        <p class="text-xs text-gray-500 sm:text-right">
          {{ t('anamnesis.attachments.limitHint') }}
        </p>
      </div>
    </div>

    <p v-if="!anamnesisId" class="mt-3 text-sm text-amber-800">
      {{ t('anamnesis.attachments.saveFirst') }}
    </p>
    <p v-if="error" class="mt-3 text-sm text-red-700">{{ error }}</p>
    <p v-if="loading" class="mt-3 text-sm text-gray-500">{{ t('common.loading') }}</p>

    <ul v-else-if="items.length" class="mt-4 grid gap-3 sm:grid-cols-2">
      <li
        v-for="item in items"
        :key="item.id"
        class="flex gap-3 rounded-md border border-gray-200 bg-white p-3"
      >
        <button
          type="button"
          class="h-16 w-16 shrink-0 overflow-hidden rounded bg-gray-100"
          :title="t('anamnesis.attachments.view')"
          @click="openViewer(item)"
        >
          <img
            v-if="item.kind === 'image' && thumbUrls[item.id]"
            :src="thumbUrls[item.id]"
            :alt="item.name"
            class="h-full w-full object-cover"
          />
          <span
            v-else
            class="flex h-full w-full items-center justify-center text-xs font-semibold uppercase text-gray-500"
          >
            {{ item.kind === 'pdf' ? 'PDF' : 'FILE' }}
          </span>
        </button>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium text-gray-900">{{ item.name }}</p>
          <p class="mt-0.5 text-xs text-gray-500">{{ formatSize(item.size) }}</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              class="text-xs font-medium text-indigo-700 hover:text-indigo-900"
              @click="openViewer(item)"
            >
              {{ t('anamnesis.attachments.view') }}
            </button>
            <button
              type="button"
              class="text-xs font-medium text-gray-600 hover:text-gray-900"
              @click="downloadItem(item)"
            >
              {{ t('anamnesis.attachments.download') }}
            </button>
            <button
              type="button"
              class="text-xs font-medium text-red-600 hover:text-red-800"
              :disabled="disabled || deleting"
              @click="confirmDelete(item)"
            >
              {{ t('common.delete') }}
            </button>
          </div>
        </div>
      </li>
    </ul>
    <p v-else-if="anamnesisId && !loading" class="mt-3 text-sm text-gray-500">
      {{ t('anamnesis.attachments.empty') }}
    </p>

    <div
      v-if="viewer"
      class="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-4"
      @click.self="closeViewer"
    >
      <div class="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
        <div class="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
          <p class="truncate text-sm font-medium text-gray-900">{{ viewer.name }}</p>
          <button
            type="button"
            class="rounded-md px-2 py-1 text-sm text-gray-600 hover:bg-gray-100"
            @click="closeViewer"
          >
            {{ t('common.close') }}
          </button>
        </div>
        <div class="flex-1 overflow-auto bg-gray-100 p-4">
          <p v-if="!viewerUrl" class="text-center text-sm text-gray-500">{{ t('common.loading') }}</p>
          <img
            v-else-if="viewer.kind === 'image'"
            :src="viewerUrl"
            :alt="viewer.name"
            class="mx-auto max-h-[70vh] max-w-full object-contain"
          />
          <iframe
            v-else-if="viewer.kind === 'pdf'"
            :src="viewerUrl"
            class="h-[70vh] w-full rounded border border-gray-200 bg-white"
            title="PDF"
          />
          <div v-else class="rounded bg-white p-6 text-center text-sm text-gray-600">
            <button
              type="button"
              class="font-medium text-indigo-700 underline"
              @click="downloadItem(viewer)"
            >
              {{ t('anamnesis.attachments.download') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <ConfirmModal
      :open="Boolean(toDelete)"
      :title="t('common.delete')"
      :message="t('anamnesis.attachments.confirmDelete', { name: toDelete?.name || '' })"
      :loading="deleting"
      @cancel="toDelete = null"
      @confirm="runDelete"
    />
  </section>
</template>
