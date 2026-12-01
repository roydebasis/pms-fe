<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRenterStore } from '../stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { formatDate } from '@zoniq/shared/utils/format'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = useRenterStore()
const events = computed(() => store.auditEvents ?? [])
usePageLoad({ auditEvents: () => store.loadAuditEvents() })
</script>

<template>
  <div class="stack">
    <h1>{{ t('nav.audit') }}</h1>
    <PageState :loading="store.isLoading('auditEvents')" :error="store.apiError('auditEvents')" :empty="store.isLoaded('auditEvents') && !events.length" />
    <div class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>{{ t('audit.event') }}</th>
            <th>{{ t('audit.actor') }}</th>
            <th>{{ t('audit.entity') }}</th>
            <th>{{ t('audit.when') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="event in events" :key="event.id">
            <td>{{ event.action }}</td>
            <td class="muted">{{ event.actor_type }} #{{ event.actor_id }}</td>
            <td class="muted">{{ event.entity_type }} #{{ event.entity_id }}</td>
            <td class="muted">{{ formatDate(event.occurred_at) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <PaginationBar :meta="store.apiMeta('auditEvents')" />
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
</style>
