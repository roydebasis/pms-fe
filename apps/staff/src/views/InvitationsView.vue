<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Plus, SlidersHorizontal, X, RotateCcw, Ban, Copy } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import BaseModal from '@zoniq/shared/components/BaseModal.vue'
import StatusBadge from '@zoniq/shared/components/StatusBadge.vue'
import { formatDate } from '@zoniq/shared/utils/format'
import { notify } from '@zoniq/shared/composables/useUi'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const route = useRoute()
const store = useAppStore()

const search = ref(route.query.q || '')
watch(() => route.query.q, (value) => { search.value = value || '' })

const statusFilter = ref('all')
const advancedOpen = ref(false)
const showCreate = ref(false)
const token = ref('')

const statuses = ['not_invited', 'pending', 'accepted', 'declined', 'expired', 'cancelled']
const form = ref(emptyForm())

function emptyForm() {
  return { name: '', email: '', phone: '', lease_id: '' }
}

const activeFilterCount = computed(() => (statusFilter.value !== 'all' ? 1 : 0))

const filtered = computed(() => (store.orgInvitations ?? []).filter((item) => {
  const q = search.value.trim().toLowerCase()
  const text = `${item.name ?? ''} ${item.email ?? ''} ${item.phone ?? ''}`.toLowerCase()
  return (!q || text.includes(q))
    && (statusFilter.value === 'all' || item.status === statusFilter.value)
}))

function openCreate() {
  form.value = emptyForm()
  showCreate.value = true
}

function clearFilters() {
  statusFilter.value = 'all'
}

async function save() {
  if (!form.value.name || !form.value.email || !form.value.phone) {
    notify(t('invitations.required'), 'error')
    return
  }
  const payload = {
    name: form.value.name,
    email: form.value.email,
    phone: form.value.phone,
  }
  if (form.value.lease_id !== '') payload.lease_id = Number(form.value.lease_id)
  let issuedToken = ''
  const ok = await runAction(async () => {
    const result = await store.createInvitation(payload)
    issuedToken = result?.invitation_token ?? ''
  }, 'invitations.created')
  if (ok) {
    showCreate.value = false
    token.value = issuedToken
  }
}

async function resend(item) {
  let issuedToken = ''
  const ok = await runAction(async () => {
    const result = await store.resendInvitation(item.id)
    issuedToken = result?.invitation_token ?? ''
  }, 'invitations.resent')
  if (ok) token.value = issuedToken
}

async function cancel(item) {
  if (!window.confirm(t('invitations.cancelConfirm'))) return
  await runAction(() => store.cancelInvitation(item.id), 'invitations.cancelled', 'info')
}

async function copyToken() {
  try {
    await navigator.clipboard.writeText(token.value)
    notify(t('invitations.inviteToken'), 'success')
  } catch {
    notify(t('invitations.inviteToken'), 'error')
  }
}

usePageLoad({ invitations: () => store.loadInvitations() })
</script>

<template>
  <div class="page">
    <PageState
      :loading="store.isLoading('invitations')"
      :error="store.apiError('invitations')"
      :empty="store.isLoaded('invitations') && filtered.length === 0"
    />

    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('route.invitationsTitle') }}</h1>
        <p class="page-subtitle">{{ t('route.invitationsSubtitle') }}</p>
      </div>
      <button class="btn btn-primary" type="button" @click="openCreate">
        <Plus :size="15" /> {{ t('invitations.newInvitation') }}
      </button>
    </div>

    <div class="toolbar">
      <input v-model="search" class="input search-field" type="search" :placeholder="t('invitations.searchPlaceholder')" />
      <button class="btn btn-sm" :class="{ 'btn-primary': advancedOpen }" type="button" @click="advancedOpen = !advancedOpen">
        <SlidersHorizontal :size="15" /> {{ t('invitations.filters') }}
        <span v-if="activeFilterCount" class="filter-count">{{ activeFilterCount }}</span>
      </button>
      <button v-if="activeFilterCount" class="btn btn-ghost btn-sm" type="button" @click="clearFilters">
        <X :size="14" /> {{ t('invitations.clear') }}
      </button>
    </div>

    <div v-if="advancedOpen" class="filter-panel">
      <div class="filter-grid">
        <div class="field">
          <label class="field-label">{{ t('invitations.filterStatus') }}</label>
          <select v-model="statusFilter" class="select">
            <option value="all">{{ t('invitations.filterAll') }}</option>
            <option v-for="status in statuses" :key="status" :value="status">{{ t(`status.${status}`) }}</option>
          </select>
        </div>
      </div>
    </div>

    <div v-if="token" class="card card-pad token-banner">
      <label class="field-label">{{ t('invitations.inviteToken') }}</label>
      <p class="muted">{{ t('invitations.tokenHint') }}</p>
      <div class="token-row">
        <input class="input" :value="token" readonly />
        <button class="btn btn-sm" type="button" @click="copyToken"><Copy :size="13" /></button>
        <button class="btn btn-ghost btn-sm" type="button" @click="token = ''">{{ t('common.close') }}</button>
      </div>
    </div>

    <div class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>{{ t('invitations.name') }}</th>
            <th>{{ t('invitations.email') }}</th>
            <th>{{ t('invitations.phone') }}</th>
            <th>{{ t('invitations.invitationType') }}</th>
            <th>{{ t('common.status') }}</th>
            <th>{{ t('invitations.expiresAt') }}</th>
            <th class="num">{{ t('invitations.actions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in filtered" :key="item.id">
            <td>{{ item.name || '—' }}</td>
            <td class="muted">{{ item.email }}</td>
            <td class="muted">{{ item.phone || '—' }}</td>
            <td>{{ t(item.invitation_type === 'existing_renter' ? 'invitations.typeExistingRenter' : 'invitations.typeNewRenter') }}</td>
            <td><StatusBadge :status="item.status" /></td>
            <td class="muted">{{ formatDate(item.expires_at) }}</td>
            <td class="row-actions">
              <button
                v-if="item.status === 'pending' || item.status === 'expired'"
                class="btn btn-sm"
                type="button"
                :aria-label="t('invitations.resend')"
                @click="resend(item)"
              ><RotateCcw :size="13" /></button>
              <button
                v-if="item.status === 'pending'"
                class="btn btn-sm btn-danger"
                type="button"
                :aria-label="t('invitations.cancel')"
                @click="cancel(item)"
              ><Ban :size="13" /></button>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="store.isLoaded('invitations') && !filtered.length" class="muted empty-note">{{ t('invitations.noInvitations') }}</p>
    </div>

    <BaseModal :open="showCreate" :title="t('invitations.newInvitation')" @close="showCreate = false">
      <div class="form-grid">
        <div class="field">
          <label class="field-label">{{ t('invitations.name') }}</label>
          <input v-model="form.name" class="input" />
        </div>
        <div class="field">
          <label class="field-label">{{ t('invitations.email') }}</label>
          <input v-model="form.email" class="input" type="email" />
        </div>
        <div class="field">
          <label class="field-label">{{ t('invitations.phone') }}</label>
          <input v-model="form.phone" class="input" />
        </div>
        <div class="field">
          <label class="field-label">{{ t('invitations.lease') }}</label>
          <select v-model="form.lease_id" class="select">
            <option value="">{{ t('invitations.noLease') }}</option>
            <option v-for="lease in store.orgLeases" :key="lease.id" :value="lease.id">#{{ lease.id }}</option>
          </select>
        </div>
      </div>
      <template #footer>
        <button class="btn" type="button" @click="showCreate = false">{{ t('common.cancel') }}</button>
        <button class="btn btn-primary" type="button" @click="save">{{ t('invitations.newInvitation') }}</button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; }
.page-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.page-title { font-size: 22px; font-weight: 750; }
.page-subtitle { color: var(--text-muted); font-size: 13px; }
.toolbar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.search-field { max-width: 320px; }
.row-actions { display: flex; gap: 4px; justify-content: flex-end; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.token-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.token-row .input { flex: 1; min-width: 200px; }
.empty-note { padding: 16px; margin: 0; }
@media (max-width: 640px) { .form-grid { grid-template-columns: 1fr; } }
</style>
