<script setup>
import { computed, ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Search, Plus, UserPlus, ShieldCheck, Mail, Pencil, Trash2 } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { runAction } from '@zoniq/shared/composables/useAction'
import StatusBadge from '@zoniq/shared/components/StatusBadge.vue'
import DetailDrawer from '@zoniq/shared/components/DetailDrawer.vue'
import BaseModal from '@zoniq/shared/components/BaseModal.vue'
import { initials, titleCase } from '@zoniq/shared/utils/format'
import { notify } from '@zoniq/shared/composables/useUi'

const { t } = useI18n()
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const store = useAppStore()
const route = useRoute()
const router = useRouter()
const search = ref(route.query.q || '')
watch(() => route.query.q, (value) => { search.value = value || '' })
const roleFilter = ref('all')
const typeFilter = ref('all')
const selected = ref(null)
const showInvite = ref(false)
const showRole = ref(false)
const roleForm = ref({ role_id: null })
const showEdit = ref(false)
const editForm = ref({ name: '', email: '', phone: '' })
const statusForm = ref('active')

const statusOptions = ['active', 'inactive', 'suspended']
watch(selected, (user) => { if (user) statusForm.value = user.status ?? 'active' })
const form = ref({ name: '', email: '', password: '', password_confirmation: '', role: 'property_manager' })

const teamRoles = ['admin', 'property_manager', 'maintenance', 'accountant', 'viewer']

const roleKeys = {
  admin: 'users.roleAdmin',
  property_manager: 'users.rolePropertyManager',
  maintenance: 'users.roleMaintenance',
  accountant: 'users.roleAccountant',
  viewer: 'users.roleViewer',
  tenant: 'users.roleTenant',
}
const roleLabel = (role) => (roleKeys[role] ? t(roleKeys[role]) : titleCase(role))

const namedRoleKeys = {
  Admin: 'users.roleAdmin',
  'Property manager': 'users.rolePropertyManager',
  Maintenance: 'users.roleMaintenance',
  Accountant: 'users.roleAccountant',
  Viewer: 'users.roleViewer',
  Tenant: 'users.roleTenant',
}

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return store.orgUsers.filter((user) => {
    const text = `${user.name} ${user.email}`.toLowerCase()
    const isTeam = teamRoles.includes(user.role)
    return (!q || text.includes(q))
      && (roleFilter.value === 'all' || user.role === roleFilter.value)
      && (typeFilter.value === 'all' || (typeFilter.value === 'team' ? isTeam : !isTeam))
  })
})

const roleFor = (userId) => store.model_has_role.find((mr) => mr.model_id === userId)?.role_id
const roleName = (userId) => {
  const name = store.roles.find((r) => r.id === roleFor(userId))?.name
  if (!name) return roleLabel(userRoleFallback(userId))
  return namedRoleKeys[name] ? t(namedRoleKeys[name]) : name
}
function userRoleFallback(userId) {
  return store.users.find((u) => u.id === userId)?.role || 'viewer'
}
const permissionCount = (userId) => {
  const rid = roleFor(userId)
  return rid ? store.role_has_permission.filter((rp) => rp.role_id === rid).length : 0
}

const drawerFields = computed(() => {
  const u = selected.value
  if (!u) return []
  return [
    { label: t('users.fieldEmail'), value: u.email },
    { label: t('users.fieldRole'), value: roleLabel(u.role) },
    { label: t('users.fieldUserType'), value: teamRoles.includes(u.role) ? t('users.teamMember') : t('users.resident') },
    { label: t('common.status'), value: t(`status.${u.status}`), tone: u.status === 'active' ? 'success' : 'danger' },
    { label: t('users.fieldPlatformAdmin'), value: u.is_platform_admin ? t('users.yes') : t('users.no') },
    { label: t('users.fieldRolePermissions'), value: permissionCount(u.id) },
  ]
})

const roleDisplayName = (role) => (namedRoleKeys[role.name] ? t(namedRoleKeys[role.name]) : titleCase(role.name))

function openEditUser(user) {
  editForm.value = {
    name: user.name ?? '',
    email: user.email ?? '',
    phone: user.phone ?? '',
  }
  showEdit.value = true
}

async function saveStatus() {
  if (!selected.value || statusForm.value === selected.value.status) return
  const ok = await runAction(
    () => store.updateUserStatus(selected.value.id, statusForm.value),
    'users.statusUpdated',
  )
  if (ok) selected.value = { ...selected.value, status: statusForm.value }
}

async function saveEditUser() {
  if (!selected.value || !editForm.value.name.trim() || !editForm.value.email.includes('@')) {
    notify(t('users.enterValid'), 'error')
    return
  }
  const ok = await runAction(() => store.updateUser(selected.value.id, {
    name: editForm.value.name.trim(),
    email: editForm.value.email.trim(),
    phone: editForm.value.phone.trim() || null,
  }), 'users.userUpdated')
  if (ok) showEdit.value = false
}

async function removeUser(user) {
  if (!window.confirm(t('users.removeConfirm'))) return
  await runAction(() => store.deleteUser(user.id), 'users.userRemoved', 'info')
}

function openRole(user) {
  const current = store.roles.find((role) => role.name === user.role)
  roleForm.value = { role_id: current?.id ?? store.roles[0]?.id ?? null }
  showRole.value = true
}

async function saveRole() {
  if (!selected.value || !roleForm.value.role_id) {
    notify(t('users.roleRequired'), 'error')
    return
  }
  if (await runAction(
    () => store.assignUserRole(selected.value.id, roleForm.value.role_id),
    'users.roleAssigned',
  )) {
    showRole.value = false
  }
}

async function inviteUser() {
  if (!form.value.name.trim() || !form.value.email.includes('@') || !form.value.password) {
    notify(t('users.enterValid'), 'error')
    return
  }
  if (await runAction(() => store.createUser(form.value), 'users.userInvited')) {
    showInvite.value = false
    form.value = { name: '', email: '', password: '', password_confirmation: '', role: 'property_manager' }
  }
}
usePageLoad({
  users: () => store.loadUsers({ page: Number(route.query.page) || 1, q: route.query.q }),
  roles: () => store.loadRoles({ page: Number(route.query.page) || 1, q: route.query.q }),
})
function setPage(page) {
  router.push({ query: { ...route.query, page: String(page) } })
}
</script>

<template>
  <div class="page">
    <PageState :loading="store.isLoading('users')" :error="store.apiError('users')" :empty="store.isLoaded('users') && store.orgUsers.length === 0" />
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('users.title') }}</h1>
        <p class="page-subtitle">{{ t('users.subtitle', { organization: store.currentOrganization?.name }) }}</p>
      </div>
      <button class="btn btn-primary" @click="showInvite = true"><UserPlus :size="16" /> {{ t('users.inviteUser') }}</button>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="search-field" style="flex: 1; min-width: 220px">
          <Search :size="15" />
          <input v-model="search" class="input" :placeholder="t('users.searchPlaceholder')" />
        </div>
        <select v-model="typeFilter" class="select" style="width: 145px">
          <option value="all">{{ t('users.everyone') }}</option>
          <option value="team">{{ t('users.teamMembers') }}</option>
          <option value="resident">{{ t('users.residents') }}</option>
        </select>
        <select v-model="roleFilter" class="select" style="width: 165px">
          <option value="all">{{ t('users.allRoles') }}</option>
          <option v-for="role in [...teamRoles, 'tenant']" :key="role" :value="role">{{ roleLabel(role) }}</option>
        </select>
      </div>

      <div v-if="filtered.length" class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>{{ t('users.colUser') }}</th>
              <th>{{ t('users.colEmail') }}</th>
              <th>{{ t('users.colRole') }}</th>
              <th>{{ t('users.colType') }}</th>
              <th>{{ t('common.status') }}</th>
              <th class="num">{{ t('users.colPermissions') }}</th>
              <th style="width: 100px">{{ t('users.colActions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in filtered" :key="user.id" class="clickable" @click="selected = user">
              <td>
                <div class="row gap-10">
                  <span class="avatar" :style="{ background: user.avatar_color || 'var(--avatar-fallback)' }">{{ initials(user.name) }}</span>
                  <div class="col"><strong>{{ user.name }}</strong><small class="subtle">{{ user.is_platform_admin ? t('users.platformAdmin') : `#${user.id}` }}</small></div>
                </div>
              </td>
              <td class="muted">{{ user.email }}</td>
              <td><span class="badge badge-primary">{{ roleLabel(user.role) }}</span></td>
              <td><span class="badge" :class="teamRoles.includes(user.role) ? 'badge-violet' : 'badge-neutral'">{{ teamRoles.includes(user.role) ? t('users.team') : t('users.resident') }}</span></td>
              <td><StatusBadge :status="user.status" /></td>
              <td class="num muted">{{ permissionCount(user.id) }}</td>
              <td class="muted">—</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="empty-state">
        <div class="empty-icon"><Search :size="20" /></div>
        <strong>{{ t('users.noUsers') }}</strong>
        <span>{{ t('users.noUsersHint') }}</span>
      </div>

      <div class="table-footer">
        <span>{{ t('users.showing', { shown: filtered.length, total: store.orgUsers.length }) }}</span>
        <span>{{ t('users.teamSummary', { team: filtered.filter((u) => teamRoles.includes(u.role)).length, residents: filtered.filter((u) => !teamRoles.includes(u.role)).length }) }}</span>
      </div>
    </div>

    <DetailDrawer
      :open="!!selected"
      :eyebrow="t('users.drawerEyebrow')"
      :title="selected?.name || ''"
      :subtitle="selected?.email || ''"
      @close="selected = null"
    >
      <template v-if="selected" #default>
        <div class="profile-head">
          <span class="avatar avatar-lg" :style="{ background: selected.avatar_color || 'var(--avatar-fallback)' }">{{ initials(selected.name) }}</span>
          <div class="col"><strong>{{ selected.name }}</strong><small class="muted">{{ selected.email }}</small></div>
        </div>
        <div class="detail-list">
          <div v-for="field in drawerFields" :key="field.label" class="detail-row">
            <span class="detail-key">{{ field.label }}</span>
            <span class="detail-val" :style="field.tone ? { color: `var(--${field.tone})` } : null">{{ field.value }}</span>
          </div>
        </div>
        <div class="drawer-section">
          <h4 class="section-title" style="margin-bottom: 10px">{{ t('users.accessRole') }}</h4>
          <div class="role-box">
            <ShieldCheck :size="18" class="primary-icon" />
            <div class="col"><strong>{{ roleName(selected.id) }}</strong><small class="subtle">{{ t('users.permissionsGranted', { count: permissionCount(selected.id) }) }}</small></div>
          </div>
        </div>
      </template>
      <template #footer>
        <select v-model="statusForm" class="select" :aria-label="t('users.changeStatus')">
          <option v-for="status in statusOptions" :key="status" :value="status">{{ t(`status.${status}`) }}</option>
        </select>
        <button class="btn" type="button" :disabled="!selected || statusForm === selected.status" @click="saveStatus">{{ t('common.save') }}</button>
        <button class="btn" @click="selected = null">{{ t('common.close') }}</button>
        <button class="btn" type="button" @click="openEditUser(selected)"><Pencil :size="14" /> {{ t('users.editUser') }}</button>
        <button class="btn btn-danger" type="button" @click="removeUser(selected)"><Trash2 :size="14" /> {{ t('users.deleteUser') }}</button>
        <button class="btn btn-primary" type="button" @click="openRole(selected)"><ShieldCheck :size="15" /> {{ t('users.changeRole') }}</button>
      </template>
    </DetailDrawer>

    <BaseModal :open="showEdit" :title="t('users.editUser')" :subtitle="selected?.name" @close="showEdit = false">
      <div class="form-grid">
        <div class="field"><label class="field-label">{{ t('users.fieldFullName') }}</label><input v-model="editForm.name" class="input" /></div>
        <div class="field"><label class="field-label">{{ t('users.fieldEmailAddress') }}</label><input v-model="editForm.email" class="input" type="email" /></div>
        <div class="field"><label class="field-label">{{ t('users.fieldPhone') }}</label><input v-model="editForm.phone" class="input" /></div>
      </div>
      <template #footer>
        <button class="btn" type="button" @click="showEdit = false">{{ t('common.cancel') }}</button>
        <button class="btn btn-primary" type="button" @click="saveEditUser">{{ t('common.save') }}</button>
      </template>
    </BaseModal>

    <BaseModal :open="showRole" :title="t('users.changeRole')" :subtitle="selected?.name" @close="showRole = false">
      <div class="field">
        <label class="field-label">{{ t('users.selectRole') }}</label>
        <select v-model="roleForm.role_id" class="select">
          <option v-for="role in store.roles" :key="role.id" :value="role.id">{{ roleDisplayName(role) }}</option>
        </select>
      </div>
      <template #footer>
        <button class="btn" type="button" @click="showRole = false">{{ t('common.cancel') }}</button>
        <button class="btn btn-primary" type="button" @click="saveRole">{{ t('common.save') }}</button>
      </template>
    </BaseModal>

    <BaseModal :open="showInvite" :title="t('users.inviteTitle')" :subtitle="t('users.inviteSubtitle')" @close="showInvite = false">
      <div class="form-grid">
        <div class="field"><label class="field-label">{{ t('users.fieldFullName') }}</label><input v-model="form.name" class="input" :placeholder="t('users.fullNamePlaceholder')" /></div>
        <div class="field"><label class="field-label">{{ t('users.fieldEmailAddress') }}</label><input v-model="form.email" class="input" type="email" :placeholder="t('users.emailPlaceholder')" /></div>
        <div class="field"><label class="field-label">{{ t('users.fieldPassword') }}</label><input v-model="form.password" class="input" type="password" autocomplete="new-password" /></div>
        <div class="field"><label class="field-label">{{ t('users.fieldPasswordConfirmation') }}</label><input v-model="form.password_confirmation" class="input" type="password" autocomplete="new-password" /></div>
        <div class="field" style="grid-column: 1 / -1">
          <label class="field-label">{{ t('users.fieldRole') }}</label>
          <select v-model="form.role" class="select"><option v-for="role in teamRoles" :key="role" :value="role">{{ roleLabel(role) }}</option></select>
        </div>
      </div>
      <p class="muted" style="font-size: 12px; margin-top: 14px">{{ t('users.inviteHint') }}</p>
      <template #footer>
        <button class="btn" @click="showInvite = false">{{ t('common.cancel') }}</button>
        <button class="btn btn-primary" @click="inviteUser"><Mail :size="15" /> {{ t('users.sendInvite') }}</button>
      </template>
    </BaseModal>
    <PaginationBar :meta="store.apiMeta('users')" :model-value="Number(route.query.page) || 1" @update:model-value="setPage" />
  </div>
</template>

<style scoped>
.primary-icon { color: var(--primary); }
.profile-head { display: flex; align-items: center; gap: 12px; padding-bottom: 16px; margin-bottom: 6px; border-bottom: 1px solid var(--border); }
.profile-head strong { font-size: 15px; }
.profile-head small { font-size: 12px; }
.drawer-section { margin-top: 22px; }
.role-box { display: flex; align-items: center; gap: 12px; padding: 14px; border: 1px solid var(--border); border-radius: 10px; background: var(--primary-soft); }
.role-box strong { font-size: 13px; }
.role-box small { font-size: 11px; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
@media (max-width: 640px) { .form-grid { grid-template-columns: 1fr; } }
</style>
