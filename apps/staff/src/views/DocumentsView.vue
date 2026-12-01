<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Download } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import { openSignedUrl } from '@zoniq/shared/api/signedUrl'
import { notify } from '@zoniq/shared/composables/useUi'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const store = useAppStore()
const leaseId = ref(store.leases[0]?.id ?? null)
const checklist = ref([])
const categories = computed(() => store.document_categories ?? [])
const documents = computed(() => store.lease_documents ?? [])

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
usePageLoad({ leases: () => store.loadLeases({ page: 1 }) })

function download(document) {
  runAction(async () => {
    const data = await store.leaseDocumentDownload(leaseId.value, document.id)
    if (!openSignedUrl(data?.url)) throw { i18nKey: 'documents.empty' }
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
@media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
</style>
