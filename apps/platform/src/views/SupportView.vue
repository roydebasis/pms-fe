<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePlatformStore } from '../stores/app'
import { can, currentAdmin } from '../composables/useAuth'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { formatDate } from '@zoniq/shared/utils/format'
import { runAction } from '@zoniq/shared/composables/useAction'
import { notify } from '@zoniq/shared/composables/useUi'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = usePlatformStore()
const grants = computed(() => store.grants ?? [])

const form = ref({ organization_id: '', lease_id: '', expires_at: '', reason: '' })

usePageLoad({
  grants: () => (can('platform.support.grant') ? store.loadGrants() : Promise.resolve()),
})

async function submit() {
  if (!form.value.organization_id || !form.value.expires_at || !form.value.reason.trim()) {
    notify(t('platform.requiredFields'), 'error')
    return
  }
  const payload = {
    platform_admin_id: currentAdmin.value?.id,
    organization_id: Number(form.value.organization_id),
    expires_at: form.value.expires_at,
    reason: form.value.reason.trim(),
  }
  if (form.value.lease_id) payload.lease_id = Number(form.value.lease_id)
  if (payload.platform_admin_id == null) {
    notify(t('errors.SERVER_ERROR'), 'error')
    return
  }
  const saved = await runAction(() => store.createGrant(payload), 'platform.grantCreated')
  if (saved) form.value = { organization_id: '', lease_id: '', expires_at: '', reason: '' }
}
</script>

<template>
  <div class="stack">
    <h1>{{ t('platform.support') }}</h1>
    <p v-if="!can('platform.support.grant')" class="card card-pad muted">{{ t('platform.noAccess') }}</p>
    <template v-else>
      <section class="card card-pad form">
        <div class="row">
          <div class="col">
            <label class="field-label">{{ t('platform.organizationId') }}</label>
            <input v-model="form.organization_id" class="input" type="number" min="1" />
          </div>
          <div class="col">
            <label class="field-label">{{ t('platform.leaseId') }} <span class="muted">({{ t('platform.optional') }})</span></label>
            <input v-model="form.lease_id" class="input" type="number" min="1" />
          </div>
        </div>
        <div class="row">
          <div class="col">
            <label class="field-label">{{ t('platform.expiresAt') }}</label>
            <input v-model="form.expires_at" class="input" type="datetime-local" />
          </div>
          <div class="col">
            <label class="field-label">{{ t('platform.reason') }}</label>
            <input v-model="form.reason" class="input" maxlength="500" />
          </div>
        </div>
        <button class="btn btn-primary" type="button" @click="submit">{{ t('platform.createGrant') }}</button>
      </section>

      <PageState :loading="store.isLoading('grants')" :error="store.apiError('grants')" :empty="store.isLoaded('grants') && !grants.length" />
      <div class="card table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>{{ t('platform.organization') }}</th>
              <th>{{ t('platform.leaseId') }}</th>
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
              <td>{{ grant.lease_id ?? '—' }}</td>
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
.form { display: flex; flex-direction: column; gap: 10px; }
.row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.col { display: flex; flex-direction: column; gap: 6px; }
@media (max-width: 700px) { .row { grid-template-columns: 1fr; } }
</style>
