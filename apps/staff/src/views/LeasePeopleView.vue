<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Plus, Pencil, Trash2, Search, Upload, Download } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import { openFreshSignedUrl } from '@zoniq/shared/api/signedUrl'
import PageState from '@zoniq/shared/components/PageState.vue'
import BaseModal from '@zoniq/shared/components/BaseModal.vue'
import DetailDrawer from '@zoniq/shared/components/DetailDrawer.vue'
import { formatDate, initials } from '@zoniq/shared/utils/format'
import { notify } from '@zoniq/shared/composables/useUi'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const route = useRoute()
const store = useAppStore()

const leaseId = ref(store.orgLeases[0]?.id ?? null)
const tab = ref('occupants')
const search = ref(route.query.q || '')
const showForm = ref(false)
const editing = ref(null)
const selected = ref(null)
const occupantDoc = ref(null)
const form = ref(emptyForm())

function emptyForm() {
  return {
    name: '', phone: '', mobile: '', email: '', relationship: '',
    identity_document_type: '', date_of_birth: '', portal_access: false,
  }
}

const isOccupant = computed(() => tab.value === 'occupants')
const activeResource = computed(() => (isOccupant.value ? 'occupants' : 'guarantors'))
const people = computed(() => store[activeResource.value] ?? [])
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return people.value.filter((person) =>
    !q || `${person.name} ${person.phone ?? ''} ${person.email ?? ''}`.toLowerCase().includes(q))
})

const identityOptions = ['nid', 'passport', 'birth_certificate']
const identityLabel = (value) => {
  const keys = { nid: 'identityNid', passport: 'identityPassport', birth_certificate: 'identityBirthCertificate' }
  return value && keys[value] ? t(`leasePeople.${keys[value]}`) : t('leasePeople.identityNone')
}

const drawerFields = computed(() => {
  const person = selected.value
  if (!person) return []
  const fields = [
    { label: t('leasePeople.phone'), value: person.phone || '—' },
    { label: t('leasePeople.email'), value: person.email || '—' },
  ]
  if (isOccupant.value) {
    return [
      ...fields,
      { label: t('leasePeople.mobile'), value: person.mobile || '—' },
      { label: t('leasePeople.relationship'), value: person.relationship || '—' },
      { label: t('leasePeople.identityType'), value: identityLabel(person.identity_document_type) },
      { label: t('leasePeople.dateOfBirth'), value: formatDate(String(person.date_of_birth).slice(0, 10)) },
    ]
  }
  return [
    ...fields,
    {
      label: t('leasePeople.portalAccess'),
      value: person.portal_access ? t('leasePeople.portalYes') : t('leasePeople.portalNo'),
    },
  ]
})

const successKey = computed(() => isOccupant.value
  ? (editing.value ? 'leasePeople.occupantUpdated' : 'leasePeople.occupantCreated')
  : (editing.value ? 'leasePeople.guarantorUpdated' : 'leasePeople.guarantorCreated'))

function openCreate() {
  editing.value = null
  form.value = emptyForm()
  showForm.value = true
}

function openEdit(person) {
  editing.value = person.id
  form.value = {
    ...emptyForm(),
    name: person.name ?? '',
    phone: person.phone ?? '',
    mobile: person.mobile ?? '',
    email: person.email ?? '',
    relationship: person.relationship ?? '',
    identity_document_type: person.identity_document_type ?? '',
    date_of_birth: person.date_of_birth ? String(person.date_of_birth).slice(0, 10) : '',
    portal_access: Boolean(person.portal_access),
  }
  showForm.value = true
}

const nullable = (value) => (value === '' ? null : value)

function payload() {
  const f = form.value
  if (isOccupant.value) {
    return {
      name: f.name.trim(),
      phone: f.phone.trim(),
      mobile: nullable(f.mobile.trim()),
      email: nullable(f.email.trim()),
      relationship: nullable(f.relationship.trim()),
      identity_document_type: nullable(f.identity_document_type),
      date_of_birth: f.date_of_birth ? `${f.date_of_birth}T00:00:00Z` : null,
    }
  }
  return {
    name: f.name.trim(),
    email: nullable(f.email.trim()),
    phone: nullable(f.phone.trim()),
    portal_access: Boolean(f.portal_access),
  }
}

async function save() {
  if (!leaseId.value) return
  if (!form.value.name.trim() || (isOccupant.value && !form.value.phone.trim())) {
    notify(t('leasePeople.required'), 'error')
    return
  }
  const body = payload()
  const ok = isOccupant.value
    ? (editing.value
      ? await runAction(() => store.updateOccupant(leaseId.value, editing.value, body), successKey.value)
      : await runAction(() => store.createOccupant(leaseId.value, body), successKey.value))
    : (editing.value
      ? await runAction(() => store.updateGuarantor(leaseId.value, editing.value, body), successKey.value)
      : await runAction(() => store.createGuarantor(leaseId.value, body), successKey.value))
  if (ok) showForm.value = false
}

async function remove(person) {
  if (!leaseId.value || !window.confirm(t('leasePeople.removeConfirm'))) return
  await runAction(
    () => (isOccupant.value
      ? store.removeOccupant(leaseId.value, person.id)
      : store.removeGuarantor(leaseId.value, person.id)),
    isOccupant.value ? 'leasePeople.occupantRemoved' : 'leasePeople.guarantorRemoved',
    'info',
  )
}

async function loadPeople() {
  if (!leaseId.value) return
  await Promise.all([
    runAction(() => store.loadOccupants(leaseId.value)),
    runAction(() => store.loadGuarantors(leaseId.value)),
  ])
}

usePageLoad({
  // orgLeases is scoped through orgUnitIds, which needs properties + units.
  properties: () => store.loadProperties({ page: 1 }),
  leases: () => store.loadLeases({ page: 1 }),
})
watch(() => store.orgLeases, (leases) => {
  if (!leaseId.value && leases.length) leaseId.value = leases[0].id
}, { immediate: true })
watch(leaseId, () => { void loadPeople() }, { immediate: true })
watch(() => route.query.q, (value) => { search.value = value || '' })
watch([selected, tab], async ([person, activeTab]) => {
  occupantDoc.value = null
  if (!person || activeTab !== 'occupants') return
  // A missing document is a valid state, not an error toast.
  await runAction(async () => {
    occupantDoc.value = await store.loadOccupantDocument(leaseId.value, person.id).catch(() => null)
  })
})

async function uploadDocument(event) {
  const file = event.target.files?.[0]
  if (!file || !selected.value) return
  const formData = new FormData()
  formData.append('file', file)
  await runAction(async () => {
    occupantDoc.value = await store.uploadOccupantDocument(leaseId.value, selected.value.id, formData)
  }, 'leasePeople.documentUploaded')
  event.target.value = ''
}

async function downloadDocument() {
  const url = occupantDoc.value?.document_url || occupantDoc.value?.url
  const ok = await openFreshSignedUrl(url, async () => {
    const refreshed = await store.loadOccupantDocument(leaseId.value, selected.value.id)
    occupantDoc.value = refreshed
    return refreshed?.document_url || refreshed?.url
  })
  if (!ok) notify(t('common.linkExpired'), 'error')
}
</script>

<template>
  <div class="page">
    <PageState
      :loading="store.isLoading(activeResource)"
      :error="store.apiError(activeResource)"
      :empty="store.isLoaded(activeResource) && filtered.length === 0"
    />

    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('route.leasePeopleTitle') }}</h1>
        <p class="page-subtitle">{{ t('route.leasePeopleSubtitle') }}</p>
      </div>
      <button class="btn btn-primary" type="button" :disabled="!leaseId" @click="openCreate">
        <Plus :size="15" /> {{ isOccupant ? t('leasePeople.addOccupant') : t('leasePeople.addGuarantor') }}
      </button>
    </div>

    <div class="toolbar">
      <select v-model="leaseId" class="select" :aria-label="t('leasePeople.selectLease')">
        <option v-for="lease in store.orgLeases" :key="lease.id" :value="lease.id">#{{ lease.id }}</option>
      </select>
      <div class="search-field" style="flex: 1; min-width: 220px">
        <Search :size="15" />
        <input v-model="search" class="input" :placeholder="t('leasePeople.searchPlaceholder')" />
      </div>
      <div class="tab-strip">
        <button class="btn btn-sm" type="button" :class="{ 'btn-primary': isOccupant }" @click="tab = 'occupants'">{{ t('leasePeople.occupants') }}</button>
        <button class="btn btn-sm" type="button" :class="{ 'btn-primary': !isOccupant }" @click="tab = 'guarantors'">{{ t('leasePeople.guarantors') }}</button>
      </div>
    </div>

    <div class="card">
      <div v-if="filtered.length" class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>{{ t('leasePeople.name') }}</th>
              <th>{{ t('leasePeople.colContact') }}</th>
              <th v-if="isOccupant">{{ t('leasePeople.colIdentity') }}</th>
              <th v-else>{{ t('leasePeople.colPortal') }}</th>
              <th style="width: 100px">{{ t('leasePeople.colActions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="person in filtered" :key="person.id" class="clickable" @click="selected = person">
              <td>
                <div class="row gap-10">
                  <span class="avatar">{{ initials(person.name) }}</span>
                  <div class="col"><strong>{{ person.name }}</strong><small class="subtle">#{{ person.id }}</small></div>
                </div>
              </td>
              <td class="muted">{{ person.phone || '—' }}<br /><small>{{ person.email || '—' }}</small></td>
              <td v-if="isOccupant" class="muted">{{ identityLabel(person.identity_document_type) }}</td>
              <td v-else>
                <span class="badge" :class="person.portal_access ? 'badge-success' : 'badge-neutral'">
                  {{ person.portal_access ? t('leasePeople.portalYes') : t('leasePeople.portalNo') }}
                </span>
              </td>
              <td class="row gap-6">
                <button class="btn btn-ghost btn-icon btn-sm" type="button" :aria-label="isOccupant ? t('leasePeople.editOccupant') : t('leasePeople.editGuarantor')" @click.stop="openEdit(person)"><Pencil :size="14" /></button>
                <button class="btn btn-ghost btn-icon btn-sm" type="button" :aria-label="t('leasePeople.removeConfirm')" @click.stop="remove(person)"><Trash2 :size="14" /></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="empty-state">
        <div class="empty-icon"><Search :size="20" /></div>
        <strong>{{ t('leasePeople.empty') }}</strong>
        <span>{{ t('leasePeople.emptyHint') }}</span>
      </div>
    </div>

    <DetailDrawer
      :open="!!selected"
      :eyebrow="t('leasePeople.detailEyebrow')"
      :title="selected?.name || ''"
      :subtitle="`#${selected?.id ?? ''}`"
      @close="selected = null"
    >
      <div v-if="selected" class="detail-list">
        <div v-for="field in drawerFields" :key="field.label" class="detail-row">
          <span class="detail-key">{{ field.label }}</span>
          <span class="detail-val">{{ field.value }}</span>
        </div>
      </div>
      <div v-if="selected && isOccupant" class="drawer-section">
        <h4 class="section-title" style="margin-bottom: 10px">{{ t('leasePeople.documentTitle') }}</h4>
        <p v-if="!occupantDoc" class="muted" style="font-size: 12px">{{ t('leasePeople.documentNone') }}</p>
        <div v-else class="detail-list">
          <div class="detail-row">
            <span class="detail-key">{{ t('leasePeople.documentType') }}</span>
            <span class="detail-val">{{ identityLabel(occupantDoc.document_type) }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-key">{{ t('leasePeople.documentNumber') }}</span>
            <span class="detail-val">{{ occupantDoc.document_number || '—' }}</span>
          </div>
          <div v-if="occupantDoc.document?.original_name" class="detail-row">
            <span class="detail-key">{{ t('leasePeople.documentFileName') }}</span>
            <span class="detail-val">{{ occupantDoc.document.original_name }}</span>
          </div>
        </div>
      </div>
      <div v-if="selected && isOccupant" class="row gap-8" style="margin-top: 12px">
        <label class="btn btn-sm">
          <Upload :size="13" /> {{ t('leasePeople.documentUpload') }}
          <input class="visually-hidden" type="file" accept=".pdf,.jpg,.jpeg,.png" @change="uploadDocument" />
        </label>
        <button
          v-if="occupantDoc?.document_url || occupantDoc?.url"
          class="btn btn-sm"
          type="button"
          @click="downloadDocument"
        ><Download :size="13" /> {{ t('leasePeople.documentDownload') }}</button>
      </div>
      <template #footer><button class="btn" type="button" @click="selected = null">{{ t('common.close') }}</button></template>
    </DetailDrawer>

    <BaseModal
      :open="showForm"
      :title="editing ? (isOccupant ? t('leasePeople.editOccupant') : t('leasePeople.editGuarantor')) : (isOccupant ? t('leasePeople.newOccupant') : t('leasePeople.newGuarantor'))"
      @close="showForm = false"
    >
      <div class="form-grid">
        <div class="field"><label class="field-label">{{ t('leasePeople.name') }}</label><input v-model="form.name" class="input" /></div>
        <div class="field"><label class="field-label">{{ t('leasePeople.phone') }}</label><input v-model="form.phone" class="input" /></div>
        <template v-if="isOccupant">
          <div class="field"><label class="field-label">{{ t('leasePeople.mobile') }}</label><input v-model="form.mobile" class="input" /></div>
          <div class="field"><label class="field-label">{{ t('leasePeople.email') }}</label><input v-model="form.email" class="input" type="email" /></div>
          <div class="field"><label class="field-label">{{ t('leasePeople.relationship') }}</label><input v-model="form.relationship" class="input" /></div>
          <div class="field">
            <label class="field-label">{{ t('leasePeople.identityType') }}</label>
            <select v-model="form.identity_document_type" class="select">
              <option value="">{{ t('leasePeople.identityNone') }}</option>
              <option v-for="option in identityOptions" :key="option" :value="option">{{ identityLabel(option) }}</option>
            </select>
          </div>
          <div class="field"><label class="field-label">{{ t('leasePeople.dateOfBirth') }}</label><input v-model="form.date_of_birth" class="input" type="date" /></div>
        </template>
        <template v-else>
          <div class="field"><label class="field-label">{{ t('leasePeople.email') }}</label><input v-model="form.email" class="input" type="email" /></div>
          <div class="field field-check">
            <label class="field-label">{{ t('leasePeople.portalAccess') }}</label>
            <input v-model="form.portal_access" type="checkbox" />
          </div>
        </template>
      </div>
      <template #footer>
        <button class="btn" type="button" @click="showForm = false">{{ t('common.cancel') }}</button>
        <button class="btn btn-primary" type="button" @click="save">{{ t('common.save') }}</button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; }
.page-title { font-size: 22px; font-weight: 750; }
.page-subtitle { color: var(--text-muted); font-size: 13px; }
.toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.tab-strip { display: flex; gap: 6px; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.field-check { display: flex; align-items: center; gap: 10px; }
.drawer-section { margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--border); }
.visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (max-width: 720px) { .form-grid { grid-template-columns: 1fr; } .page-header { flex-direction: column; align-items: flex-start; } }
</style>
