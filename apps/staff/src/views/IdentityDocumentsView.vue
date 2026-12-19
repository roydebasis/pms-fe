<script setup>
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Download, Upload } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import { openSignedUrl } from '@zoniq/shared/api/signedUrl'
import { notify } from '@zoniq/shared/composables/useUi'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const store = useAppStore()
const leaseId = ref(store.leases[0]?.id ?? null)
const occupantId = ref(null)
const file = ref(null)
const metadata = ref(null)

// Pinned metadata fields may be null; show a translated fallback instead of
// rendering "null"/blank.
const display = (value) =>
  value === null || value === undefined || value === '' ? t('common.notAvailable') : value

usePageLoad({ leases: () => store.loadLeases({ page: 1 }) })

// Leases arrive after mount; seed the selector once they load.
watch(
  () => store.leases,
  (leases) => {
    if (!leaseId.value && leases.length) leaseId.value = leases[0].id
  },
  { immediate: true },
)

async function load() {
  if (!leaseId.value || !occupantId.value) return
  await runAction(async () => {
    const meta = await store.loadOccupantIdentity(leaseId.value, occupantId.value)
    // A 404 here means no document is uploaded yet — not a failed load.
    const link = await store.loadIdentityDocument(leaseId.value, occupantId.value).catch(() => null)
    metadata.value = { ...meta, url: link?.url ?? null }
  })
}

async function upload() {
  if (!leaseId.value || !occupantId.value || !file.value) {
    notify(t('identityDocuments.file'), 'error')
    return
  }
  const form = new FormData()
  form.append('file', file.value)
  await runAction(() => store.uploadIdentityDocument(leaseId.value, occupantId.value, form), 'identityDocuments.upload')
  await load()
}

async function download() {
  await runAction(async () => {
    const data = metadata.value ?? await store.loadIdentityDocument(leaseId.value, occupantId.value)
    if (!openSignedUrl(data?.url)) throw { i18nKey: 'identityDocuments.none' }
  })
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('route.identityDocumentsTitle') }}</h1>
        <p class="page-subtitle">{{ t('route.identityDocumentsSubtitle') }}</p>
      </div>
    </div>
    <div class="card card-pad">
      <div class="form-grid">
        <div class="field">
          <label class="field-label">{{ t('identityDocuments.lease') }}</label>
          <select v-model="leaseId" class="select">
            <option v-for="lease in store.leases" :key="lease.id" :value="lease.id">#{{ lease.id }}</option>
          </select>
        </div>
        <div class="field"><label class="field-label">{{ t('identityDocuments.occupant') }}</label><input v-model.number="occupantId" class="input" type="number" /></div>
        <div class="field" style="grid-column: 1 / -1"><label class="field-label">{{ t('identityDocuments.file') }}</label><input class="input" type="file" accept=".pdf,.jpg,.jpeg,.png" @change="file = $event.target.files?.[0]" /></div>
      </div>
      <p class="muted hint">{{ t('identityDocuments.hint') }}</p>
      <div class="actions">
        <button class="btn btn-primary" type="button" @click="upload"><Upload :size="15" /> {{ metadata ? t('identityDocuments.replace') : t('identityDocuments.upload') }}</button>
        <button class="btn" type="button" @click="load">{{ t('common.details') }}</button>
        <button class="btn" type="button" :disabled="!metadata?.url" @click="download"><Download :size="15" /> {{ t('identityDocuments.download') }}</button>
      </div>
      <p v-if="!metadata" class="muted">{{ t('identityDocuments.none') }}</p>
      <dl v-else class="meta">
        <div><dt>{{ t('identityDocuments.fileName') }}</dt><dd>{{ display(metadata.original_name) }}</dd></div>
        <div><dt>{{ t('identityDocuments.mime') }}</dt><dd>{{ display(metadata.mime) }}</dd></div>
        <div><dt>{{ t('documents.uploaded') }}</dt><dd>{{ display(metadata.uploaded_at) }}</dd></div>
      </dl>
    </div>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; }
.page-header { display: flex; align-items: center; justify-content: space-between; }
.page-title { font-size: 22px; font-weight: 750; }
.page-subtitle { color: var(--text-muted); font-size: 13px; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.hint { font-size: 12px; }
.actions { display: flex; gap: 8px; margin-top: 14px; }
.meta { display: flex; gap: 24px; margin-top: 14px; }
.meta dt { color: var(--text-muted); font-size: 11px; }
.meta dd { margin: 0; font-size: 13px; }
@media (max-width: 640px) { .form-grid { grid-template-columns: 1fr; } }
</style>
