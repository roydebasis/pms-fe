<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePlatformStore } from '../stores/app'
import { can } from '../composables/useAuth'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { formatDate } from '@zoniq/shared/utils/format'
import { runAction } from '@zoniq/shared/composables/useAction'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = usePlatformStore()
const grants = computed(() => store.grants ?? [])
usePageLoad({
  grants: () => (can('platform.support.grant') ? store.loadGrants() : Promise.resolve()),
})
</script>

<template>
  <div class="stack">
    <h1>{{ t('platform.support') }}</h1>
    <p v-if="!can('platform.support.grant')" class="card card-pad muted">{{ t('platform.noAccess') }}</p>
    <template v-else>
      <PageState :loading="store.isLoading('grants')" :error="store.apiError('grants')" :empty="store.isLoaded('grants') && !grants.length" />
      <div class="card table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>{{ t('platform.organization') }}</th>
              <th>{{ t('platform.reason') }}</th>
              <th>{{ t('platform.expiresAt') }}</th>
              <th>{{ t('common.status') }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="grant in grants" :key="grant.id">
              <td>#{{ grant.id }}</td>
              <td>{{ grant.organization_id }}</td>
              <td>{{ grant.reason ?? '—' }}</td>
              <td class="muted">{{ formatDate(grant.expires_at) }}</td>
              <td>{{ grant.is_active ? t('status.active') : t('status.inactive') }}</td>
              <td>
                <button
                  v-if="grant.is_active && can('platform.support.revoke')"
                  class="btn btn-sm btn-danger"
                  type="button"
                  @click="runAction(() => store.revokeGrant(grant.id), 'platform.revoke', 'info')"
                >{{ t('platform.revoke') }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :meta="store.apiMeta('grants')" />
    </template>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
</style>
