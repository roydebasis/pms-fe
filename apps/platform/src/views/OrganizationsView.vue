<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePlatformStore } from '../stores/app'
import { can } from '../composables/useAuth'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = usePlatformStore()
const organizations = computed(() => store.organizations ?? [])
usePageLoad({
  organizations: () => (can('platform.organizations.view') ? store.loadOrganizations() : Promise.resolve()),
})
</script>

<template>
  <div class="stack">
    <h1>{{ t('platform.organizations') }}</h1>
    <p v-if="!can('platform.organizations.view')" class="card card-pad muted">{{ t('platform.noAccess') }}</p>
    <template v-else>
      <PageState :loading="store.isLoading('organizations')" :error="store.apiError('organizations')" :empty="store.isLoaded('organizations') && !organizations.length" />
      <div class="card table-wrap">
        <table class="table">
          <thead><tr><th>ID</th><th>{{ t('settings.orgLabel') }}</th><th>{{ t('settings.plan') }}</th><th>{{ t('common.status') }}</th></tr></thead>
          <tbody>
            <tr v-for="org in organizations" :key="org.id">
              <td>#{{ org.id }}</td>
              <td>{{ org.name }}</td>
              <td>{{ org.plan_name ?? '—' }}</td>
              <td>{{ org.subscription_status ?? '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :meta="store.apiMeta('organizations')" />
    </template>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
</style>
