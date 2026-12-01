<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRenterStore } from '../stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { openSignedUrl } from '@zoniq/shared/api/signedUrl'
import { renterResources } from '@zoniq/shared/api'
import { runAction } from '@zoniq/shared/composables/useAction'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = useRenterStore()
const documents = computed(() => store.documents ?? [])
usePageLoad({ documents: () => store.loadDocuments() })

async function download(document) {
  await runAction(async () => {
    const data = await renterResources.documents.scopedDownload(document.id)
    if (!openSignedUrl(data?.url)) return false
  })
}
</script>

<template>
  <div class="stack">
    <PageState :loading="store.isLoading('documents')" :error="store.apiError('documents')" :empty="store.isLoaded('documents') && !documents.length" />
    <h1>{{ t('renter.documents') }}</h1>
    <div class="card table-wrap">
      <table class="table">
        <thead><tr><th>{{ t('documents.name') }}</th><th>{{ t('documents.categories') }}</th><th>{{ t('documents.uploaded') }}</th><th></th></tr></thead>
        <tbody>
          <tr v-for="document in documents" :key="document.id">
            <td>{{ document.name ?? '—' }}</td>
            <td class="muted">{{ document.category ?? '—' }}</td>
            <td class="muted">{{ document.uploaded_at }}</td>
            <td><button class="btn btn-sm" type="button" @click="download(document)">{{ t('documents.download') }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <PaginationBar :meta="store.apiMeta('documents')" />
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
</style>
