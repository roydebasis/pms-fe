<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Plus, Pencil, Trash2, Paperclip, Upload } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import BaseModal from '@zoniq/shared/components/BaseModal.vue'
import DetailDrawer from '@zoniq/shared/components/DetailDrawer.vue'
import { currency, formatDate, titleCase } from '@zoniq/shared/utils/format'
import { notify } from '@zoniq/shared/composables/useUi'
import { openSignedUrl } from '@zoniq/shared/api/signedUrl'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const store = useAppStore()

const search = ref(route.query.q || '')
watch(() => route.query.q, (value) => { search.value = value || '' })
const categoryFilter = ref('all')
const showCreate = ref(false)
const editing = ref(null)
const selected = ref(null)
const form = ref(emptyForm())

function emptyForm() {
  return {
    property_id: store.orgProperties[0]?.id ?? null,
    category: 'maintenance',
    amount: '',
    spent_at: '',
    vendor: '',
    note: '',
  }
}

const categoryOptions = ['maintenance', 'utilities', 'repairs', 'other']
const categoryLabel = (value) => t(`expenses.category${titleCase(value)}`)

const filtered = computed(() => (store.expenses ?? []).filter((expense) => {
  const q = search.value.trim().toLowerCase()
  const text = `${expense.vendor} ${expense.note} ${categoryLabel(expense.category)}`.toLowerCase()
  return (!q || text.includes(q))
    && (categoryFilter.value === 'all' || expense.category === categoryFilter.value)
}))

const total = computed(() => filtered.value.reduce((sum, item) => sum + item.amount, 0))

const drawerFields = computed(() => {
  const expense = selected.value
  if (!expense) return []
  return [
    { label: t('expenses.property'), value: store.propertyById(expense.property_id)?.name ?? '—' },
    { label: t('expenses.category'), value: categoryLabel(expense.category) },
    { label: t('expenses.amount'), value: currency(expense.amount), tone: 'primary-text' },
    { label: t('expenses.spentAt'), value: formatDate(expense.spent_at) },
    { label: t('expenses.vendor'), value: expense.vendor || '—' },
    { label: t('expenses.note'), value: expense.note || '—' },
  ]
})

function openCreate() {
  editing.value = null
  form.value = emptyForm()
  showCreate.value = true
}

function openEdit(expense) {
  editing.value = expense.id
  form.value = { ...emptyForm(), ...expense }
  showCreate.value = true
}

async function save() {
  if (!form.value.amount || !form.value.spent_at) {
    notify(t('expenses.required'), 'error')
    return
  }
  const payload = {
    property_id: form.value.property_id,
    category: form.value.category,
    amount: Number(form.value.amount),
    spent_at: form.value.spent_at,
    vendor: form.value.vendor,
    note: form.value.note,
  }
  const ok = editing.value
    ? await runAction(() => store.updateExpense(editing.value, payload), 'expenses.updated')
    : await runAction(() => store.createExpense(payload), 'expenses.created')
  if (ok) showCreate.value = false
}

async function remove(expense) {
  if (!window.confirm(t('expenses.removeConfirm'))) return
  await runAction(() => store.removeExpense(expense.id), 'expenses.removed', 'info')
}

async function viewReceipt(expense) {
  await runAction(async () => {
    const data = await store.expenseReceipt(expense.id)
    if (!openSignedUrl(data?.url)) notify(t('expenses.noReceipt'), 'error')
  })
}

async function uploadReceipt(expense, event) {
  const file = event.target.files?.[0]
  if (!file) return
  const form = new FormData()
  form.append('file', file)
  await runAction(() => store.uploadExpenseReceipt(expense.id, form), 'expenses.receiptUploaded')
  event.target.value = ''
}

function setPage(page) {
  router.push({ query: { ...route.query, page: String(page) } })
}

usePageLoad({
  properties: () => store.loadProperties({ page: 1 }),
  expenses: () => store.loadExpenses({ page: Number(route.query.page) || 1, q: route.query.q }),
})
</script>

<template>
  <div class="page">
    <PageState
      :loading="store.isLoading('expenses')"
      :error="store.apiError('expenses')"
      :empty="store.isLoaded('expenses') && filtered.length === 0"
    />

    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('route.expensesTitle') }}</h1>
        <p class="page-subtitle">{{ t('route.expensesSubtitle') }}</p>
      </div>
      <button class="btn btn-primary" type="button" @click="openCreate">
        <Plus :size="15" /> {{ t('expenses.newExpense') }}
      </button>
    </div>

    <div class="toolbar">
      <input v-model="search" class="input search-field" type="search" :placeholder="t('expenses.searchPlaceholder')" />
      <select v-model="categoryFilter" class="select">
        <option value="all">{{ t('expenses.filterAll') }}</option>
        <option v-for="category in categoryOptions" :key="category" :value="category">{{ categoryLabel(category) }}</option>
      </select>
      <span class="badge badge-primary">{{ currency(total) }}</span>
    </div>

    <div class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>{{ t('expenses.spentAt') }}</th>
            <th>{{ t('expenses.category') }}</th>
            <th>{{ t('expenses.property') }}</th>
            <th>{{ t('expenses.vendor') }}</th>
            <th class="num">{{ t('expenses.amount') }}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="expense in filtered" :key="expense.id" class="clickable" @click="selected = expense">
            <td class="muted">{{ formatDate(expense.spent_at) }}</td>
            <td><span class="badge badge-neutral">{{ categoryLabel(expense.category) }}</span></td>
            <td>{{ store.propertyById(expense.property_id)?.name ?? '—' }}</td>
            <td class="muted">{{ expense.vendor || '—' }}</td>
            <td class="num">{{ currency(expense.amount) }}</td>
            <td class="row-actions">
              <label class="btn btn-sm" :aria-label="t('expenses.uploadReceipt')" @click.stop>
                <Upload :size="13" />
                <input class="visually-hidden" type="file" accept=".pdf,.jpg,.jpeg,.png" @click.stop @change="uploadReceipt(expense, $event)" />
              </label>
              <button class="btn btn-sm" type="button" :aria-label="t('expenses.viewReceipt')" @click.stop="viewReceipt(expense)"><Paperclip :size="13" /></button>
              <button class="btn btn-sm" type="button" :aria-label="t('expenses.editExpense')" @click.stop="openEdit(expense)"><Pencil :size="13" /></button>
              <button class="btn btn-sm btn-danger" type="button" :aria-label="t('expenses.removeConfirm')" @click.stop="remove(expense)"><Trash2 :size="13" /></button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <PaginationBar :meta="store.apiMeta('expenses')" :model-value="Number(route.query.page) || 1" @update:model-value="setPage" />

    <DetailDrawer :open="Boolean(selected)" :title="t('route.expensesTitle')" @close="selected = null">
      <div v-for="field in drawerFields" :key="field.label" class="detail-row">
        <span class="detail-key">{{ field.label }}</span>
        <span class="detail-val" :class="field.tone">{{ field.value }}</span>
      </div>
    </DetailDrawer>

    <BaseModal :open="showCreate" :title="editing ? t('expenses.editExpense') : t('expenses.newExpense')" @close="showCreate = false">
      <div class="form-grid">
        <div class="field">
          <label class="field-label">{{ t('expenses.property') }}</label>
          <select v-model="form.property_id" class="select">
            <option v-for="property in store.orgProperties" :key="property.id" :value="property.id">{{ property.name }}</option>
          </select>
        </div>
        <div class="field">
          <label class="field-label">{{ t('expenses.category') }}</label>
          <select v-model="form.category" class="select">
            <option v-for="category in categoryOptions" :key="category" :value="category">{{ categoryLabel(category) }}</option>
          </select>
        </div>
        <div class="field"><label class="field-label">{{ t('expenses.amount') }}</label><input v-model="form.amount" class="input" type="number" min="0" /></div>
        <div class="field"><label class="field-label">{{ t('expenses.spentAt') }}</label><input v-model="form.spent_at" class="input" type="date" /></div>
        <div class="field"><label class="field-label">{{ t('expenses.vendor') }}</label><input v-model="form.vendor" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1"><label class="field-label">{{ t('expenses.note') }}</label><textarea v-model="form.note" class="textarea"></textarea></div>
      </div>
      <template #footer>
        <button class="btn" type="button" @click="showCreate = false">{{ t('common.cancel') }}</button>
        <button class="btn btn-primary" type="button" @click="save">{{ t('expenses.save') }}</button>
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
.visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
@media (max-width: 640px) { .form-grid { grid-template-columns: 1fr; } }
</style>
