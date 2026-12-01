<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { formatDate } from '@zoniq/shared/utils/format'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const store = useAppStore()

const events = computed(() => store.audit_events ?? [])
const eventName = (event) => event.action ?? event.event_type ?? '—'
const eventDate = (event) => event.occurred_at ?? event.created_at

function setPage(page) {
  router.push({ query: { ...route.query, page: String(page) } })
}

usePageLoad({
  auditEvents: () => store.loadAuditEvents({ page: Number(route.query.page) || 1, q: route.query.q }),
})
</script>

<template>
  <div class="page">
    <PageState
      :loading="store.isLoading('auditEvents')"
      :error="store.apiError('auditEvents')"
      :empty="store.isLoaded('auditEvents') && events.length === 0"
    />
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('route.auditTitle') }}</h1>
        <p class="page-subtitle">{{ t('audit.live') }}</p>
      </div>
    </div>
    <div class="card table-wrap">
      <table class="table">
        <thead><tr><th>{{ t('audit.event') }}</th><th>{{ t('audit.when') }}</th></tr></thead>
        <tbody>
          <tr v-for="(event, index) in events" :key="event.id ?? index">
            <td><strong>{{ eventName(event) }}</strong></td>
            <td class="muted">{{ formatDate(eventDate(event)) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <PaginationBar :meta="store.apiMeta('auditEvents')" :model-value="Number(route.query.page) || 1" @update:model-value="setPage" />
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; }
.page-header { display: flex; align-items: center; justify-content: space-between; }
.page-title { font-size: 22px; font-weight: 750; }
.page-subtitle { color: var(--text-muted); font-size: 13px; }
</style>
