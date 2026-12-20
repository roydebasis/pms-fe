<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Download, Upload } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import { openSignedUrl } from '@zoniq/shared/api/signedUrl'
import { notify } from '@zoniq/shared/composables/useUi'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const store = useAppStore()
const leaseId = ref(store.leases[0]?.id ?? null)
const propertyId = ref(store.orgProperties[0]?.id ?? null)
const renterId = ref(null)
const checklist = ref([])
const categories = computed(() => store.document_categories ?? [])
const documents = computed(() => store.lease_documents ?? [])
const propertyDocuments = computed(() => store.property_documents ?? [])
const tenantDocuments = computed(() => store.tenant_documents ?? [])
// OrganizationRenter rows keep the pinned {renter} id on the mapped user.
const tenants = computed(() => store.users.filter((user) => user.renter_id))

async function refresh() {
  if (!leaseId.value) return
  try {
    checklist.value = await store.loadDocumentChecklist(leaseId.value)
    await store.loadLeaseDocuments(leaseId.value)
  } catch (error) {
    notify(t(error?.i18nKey ?? 'errors.SERVER_ERROR'), 'error')
  }
}

onMounted(() => store.loadDocumentCategories().catch((error) => {
  notify(t(error?.i18nKey ?? 'errors.SERVER_ERROR'), 'error')
}))
watch(() => store.leases, (leases) => {
  if (!leaseId.value && leases?.length) leaseId.value = leases[0].id
}, { immediate: true })
watch(leaseId, refresh, { immediate: true })
usePageLoad({
  properties: () => store.loadProperties({ page: 1 }),
  tenants: () => store.loadTenants({ page: 1 }),
  leases: () => store.loadLeases({ page: 1 }),
})

function download(document) {
  runAction(async () => {
    const data = await store.leaseDocumentDownload(leaseId.value, document.id)
    if (!openSignedUrl(data?.url)) throw { i18nKey: 'documents.empty' }
  })
}

function refreshPropertyDocs() {
  if (propertyId.value) void runAction(() => store.loadPropertyDocuments(propertyId.value))
}

function refreshTenantDocs() {
  if (renterId.value) void runAction(() => store.loadTenantDocuments(renterId.value))
}

watch(() => store.orgProperties, (list) => {
  if (!propertyId.value && list.length) propertyId.value = list[0].id
}, { immediate: true })
watch(tenants, (list) => {
  if (!renterId.value && list.length) renterId.value = list[0].renter_id
}, { immediate: true })
watch(propertyId, refreshPropertyDocs, { immediate: true })
watch(renterId, refreshTenantDocs, { immediate: true })

async function uploadDocument(kind, event) {
  const file = event.target.files?.[0]
  if (!file) return
  const form = new FormData()
  form.append('file', file)
  await runAction(
    () => (kind === 'property'
      ? store.uploadPropertyDocument(propertyId.value, form)
      : store.uploadTenantDocument(renterId.value, form)),
    'documents.documentUploaded',
  )
  event.target.value = ''
}

function downloadDocument(kind, item) {
  runAction(async () => {
    const data = kind === 'property'
      ? await store.propertyDocumentDownload(propertyId.value, item.id)
      : await store.tenantDocumentDownload(renterId.value, item.id)
    if (!openSignedUrl(data?.url)) notify(t('documents.empty'), 'error')
  })
}
</script>

<template>
  <div class="page">
    <PageState
      :loading="store.isLoading('documents')"
      :error="store.apiError('documents')"
      :empty="store.isLoaded('documents') && documents.length === 0"
    />
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('route.documentsTitle') }}</h1>
        <p class="page-subtitle">{{ t('route.documentsSubtitle') }}</p>
      </div>
      <select v-model="leaseId" class="select" :aria-label="t('documents.selectLease')">
        <option v-for="lease in store.leases" :key="lease.id" :value="lease.id">#{{ lease.id }}</option>
      </select>
    </div>

    <div class="grid">
      <section class="card card-pad">
        <h2 class="section-title">{{ t('documents.categories') }}</h2>
        <ul class="list">
          <li v-for="category in categories" :key="category.value">
            <span class="badge" :class="category.visibility === 'staff_only' ? 'badge-violet' : 'badge-primary'">{{ category.label }}</span>
            <small class="muted">{{ category.visibility === 'staff_only' ? t('documents.staffOnly') : t('documents.shared') }}</small>
          </li>
        </ul>
      </section>

      <section class="card card-pad">
        <h2 class="section-title">{{ t('documents.checklist') }}</h2>
        <p class="muted hint">{{ t('documents.checklistHint') }}</p>
        <ul class="list">
          <li v-for="item in checklist" :key="item.type">
            <strong>{{ item.label }}</strong>
            <span class="badge" :class="item.uploaded ? 'badge-success' : 'badge-neutral'">
              {{ item.uploaded ? `${t('documents.uploaded')} (${item.count})` : t('documents.missing') }}
            </span>
          </li>
        </ul>
      </section>
    </div>

    <div class="card table-wrap">
      <table class="table">
        <thead><tr><th>{{ t('documents.categories') }}</th><th>{{ t('documents.uploaded') }}</th><th></th></tr></thead>
        <tbody>
          <tr v-for="document in documents" :key="document.id">
            <td>{{ document.type || document.category || '—' }}</td>
            <td class="muted">{{ document.uploaded_at }}</td>
            <td><button class="btn btn-sm" type="button" @click="download(document)"><Download :size="13" /> {{ t('documents.download') }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>

    <section class="card card-pad">
      <div class="row justify-between wrap gap-10" style="margin-bottom: 10px">
        <h2 class="section-title">{{ t('documents.propertyDocuments') }}</h2>
        <div class="row gap-8 wrap">
          <select v-model="propertyId" class="select" :aria-label="t('documents.selectProperty')">
            <option v-for="property in store.orgProperties" :key="property.id" :value="property.id">{{ property.name }}</option>
          </select>
          <label class="btn btn-sm" :aria-label="t('documents.uploadDocument')">
            <Upload :size="14" /> {{ t('documents.uploadDocument') }}
            <input class="visually-hidden" type="file" accept=".pdf,.jpg,.jpeg,.png" :disabled="!propertyId" @change="uploadDocument('property', $event)" />
          </label>
        </div>
      </div>
      <div v-if="propertyDocuments.length" class="table-wrap">
        <table class="table">
          <thead><tr><th>{{ t('documents.colName') }}</th><th>{{ t('documents.uploaded') }}</th><th></th></tr></thead>
          <tbody>
            <tr v-for="item in propertyDocuments" :key="item.id">
              <td>{{ item.name || '—' }}</td>
              <td class="muted">{{ item.uploaded_at }}</td>
              <td><button class="btn btn-sm" type="button" @click="downloadDocument('property', item)"><Download :size="13" /> {{ t('documents.download') }}</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="muted">{{ t('documents.noPropertyDocuments') }}</p>
    </section>

    <section class="card card-pad">
      <div class="row justify-between wrap gap-10" style="margin-bottom: 10px">
        <h2 class="section-title">{{ t('documents.tenantDocuments') }}</h2>
        <div class="row gap-8 wrap">
          <select v-model="renterId" class="select" :aria-label="t('documents.selectTenant')">
            <option v-for="tenant in tenants" :key="tenant.renter_id" :value="tenant.renter_id">{{ tenant.name }}</option>
          </select>
          <label class="btn btn-sm" :aria-label="t('documents.uploadDocument')">
            <Upload :size="14" /> {{ t('documents.uploadDocument') }}
            <input class="visually-hidden" type="file" accept=".pdf,.jpg,.jpeg,.png" :disabled="!renterId" @change="uploadDocument('tenant', $event)" />
          </label>
        </div>
      </div>
      <div v-if="tenantDocuments.length" class="table-wrap">
        <table class="table">
          <thead><tr><th>{{ t('documents.colName') }}</th><th>{{ t('documents.uploaded') }}</th><th></th></tr></thead>
          <tbody>
            <tr v-for="item in tenantDocuments" :key="item.id">
              <td>{{ item.name || '—' }}</td>
              <td class="muted">{{ item.uploaded_at }}</td>
              <td><button class="btn btn-sm" type="button" @click="downloadDocument('tenant', item)"><Download :size="13" /> {{ t('documents.download') }}</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="muted">{{ t('documents.noTenantDocuments') }}</p>
    </section>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; }
.page-header { display: flex; align-items: center; justify-content: space-between; }
.page-title { font-size: 22px; font-weight: 750; }
.page-subtitle { color: var(--text-muted); font-size: 13px; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.list { list-style: none; padding: 0; margin: 12px 0 0; display: flex; flex-direction: column; gap: 8px; }
.list li { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.hint { font-size: 12px; }
.visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
</style>
