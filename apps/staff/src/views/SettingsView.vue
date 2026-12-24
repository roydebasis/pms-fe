<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Building2, Sun, Moon, Check, Bell, KeyRound, Plus, Pencil, Trash2, Copy } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import { currentUser } from '@/composables/useAuth'
import { formatDate } from '@zoniq/shared/utils/format'
import { theme, toggleTheme, notify } from '@zoniq/shared/composables/useUi'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'
import { runAction } from '@zoniq/shared/composables/useAction'
import BaseModal from '@zoniq/shared/components/BaseModal.vue'
import PageState from '@zoniq/shared/components/PageState.vue'

const { t } = useI18n()
const store = useAppStore()
const org = computed(() => store.currentOrganization ?? {})

const showWorkspace = ref(false)
const editingWorkspace = ref(null)
const workspaceForm = ref(emptyWorkspace())
const showToken = ref(false)
const tokenForm = ref({ name: '' })
const issuedToken = ref('')
const targetUserId = computed(() => currentUser.value?.id ?? null)
const prefsForm = ref(emptyPrefs())

function emptyPrefs() {
  return {
    channels: { email: true, sms: false, push: true },
    categories: { rent_due: true, maintenance_updates: true, announcements: true },
  }
}

function applyPrefs(data) {
  prefsForm.value = {
    channels: { ...emptyPrefs().channels, ...(data?.channels ?? {}) },
    categories: { ...emptyPrefs().categories, ...(data?.categories ?? {}) },
  }
}

async function savePrefs() {
  if (!targetUserId.value) return
  const ok = await runAction(
    () => store.updateNotificationPreferences(targetUserId.value, prefsForm.value),
    'settings.prefsSaved',
  )
  if (ok) applyPrefs(store.notification_preferences)
}

watch(targetUserId, async (id) => {
  if (!id) return
  const ok = await runAction(() => store.loadNotificationPreferences(id))
  if (ok && store.notification_preferences) applyPrefs(store.notification_preferences)
}, { immediate: true })

function emptyWorkspace() {
  return { name: '', billing_email: '', display_currency: '' }
}

function openCreateWorkspace() {
  editingWorkspace.value = null
  workspaceForm.value = emptyWorkspace()
  showWorkspace.value = true
}

function openEditWorkspace() {
  editingWorkspace.value = org.value.id ?? null
  workspaceForm.value = {
    name: org.value.name ?? '',
    billing_email: org.value.billing_email ?? '',
    display_currency: org.value.display_currency ?? '',
  }
  showWorkspace.value = true
}

async function saveWorkspace() {
  if (!workspaceForm.value.name.trim()) {
    notify(t('settings.nameRequired'), 'error')
    return
  }
  const payload = {
    name: workspaceForm.value.name.trim(),
    billing_email: workspaceForm.value.billing_email.trim() || null,
    display_currency: workspaceForm.value.display_currency.trim() || null,
  }
  const ok = editingWorkspace.value
    ? await runAction(() => store.updateOrganization(editingWorkspace.value, payload), 'settings.workspaceUpdated')
    : await runAction(() => store.createOrganization(payload), 'settings.workspaceCreated')
  if (ok) showWorkspace.value = false
}

async function saveToken() {
  if (!tokenForm.value.name.trim()) return
  let created = ''
  const ok = await runAction(async () => {
    const result = await store.createPersonalAccessToken({ name: tokenForm.value.name.trim() })
    created = result?.token ?? ''
  }, 'settings.patCreated')
  if (ok) {
    showToken.value = false
    tokenForm.value = { name: '' }
    issuedToken.value = created
  }
}

async function revokeToken(token) {
  if (!window.confirm(t('settings.patRevokeConfirm'))) return
  await runAction(() => store.revokePersonalAccessToken(token.id), 'settings.patRevoked', 'info')
}

async function copyIssuedToken() {
  try {
    await navigator.clipboard.writeText(issuedToken.value)
    notify(t('settings.patCreated'), 'success')
  } catch {
    notify(t('settings.patOneTime'), 'error')
  }
}

usePageLoad({ personalAccessTokens: () => store.loadPersonalAccessTokens() })
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('settings.title') }}</h1>
        <p class="page-subtitle">{{ t('settings.subtitle') }}</p>
      </div>
      <button class="btn btn-primary" type="button" @click="openCreateWorkspace">
        <Plus :size="15" /> {{ t('settings.newWorkspace') }}
      </button>
    </div>

    <div class="settings-grid">
      <section class="card card-pad">
        <div class="settings-head">
          <span class="settings-icon"><Building2 :size="18" /></span>
          <div class="settings-head-body">
            <div><h2 class="section-title">{{ t('shell.workspace') }}</h2><p class="muted" style="font-size: 12px">{{ t('settings.workspaceHint') }}</p></div>
            <button class="btn btn-sm" type="button" @click="openEditWorkspace"><Pencil :size="13" /> {{ t('settings.editWorkspace') }}</button>
          </div>
        </div>
        <div class="detail-list">
          <div class="detail-row"><span class="detail-key">{{ t('settings.orgLabel') }}</span><span class="detail-val">{{ org.name }}</span></div>
          <div class="detail-row"><span class="detail-key">{{ t('settings.billingEmail') }}</span><span class="detail-val">{{ org.billing_email || '—' }}</span></div>
          <div class="detail-row"><span class="detail-key">{{ t('settings.displayCurrency') }}</span><span class="detail-val">{{ org.display_currency || '—' }}</span></div>
          <div class="detail-row"><span class="detail-key">{{ t('settings.plan') }}</span><span class="detail-val">{{ org.plan }}</span></div>
          <div class="detail-row"><span class="detail-key">{{ t('settings.subscription') }}</span><span class="detail-val" style="color: var(--success); text-transform: capitalize">{{ t(`status.${org.subscription_status}`) }}</span></div>
          <div class="detail-row"><span class="detail-key">{{ t('settings.created') }}</span><span class="detail-val">{{ formatDate(org.created_at) }}</span></div>
          <div class="detail-row"><span class="detail-key">{{ t('settings.properties') }}</span><span class="detail-val">{{ store.orgProperties.length }}</span></div>
          <div class="detail-row"><span class="detail-key">{{ t('settings.teamMembers') }}</span><span class="detail-val">{{ store.orgUsers.filter((u) => u.role !== 'tenant').length }}</span></div>
        </div>
      </section>

      <section class="card card-pad">
        <div class="settings-head">
          <span class="settings-icon"><Sun :size="18" /></span>
          <div><h2 class="section-title">{{ t('settings.appearanceTitle') }}</h2><p class="muted" style="font-size: 12px">{{ t('settings.appearanceHint') }}</p></div>
        </div>
        <div class="theme-options">
          <button class="theme-option" :class="{ active: theme === 'light' }" @click="theme === 'light' || toggleTheme()">
            <div class="theme-preview light"><span></span><span></span><span></span></div>
            <div class="row justify-between" style="width: 100%"><strong>{{ t('settings.light') }}</strong><Check v-if="theme === 'light'" :size="16" class="primary-icon" /></div>
          </button>
          <button class="theme-option" :class="{ active: theme === 'dark' }" @click="theme === 'dark' || toggleTheme()">
            <div class="theme-preview dark"><span></span><span></span><span></span></div>
            <div class="row justify-between" style="width: 100%"><strong>{{ t('settings.dark') }}</strong><Check v-if="theme === 'dark'" :size="16" class="primary-icon" /></div>
          </button>
        </div>
        <div class="divider" style="margin: 20px 0"></div>
        <div v-if="targetUserId" class="prefs-block">
          <div class="row gap-10"><Bell :size="17" class="muted" /><div class="col"><strong style="font-size: 12.5px">{{ t('settings.notificationPrefsTitle') }}</strong><small class="subtle">{{ t('settings.notificationPrefsHint') }}</small></div></div>
          <div class="pref-group">
            <strong class="pref-heading">{{ t('settings.channels') }}</strong>
            <label class="pref-check"><input v-model="prefsForm.channels.email" type="checkbox" /> {{ t('settings.channelEmail') }}</label>
            <label class="pref-check"><input v-model="prefsForm.channels.sms" type="checkbox" /> {{ t('settings.channelSms') }}</label>
            <label class="pref-check"><input v-model="prefsForm.channels.push" type="checkbox" /> {{ t('settings.channelPush') }}</label>
          </div>
          <div class="pref-group">
            <strong class="pref-heading">{{ t('settings.categories') }}</strong>
            <label class="pref-check"><input v-model="prefsForm.categories.rent_due" type="checkbox" /> {{ t('settings.categoryRentDue') }}</label>
            <label class="pref-check"><input v-model="prefsForm.categories.maintenance_updates" type="checkbox" /> {{ t('settings.categoryMaintenanceUpdates') }}</label>
            <label class="pref-check"><input v-model="prefsForm.categories.announcements" type="checkbox" /> {{ t('settings.categoryAnnouncements') }}</label>
          </div>
          <button class="btn btn-sm btn-primary" type="button" @click="savePrefs">{{ t('common.save') }}</button>
        </div>
      </section>
    </div>

    <section class="card card-pad">
      <PageState :loading="store.isLoading('personalAccessTokens')" :error="store.apiError('personalAccessTokens')" />
      <div class="settings-head">
        <span class="settings-icon"><KeyRound :size="18" /></span>
        <div class="settings-head-body">
          <div><h2 class="section-title">{{ t('settings.patTitle') }}</h2><p class="muted" style="font-size: 12px">{{ t('settings.patHint') }}</p></div>
          <button class="btn btn-sm btn-primary" type="button" @click="showToken = true"><Plus :size="13" /> {{ t('settings.patNew') }}</button>
        </div>
      </div>

      <div v-if="issuedToken" class="token-banner">
        <p class="muted" style="font-size: 12px">{{ t('settings.patOneTime') }}</p>
        <div class="token-row">
          <input class="input" :value="issuedToken" readonly />
          <button class="btn btn-sm" type="button" @click="copyIssuedToken"><Copy :size="13" /></button>
          <button class="btn btn-ghost btn-sm" type="button" @click="issuedToken = ''">{{ t('common.close') }}</button>
        </div>
      </div>

      <p v-if="store.isLoaded('personalAccessTokens') && !store.personal_access_tokens.length" class="muted">{{ t('settings.patNone') }}</p>
      <div v-else class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>{{ t('settings.patName') }}</th>
              <th>{{ t('settings.patAbilities') }}</th>
              <th>{{ t('settings.patLastUsed') }}</th>
              <th>{{ t('settings.patCreatedAt') }}</th>
              <th class="num"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="token in store.personal_access_tokens" :key="token.id">
              <td><strong>{{ token.name }}</strong></td>
              <td><span v-for="ability in token.abilities ?? []" :key="ability" class="badge badge-neutral">{{ ability }}</span></td>
              <td class="muted">{{ formatDate(token.last_used_at) }}</td>
              <td class="muted">{{ formatDate(token.created_at) }}</td>
              <td class="row-actions">
                <button class="btn btn-sm btn-danger" type="button" :aria-label="t('settings.patRevoked')" @click="revokeToken(token)"><Trash2 :size="13" /></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <BaseModal :open="showWorkspace" :title="editingWorkspace ? t('settings.editWorkspace') : t('settings.newWorkspace')" @close="showWorkspace = false">
      <div class="form-grid">
        <div class="field"><label class="field-label">{{ t('settings.workspaceName') }}</label><input v-model="workspaceForm.name" class="input" /></div>
        <div class="field"><label class="field-label">{{ t('settings.billingEmail') }}</label><input v-model="workspaceForm.billing_email" class="input" type="email" /></div>
        <div class="field"><label class="field-label">{{ t('settings.displayCurrency') }}</label><input v-model="workspaceForm.display_currency" class="input" placeholder="BDT" /></div>
      </div>
      <template #footer>
        <button class="btn" type="button" @click="showWorkspace = false">{{ t('common.cancel') }}</button>
        <button class="btn btn-primary" type="button" @click="saveWorkspace">{{ t('common.save') }}</button>
      </template>
    </BaseModal>

    <BaseModal :open="showToken" :title="t('settings.patNew')" @close="showToken = false">
      <div class="field">
        <label class="field-label">{{ t('settings.patName') }}</label>
        <input v-model="tokenForm.name" class="input" />
      </div>
      <template #footer>
        <button class="btn" type="button" @click="showToken = false">{{ t('common.cancel') }}</button>
        <button class="btn btn-primary" type="button" :disabled="!tokenForm.name.trim()" @click="saveToken">{{ t('settings.patNew') }}</button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 18px; }
.page-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.page-title { font-size: 22px; font-weight: 750; }
.page-subtitle { color: var(--text-muted); font-size: 13px; }
.settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
.settings-head { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 18px; }
.settings-head-body { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; width: 100%; flex-wrap: wrap; }
.settings-icon { width: 38px; height: 38px; border-radius: 10px; display: grid; place-items: center; background: var(--primary-soft); color: var(--primary-text); flex: none; }
.settings-icon.danger { background: var(--danger-soft); color: var(--danger); }
.theme-options { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.theme-option { display: flex; flex-direction: column; align-items: center; gap: 9px; padding: 12px; border: 1px solid var(--border-strong); border-radius: 10px; background: var(--surface); font-size: 12.5px; }
.theme-option.active { border-color: var(--primary); box-shadow: 0 0 0 3px var(--ring); }
.theme-option strong { font-size: 12.5px; }
.primary-icon { color: var(--primary); }
.theme-preview { width: 100%; height: 74px; border-radius: 7px; padding: 8px; display: flex; flex-direction: column; gap: 5px; }
.theme-preview span { display: block; border-radius: 4px; }
.theme-preview.light { background: var(--surface-2); }
.theme-preview.light span:nth-child(1) { height: 12px; width: 45%; background: var(--border-strong); }
.theme-preview.light span:nth-child(2) { flex: 1; background: var(--surface); }
.theme-preview.light span:nth-child(3) { height: 10px; width: 70%; background: var(--border); }
.theme-preview.dark { background: var(--bg); }
.theme-preview.dark span:nth-child(1) { height: 12px; width: 45%; background: var(--border-strong); }
.theme-preview.dark span:nth-child(2) { flex: 1; background: var(--surface-2); }
.theme-preview.dark span:nth-child(3) { height: 10px; width: 70%; background: var(--border-strong); }
.token-code { padding: 3px 8px; border-radius: 5px; background: var(--surface-3); font-size: 11.5px; color: var(--text-muted); }
.token-banner { padding: 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface-2); margin-bottom: 14px; }
.token-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.token-row .input { flex: 1; min-width: 200px; }
.row-actions { display: flex; gap: 4px; justify-content: flex-end; }
.prefs-block { display: flex; flex-direction: column; gap: 12px; }
.pref-group { display: flex; flex-direction: column; gap: 7px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px; }
.pref-heading { font-size: 12px; }
.pref-check { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--text-muted); }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
@media (max-width: 900px) { .settings-grid { grid-template-columns: 1fr; } }
@media (max-width: 640px) { .form-grid { grid-template-columns: 1fr; } }
</style>
