<script setup>
import { computed, ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Search, CreditCard, Wallet, TrendingUp, ArrowDownLeft, Landmark, SlidersHorizontal, X, Upload, RotateCcw, Send } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import StatCard from '@zoniq/shared/components/StatCard.vue'
import StatusBadge from '@zoniq/shared/components/StatusBadge.vue'
import DetailDrawer from '@zoniq/shared/components/DetailDrawer.vue'
import BaseModal from '@zoniq/shared/components/BaseModal.vue'
import { currency, formatDate, initials } from '@zoniq/shared/utils/format'
import { notify } from '@zoniq/shared/composables/useUi'
import { runAction } from '@zoniq/shared/composables/useAction'
import { openSignedUrl } from '@zoniq/shared/api/signedUrl'

const { t } = useI18n()

import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const store = useAppStore()
const route = useRoute()
const router = useRouter()
const search = ref(route.query.q || '')
watch(() => route.query.q, (value) => { search.value = value || '' })
const methodFilter = ref('all')
const selected = ref(null)
const proof = ref(null)
const showRefund = ref(false)
const refundForm = ref({ amount: '', remarks: '' })
const selectedRefund = ref(null)

const advancedOpen = ref(false)
const residentQuery = ref('')
const dateFrom = ref('')
const dateTo = ref('')
const yearFilter = ref('all')
const monthFilter = ref('all')

const years = computed(() =>
  [...new Set(store.paymentsDetailed.map((p) => (p.paid_at || '').slice(0, 4)).filter(Boolean))].sort().reverse(),
)
const months = computed(() => [
  ['01', t('payments.january')], ['02', t('payments.february')],
  ['03', t('payments.march')], ['04', t('payments.april')],
  ['05', t('payments.may')], ['06', t('payments.june')],
  ['07', t('payments.july')], ['08', t('payments.august')],
  ['09', t('payments.september')], ['10', t('payments.october')],
  ['11', t('payments.november')], ['12', t('payments.december')],
])
const presets = computed(() => [
  { key: 'all', label: t('payments.presetAllTime') },
  { key: 'thisMonth', label: t('payments.presetThisMonth') },
  { key: 'lastMonth', label: t('payments.presetLastMonth') },
  { key: 'thisYear', label: t('payments.presetThisYear') },
])

const activeFilterCount = computed(() =>
  [residentQuery, dateFrom, dateTo].filter((v) => v.value.trim()).length +
  (methodFilter.value !== 'all' ? 1 : 0) +
  (yearFilter.value !== 'all' ? 1 : 0) +
  (monthFilter.value !== 'all' ? 1 : 0),
)

function clearFilters() {
  search.value = ''
  methodFilter.value = 'all'
  residentQuery.value = ''
  dateFrom.value = ''
  dateTo.value = ''
  yearFilter.value = 'all'
  monthFilter.value = 'all'
}

function applyPreset(preset) {
  dateFrom.value = ''
  dateTo.value = ''
  yearFilter.value = 'all'
  monthFilter.value = 'all'
  const now = new Date()
  const year = String(now.getFullYear())
  const month = String(now.getMonth() + 1).padStart(2, '0')
  if (preset === 'thisMonth') {
    yearFilter.value = year
    monthFilter.value = month
  } else if (preset === 'lastMonth') {
    const last = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    yearFilter.value = String(last.getFullYear())
    monthFilter.value = String(last.getMonth() + 1).padStart(2, '0')
  } else if (preset === 'thisYear') {
    yearFilter.value = year
  }
}

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  const resident = residentQuery.value.trim().toLowerCase()
  return store.paymentsDetailed.filter((payment) => {
    const text = `${payment.tenant?.name || ''} ${payment.property?.name || ''} ${payment.unit?.unit_number || ''} ${payment.id}`.toLowerCase()
    const residentText = `${payment.tenant?.name || ''} ${payment.tenant?.email || ''} ${payment.tenant?.phone || ''}`.toLowerCase()
    const [year, month] = (payment.paid_at || '').split('-')
    return (!q || text.includes(q))
      && (!resident || residentText.includes(resident))
      && (methodFilter.value === 'all' || payment.method === methodFilter.value)
      && (!dateFrom.value || payment.paid_at >= dateFrom.value)
      && (!dateTo.value || payment.paid_at <= dateTo.value)
      && (yearFilter.value === 'all' || year === yearFilter.value)
      && (monthFilter.value === 'all' || month === monthFilter.value)
  })
})

const methods = computed(() => [...new Set(store.paymentsDetailed.map((p) => p.method))])

const summary = computed(() => {
  const payments = store.paymentsDetailed
  const total = payments.reduce((s, p) => s + p.amount, 0)
  const period = new Date().toISOString().slice(0, 7)
  const thisMonth = payments.filter((p) => (p.paid_at || '').startsWith(period)).reduce((s, p) => s + p.amount, 0)
  return {
    total,
    thisMonth,
    count: payments.length,
    average: payments.length ? Math.round(total / payments.length) : 0,
  }
})

const byMethod = computed(() => {
  const totals = {}
  store.paymentsDetailed.forEach((p) => { totals[p.method] = (totals[p.method] || 0) + p.amount })
  const total = Object.values(totals).reduce((a, b) => a + b, 0) || 1
  return Object.entries(totals).map(([name, amount]) => ({ name, amount, percent: Math.round(amount / total * 100) }))
})

const drawerFields = computed(() => {
  const p = selected.value
  if (!p) return []
  return [
    { label: t('payments.paymentId'), value: `#PAY-${String(p.id).padStart(4, '0')}` },
    { label: t('payments.resident'), value: p.tenant?.name || p.payer?.name || '—' },
    { label: t('payments.unit'), value: `${p.unit?.unit_number} · ${p.property?.name}` },
    { label: t('payments.invoice'), value: p.charge ? `#CHG-${String(p.charge.id).padStart(4, '0')}` : '—' },
    { label: t('common.amount'), value: currency(p.amount), tone: 'success' },
    { label: t('payments.method'), value: p.method },
    { label: t('payments.paidOn'), value: formatDate(p.paid_at) },
    { label: t('common.status'), value: t(`status.${p.status}`), tone: 'success' },
  ]
})
async function loadExtras(payment) {
  await runAction(async () => { proof.value = await store.paymentProof(payment.id) })
  await runAction(() => store.loadRefunds(payment.id))
}

watch(selected, (payment) => {
  proof.value = null
  selectedRefund.value = null
  if (payment) void loadExtras(payment)
})

async function viewProof() {
  if (!selected.value) return
  await runAction(async () => {
    const data = proof.value ?? await store.paymentProof(selected.value.id)
    if (!openSignedUrl(data?.url)) notify(t('payments.noProof'), 'error')
  })
}

async function uploadProof(event) {
  const file = event.target.files?.[0]
  if (!file || !selected.value) return
  const form = new FormData()
  form.append('file', file)
  await runAction(() => store.uploadPaymentProof(selected.value.id, form), 'payments.proofUploaded')
  await loadExtras(selected.value)
  event.target.value = ''
}

function openRefund() {
  refundForm.value = { amount: '', remarks: '' }
  showRefund.value = true
}

function resendInvoice() {
  if (!selected.value?.rent_charge_id) return
  runAction(() => store.resendInvoice(selected.value.rent_charge_id), 'payments.invoiceResent')
}

async function saveRefund() {
  if (!selected.value || !refundForm.value.amount || !refundForm.value.remarks.trim()) {
    notify(t('payments.refundRequired'), 'error')
    return
  }
  const ok = await runAction(() => store.createRefund(selected.value.id, {
    amount: Number(refundForm.value.amount),
    remarks: refundForm.value.remarks.trim(),
  }), 'payments.refundCreated')
  if (ok) showRefund.value = false
}

async function viewRefund(refund) {
  if (!refund?.id) return
  await runAction(async () => {
    selectedRefund.value = await store.refundDetail(refund.id)
  })
}

const refundFields = computed(() => {
  const refund = selectedRefund.value
  if (!refund) return []
  return [
    { label: t('payments.refundId'), value: `#${refund.id}` },
    { label: t('payments.refundTrans'), value: refund.refund_trans_id ?? '—' },
    { label: t('payments.refundRef'), value: refund.refund_ref_id ?? '—' },
    { label: t('payments.refundAmount'), value: currency(refund.amount) },
    { label: t('payments.refundStatus'), value: refund.status ?? '—' },
    {
      label: t('payments.refundApplied'),
      value: refund.applied ? t('payments.refundAppliedYes') : t('payments.refundAppliedNo'),
    },
    { label: t('payments.refundCreatedAt'), value: formatDate(String(refund.created_at ?? '').slice(0, 10)) },
    { label: t('payments.refundRemarks'), value: refund.remarks ?? '—' },
  ]
})

usePageLoad({
  // paymentsDetailed is org-scoped through orgLeaseIds -> orgUnitIds, which
  // needs properties + units loaded first.
  properties: () => store.loadProperties({ page: 1 }),
  leases: () => store.loadLeases({ page: Number(route.query.page) || 1, q: route.query.q }),
  payments: () => store.loadPayments({ page: Number(route.query.page) || 1, q: route.query.q }),
})
function setPage(page) {
  router.push({ query: { ...route.query, page: String(page) } })
}
</script>

<template>
  <div class="page">
    <PageState :loading="store.isLoading('payments')" :error="store.apiError('payments')" :empty="store.isLoaded('payments') && store.paymentsDetailed.length === 0" />
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('payments.title') }}</h1>
        <p class="page-subtitle">{{ t('payments.subtitle') }}</p>
      </div>
      <span class="badge badge-success" style="height: 34px; padding: 0 12px"><span class="dot"></span> {{ t('payments.ledgerUpToDate') }}</span>
    </div>

    <div class="grid grid-4" style="margin-bottom: 18px">
      <StatCard :label="t('payments.statTotalReceived')" :value="currency(summary.total)" :icon="Wallet" tone="primary" :hint="t('payments.statTotalHint')" :sparkline="[40, 52, 49, 61, 70, 78]" />
      <StatCard :label="t('payments.statReceivedMonth')" :value="currency(summary.thisMonth)" :icon="ArrowDownLeft" tone="success" :delta="t('payments.currentPeriod')" delta-tone="info" />
      <StatCard :label="t('payments.statTransactions')" :value="summary.count" :icon="CreditCard" tone="violet" :hint="t('payments.statTransactionsHint')" />
      <StatCard :label="t('payments.statAverage')" :value="currency(summary.average)" :icon="TrendingUp" tone="info" :hint="t('payments.statAverageHint')" />
    </div>

    <section class="card card-pad" style="margin-bottom: 18px">
      <div class="row justify-between wrap gap-12" style="margin-bottom: 14px">
        <div>
          <h2 class="section-title">{{ t('payments.methodsTitle') }}</h2>
          <p class="muted" style="font-size: 12px; margin-top: 2px">{{ t('payments.methodsSubtitle') }}</p>
        </div>
        <span class="badge badge-success"><span class="dot"></span> {{ t('payments.successfulRate', { percent: 100 }) }}</span>
      </div>
      <div class="methods-grid">
        <div v-for="method in byMethod" :key="method.name" class="method-item">
          <div class="row justify-between" style="margin-bottom: 8px">
            <span class="row gap-8"><Landmark :size="15" class="muted" /> <strong style="font-size: 12.5px">{{ method.name }}</strong></span>
            <strong style="font-size: 13px">{{ method.percent }}%</strong>
          </div>
          <div class="progress"><span :style="{ width: `${method.percent}%` }"></span></div>
          <small class="subtle" style="display: block; margin-top: 6px">{{ t('payments.collectedAmount', { amount: currency(method.amount) }) }}</small>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="toolbar">
        <div class="search-field" style="flex: 1; min-width: 200px">
          <Search :size="15" />
          <input v-model="search" class="input" :placeholder="t('payments.searchPlaceholder')" />
        </div>
        <select v-model="methodFilter" class="select" style="width: 160px">
          <option value="all">{{ t('payments.allMethods') }}</option>
          <option v-for="method in methods" :key="method">{{ method }}</option>
        </select>
        <button class="btn btn-sm" :class="{ 'btn-primary': advancedOpen }" @click="advancedOpen = !advancedOpen">
          <SlidersHorizontal :size="15" /> {{ t('payments.filters') }}
          <span v-if="activeFilterCount" class="filter-count">{{ activeFilterCount }}</span>
        </button>
        <button v-if="activeFilterCount" class="btn btn-ghost btn-sm" @click="clearFilters"><X :size="14" /> {{ t('payments.clear') }}</button>
      </div>

      <div v-if="advancedOpen" class="filter-panel">
        <div class="filter-grid">
          <div class="field">
            <label class="field-label">{{ t('payments.filterResident') }}</label>
            <input v-model="residentQuery" class="input" :placeholder="t('payments.filterResidentPlaceholder')" />
          </div>
          <div class="field">
            <label class="field-label">{{ t('payments.filterYear') }}</label>
            <select v-model="yearFilter" class="select">
              <option value="all">{{ t('payments.allYears') }}</option>
              <option v-for="year in years" :key="year" :value="year">{{ year }}</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label">{{ t('payments.filterMonth') }}</label>
            <select v-model="monthFilter" class="select">
              <option value="all">{{ t('payments.allMonths') }}</option>
              <option v-for="[value, label] in months" :key="value" :value="value">{{ label }}</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label">{{ t('payments.paidFrom') }}</label>
            <input v-model="dateFrom" class="input" type="date" />
          </div>
          <div class="field">
            <label class="field-label">{{ t('payments.paidTo') }}</label>
            <input v-model="dateTo" class="input" type="date" />
          </div>
        </div>
        <div class="row gap-8 wrap preset-row">
          <span class="subtle" style="font-size: 11.5px">{{ t('payments.quickRanges') }}</span>
          <button v-for="preset in presets" :key="preset.key" class="btn btn-sm" @click="applyPreset(preset.key)">{{ preset.label }}</button>
        </div>
      </div>

      <div v-if="filtered.length" class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>{{ t('payments.colPayment') }}</th>
              <th>{{ t('payments.resident') }}</th>
              <th>{{ t('payments.colUnitProperty') }}</th>
              <th>{{ t('payments.colMethod') }}</th>
              <th>{{ t('payments.paidOn') }}</th>
              <th class="num">{{ t('common.amount') }}</th>
              <th>{{ t('common.status') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="payment in filtered" :key="payment.id" class="clickable" @click="selected = payment">
              <td class="muted">#PAY-{{ String(payment.id).padStart(4, '0') }}</td>
              <td>
                <div class="row gap-8">
                  <span class="avatar avatar-sm" :style="{ background: payment.tenant?.avatar_color || 'var(--avatar-fallback)' }">{{ initials(payment.tenant?.name || payment.payer?.name || '?') }}</span>
                  <strong>{{ payment.tenant?.name || payment.payer?.name }}</strong>
                </div>
              </td>
              <td>
                <div class="col"><strong>{{ payment.unit?.unit_number }}</strong><small class="muted">{{ payment.property?.name }}</small></div>
              </td>
              <td>
                <span class="row gap-6"><Landmark :size="14" class="subtle" /> {{ payment.method }}</span>
              </td>
              <td class="muted">{{ formatDate(payment.paid_at) }}</td>
              <td class="num"><strong>{{ currency(payment.amount) }}</strong></td>
              <td><StatusBadge :status="payment.status" /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="empty-state">
        <div class="empty-icon"><CreditCard :size="20" /></div>
        <strong>{{ t('payments.emptyTitle') }}</strong>
        <span>{{ t('payments.emptyHint') }}</span>
      </div>
      <div class="table-footer">
        <span>{{ t('payments.showing', { shown: filtered.length, total: store.paymentsDetailed.length }) }}</span>
        <span>{{ t('payments.inResults', { amount: currency(filtered.reduce((s, p) => s + p.amount, 0)) }) }}</span>
      </div>
    </section>

    <DetailDrawer
      :open="!!selected"
      :eyebrow="t('payments.drawerEyebrow')"
      :title="selected ? t('payments.receiptTitle', { id: String(selected.id).padStart(4, '0') }) : ''"
      :subtitle="selected ? t('payments.receivedSubtitle', { date: formatDate(selected.paid_at) }) : ''"
      @close="selected = null"
    >
      <template v-if="selected" #default>
        <div class="receipt-amount">
          <span class="muted" style="font-size: 12px">{{ t('payments.amountPaid') }}</span>
          <strong>{{ currency(selected.amount) }}</strong>
          <StatusBadge :status="selected.status" />
        </div>
        <div class="detail-list">
          <div v-for="field in drawerFields" :key="field.label" class="detail-row">
            <span class="detail-key">{{ field.label }}</span>
            <span class="detail-val" :style="field.tone ? { color: `var(--${field.tone})` } : null">{{ field.value }}</span>
          </div>
        </div>

        <div class="drawer-section">
          <h4 class="section-title" style="margin-bottom: 10px">{{ t('payments.proofTitle') }}</h4>
          <div class="row gap-8 wrap">
            <button class="btn btn-sm" type="button" :disabled="!proof?.url" @click="viewProof">{{ t('payments.viewProof') }}</button>
            <label class="btn btn-sm">
              <Upload :size="14" /> {{ t('payments.uploadProof') }}
              <input class="visually-hidden" type="file" accept=".pdf,.jpg,.jpeg,.png" @change="uploadProof" />
            </label>
          </div>
          <p v-if="!proof?.url" class="muted" style="font-size: 12px; margin-top: 8px">{{ t('payments.noProof') }}</p>
        </div>

        <div class="drawer-section">
          <div class="row justify-between" style="margin-bottom: 10px">
            <h4 class="section-title">{{ t('payments.refundsTitle') }}</h4>
            <button class="btn btn-sm btn-primary" type="button" @click="openRefund"><RotateCcw :size="14" /> {{ t('payments.addRefund') }}</button>
          </div>
          <div v-if="store.refunds.length" class="refund-list">
            <button v-for="refund in store.refunds" :key="refund.id ?? JSON.stringify(refund)" class="refund-item" type="button" @click="viewRefund(refund)">
              <span class="col"><strong>#{{ refund.id ?? '—' }}</strong><small class="muted">{{ refund.remarks ?? '' }}</small></span>
              <span class="row gap-8"><strong>{{ refund.amount ? currency(refund.amount) : '—' }}</strong><span class="badge badge-neutral">{{ refund.status ?? '—' }}</span></span>
            </button>
          </div>
          <p v-else class="muted" style="font-size: 12px">{{ t('payments.refundEmpty') }}</p>
        </div>
      </template>
      <template #footer>
        <button class="btn" type="button" @click="selected = null">{{ t('common.close') }}</button>
        <button class="btn" type="button" :disabled="!selected?.rent_charge_id" @click="resendInvoice"><Send :size="14" /> {{ t('payments.resendInvoice') }}</button>
      </template>
    </DetailDrawer>

    <BaseModal :open="showRefund" :title="t('payments.addRefund')" @close="showRefund = false">
      <div class="form-grid">
        <div class="field"><label class="field-label">{{ t('payments.refundAmount') }}</label><input v-model="refundForm.amount" class="input" type="number" min="0.01" step="0.01" /></div>
        <div class="field"><label class="field-label">{{ t('payments.refundRemarks') }}</label><input v-model="refundForm.remarks" class="input" /></div>
      </div>
      <template #footer>
        <button class="btn" type="button" @click="showRefund = false">{{ t('common.cancel') }}</button>
        <button class="btn btn-primary" type="button" @click="saveRefund">{{ t('common.save') }}</button>
      </template>
    </BaseModal>

    <BaseModal :open="!!selectedRefund" :title="t('payments.refundDetailTitle')" @close="selectedRefund = null">
      <div v-if="selectedRefund" class="detail-list">
        <div v-for="field in refundFields" :key="field.label" class="detail-row">
          <span class="detail-key">{{ field.label }}</span>
          <span class="detail-val">{{ field.value }}</span>
        </div>
      </div>
      <template #footer><button class="btn" type="button" @click="selectedRefund = null">{{ t('common.close') }}</button></template>
    </BaseModal>
    <PaginationBar :meta="store.apiMeta('payments')" :model-value="Number(route.query.page) || 1" @update:model-value="setPage" />
  </div>
</template>

<style scoped>
.methods-grid { display: flex; flex-wrap: wrap; gap: 18px; }
.method-item { flex: 1 1 180px; min-width: 0; }
.receipt-amount { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 20px; margin-bottom: 16px; border-radius: 12px; background: var(--success-soft); }
.receipt-amount strong { font-size: 30px; letter-spacing: -0.04em; color: var(--success); }
.drawer-section { margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--border); }
.visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.refund-list { display: flex; flex-direction: column; gap: 6px; }
.refund-item { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; text-align: left; padding: 9px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-2); color: var(--text); cursor: pointer; }
.refund-item:hover { border-color: var(--primary); }
</style>
