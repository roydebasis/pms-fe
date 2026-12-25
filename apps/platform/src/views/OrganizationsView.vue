<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePlatformStore } from '../stores/app'
import { can } from '../composables/useAuth'
import BaseModal from '@zoniq/shared/components/BaseModal.vue'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { formatDate } from '@zoniq/shared/utils/format'
import { notify } from '@zoniq/shared/composables/useUi'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = usePlatformStore()
const organizations = computed(() => store.organizations ?? [])
const detail = computed(() => store.organization)
const open = ref(false)
usePageLoad({
  organizations: () => (can('platform.organizations.view') ? store.loadOrganizations() : Promise.resolve()),
})

async function showDetail(org) {
  try {
    await store.loadOrganization(org.id)
    open.value = true
  } catch (error) {
    notify(t(error?.i18nKey ?? 'errors.SERVER_ERROR'), 'error')
  }
}
</script>

<template>
  <div class="stack">
    <h1>{{ t('platform.organizations') }}</h1>
    <p v-if="!can('platform.organizations.view')" class="card card-pad muted">{{ t('platform.noAccess') }}</p>
    <template v-else>
      <PageState :loading="store.isLoading('organizations')" :error="store.apiError('organizations')" :empty="store.isLoaded('organizations') && !organizations.length" />
      <div class="card table-wrap">
        <table class="table">
          <thead><tr><th>ID</th><th>{{ t('settings.orgLabel') }}</th><th>{{ t('settings.plan') }}</th><th>{{ t('common.status') }}</th><th></th></tr></thead>
          <tbody>
            <tr v-for="org in organizations" :key="org.id">
              <td>#{{ org.id }}</td>
              <td>{{ org.name }}</td>
              <td>{{ org.plan_name ?? '—' }}</td>
              <td>{{ org.subscription_status ?? '—' }}</td>
              <td><button class="btn btn-sm" type="button" @click="showDetail(org)">{{ t('platform.details') }}</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :meta="store.apiMeta('organizations')" />
    </template>

    <BaseModal :open="open" :title="t('platform.details')" @close="open = false">
      <dl v-if="detail" class="detail">
        <dt>ID</dt><dd>#{{ detail.id }}</dd>
        <dt>{{ t('settings.orgLabel') }}</dt><dd>{{ detail.name }}</dd>
        <dt>Slug</dt><dd>{{ detail.slug }}</dd>
        <dt>{{ t('platform.billingEmail') }}</dt><dd>{{ detail.billing_email ?? '—' }}</dd>
        <dt>{{ t('platform.subscription') }}</dt><dd>{{ detail.subscription_status ?? '—' }}</dd>
        <dt>{{ t('platform.planName') }}</dt><dd>{{ detail.plan_name ?? '—' }}</dd>
        <dt>{{ t('platform.trialEnds') }}</dt><dd>{{ detail.trial_ends_at ? formatDate(detail.trial_ends_at) : '—' }}</dd>
      </dl>
    </BaseModal>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
.detail { display: grid; grid-template-columns: max-content 1fr; gap: 8px 16px; margin: 0; font-size: 13px; }
.detail dt { color: var(--text-muted); }
.detail dd { margin: 0; min-width: 0; overflow-wrap: anywhere; }
@media (max-width: 480px) {
  .detail { grid-template-columns: 1fr; gap: 4px; }
  .detail dd { margin-bottom: 8px; }
}
</style>
