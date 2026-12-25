<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRenterStore } from '../stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { openSignedUrl } from '@zoniq/shared/api/signedUrl'
import { runAction } from '@zoniq/shared/composables/useAction'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = useRenterStore()
const documents = computed(() => store.documents ?? [])
const leases = computed(() => store.leases ?? [])
const leaseDocuments = computed(() => store.leaseDocuments ?? [])
const leaseId = ref('')

usePageLoad({
  documents: () => store.loadDocuments(),
  leases: () => store.loadLeases(),
})

async function openLeaseDocs() {
  if (!leaseId.value) return
  await runAction(() => store.loadLeaseDocuments(Number(leaseId.value)))
}

async function downloadTenant(document) {
  await runAction(async () => {
    const data = await store.downloadTenantDocument(document.id)
    if (!openSignedUrl(data?.url)) return false
  })
}

async function downloadLeaseDocument(document) {
  await runAction(async () => {
    const data = await store.downloadLeaseDocument(document.id)
    if (!openSignedUrl(data?.url)) return false
  })
}
</script>

<template>
  <div class="stack">
    <h1>{{ t('renter.documents') }}</h1>

    <PageState :loading="store.isLoading('documents')" :error="store.apiError('documents')" :empty="store.isLoaded('documents') && !documents.length" />
    <div class="card table-wrap">
      <table class="table">
        <thead><tr><th>{{ t('documents.name') }}</th><th>{{ t('documents.categories') }}</th><th>{{ t('documents.uploaded') }}</th><th></th></tr></thead>
        <tbody>
          <tr v-for="document in documents" :key="document.id">
            <td>{{ document.name ?? '—' }}</td>
            <td class="muted">{{ document.category ?? '—' }}</td>
            <td class="muted">{{ document.uploaded_at }}</td>
            <td><button class="btn btn-sm" type="button" @click="downloadTenant(document)">{{ t('documents.download') }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <PaginationBar :meta="store.apiMeta('documents')" />

    <section class="stack">
      <h2>{{ t('renter.leaseDocuments') }}</h2>
      <div class="picker">
        <select v-model="leaseId" class="select">
          <option value="">{{ t('renter.selectLease') }}</option>
          <option v-for="lease in leases" :key="lease.id" :value="lease.id">
            {{ lease.property_name ?? '—' }} · {{ lease.unit_number ?? `#${lease.unit_id}` }}
          </option>
        </select>
        <button class="btn" type="button" :disabled="!leaseId" @click="openLeaseDocs">{{ t('common.viewAll') }}</button>
      </div>
      <PageState :loading="store.isLoading('leaseDocuments')" :error="store.apiError('leaseDocuments')" :empty="store.isLoaded('leaseDocuments') && !leaseDocuments.length" />
      <div v-if="leaseDocuments.length" class="card table-wrap">
        <table class="table">
          <thead><tr><th>{{ t('documents.name') }}</th><th>{{ t('documents.categories') }}</th><th>{{ t('documents.uploaded') }}</th><th></th></tr></thead>
          <tbody>
            <tr v-for="document in leaseDocuments" :key="document.id">
              <td>{{ document.name ?? '—' }}</td>
              <td class="muted">{{ document.category ?? '—' }}</td>
              <td class="muted">{{ document.uploaded_at }}</td>
              <td><button class="btn btn-sm" type="button" @click="downloadLeaseDocument(document)">{{ t('documents.download') }}</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
h2 { font-size: 17px; font-weight: 700; }
.picker { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.picker .select { flex: 1 1 200px; min-width: 0; max-width: 320px; }
</style>
