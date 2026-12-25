<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Download, Play } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import { currency } from '@zoniq/shared/utils/format'
import { notify } from '@zoniq/shared/composables/useUi'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const store = useAppStore()

const types = [
  { id: 'monthly-income', labelKey: 'reports.monthlyIncome' },
  { id: 'property-income', labelKey: 'reports.propertyIncome' },
  { id: 'income-vs-expense', labelKey: 'reports.incomeVsExpense' },
]
const type = ref('monthly-income')
const today = new Date().toISOString().slice(0, 10)
const from = ref(`${today.slice(0, 8)}01`)
const to = ref(today)
const propertyId = ref('')

const columns = computed(() => store.report?.columns ?? [])
const rows = computed(() => store.report?.rows ?? [])
const totals = computed(() => store.report?.totals ?? {})

const columnLabel = (key) => {
  const map = { period: 'reports.period', income: 'reports.income', expense: 'reports.expense', net: 'reports.net', property_name: 'reports.property' }
  return map[key] ? t(map[key]) : t(`reports.column.${key}`)
}
const cell = (row, key) => {
  const value = row[key]
  if (typeof value === 'number' && ['income', 'expense', 'net'].includes(key)) return currency(value)
  return value ?? '—'
}

const query = () => ({
  from: from.value,
  to: to.value,
  ...(propertyId.value ? { property_id: propertyId.value } : {}),
})

async function run() {
  await runAction(() => store.loadReport(type.value, query()))
}

async function download(format) {
  await runAction(async () => {
    const blob = await store.exportReport({ ...query(), type: type.value, format })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${type.value}.${format}`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  })
}

onMounted(run)
watch([type, from, to, propertyId], run)
watch(() => store.orgProperties.length, () => store.loadProperties())
</script>

<template>
  <div class="page">
    <PageState
      :loading="store.isLoading('reports')"
      :error="store.apiError('reports')"
      :empty="store.isLoaded('reports') && rows.length === 0"
    />

    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('route.reportsTitle') }}</h1>
        <p class="page-subtitle">{{ t('route.reportsSubtitle') }}</p>
      </div>
      <div class="header-actions">
        <button class="btn" type="button" @click="download('csv')"><Download :size="15" /> {{ t('reports.exportCsv') }}</button>
        <button class="btn" type="button" @click="download('xlsx')"><Download :size="15" /> {{ t('reports.exportXlsx') }}</button>
      </div>
    </div>

    <div class="toolbar">
      <div class="tabs" role="tablist">
        <button
          v-for="option in types"
          :key="option.id"
          class="tab"
          :class="{ selected: type === option.id }"
          type="button"
          role="tab"
          :aria-selected="type === option.id"
          @click="type = option.id"
        >{{ t(option.labelKey) }}</button>
      </div>
      <input v-model="from" class="input" type="date" :aria-label="t('reports.from')" />
      <input v-model="to" class="input" type="date" :aria-label="t('reports.to')" />
      <select v-model="propertyId" class="select" :aria-label="t('reports.property')">
        <option value="">{{ t('reports.allProperties') }}</option>
        <option v-for="property in store.orgProperties" :key="property.id" :value="property.id">{{ property.name }}</option>
      </select>
      <button class="btn btn-primary" type="button" @click="run"><Play :size="15" /> {{ t('reports.run') }}</button>
    </div>

    <div class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th v-for="column in columns" :key="column">{{ columnLabel(column) }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, index) in rows" :key="index">
            <td v-for="column in columns" :key="column" :class="{ num: ['income', 'expense', 'net'].includes(column) }">{{ cell(row, column) }}</td>
          </tr>
        </tbody>
        <tfoot v-if="Object.keys(totals).length">
          <tr>
            <td v-for="column in columns" :key="column"><strong>{{ totals[column] ?? '—' }}</strong></td>
          </tr>
        </tfoot>
      </table>
    </div>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; }
.page-title { font-size: 22px; font-weight: 750; }
.page-subtitle { color: var(--text-muted); font-size: 13px; }
.header-actions, .toolbar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.tabs { display: flex; gap: 6px; flex-wrap: wrap; }
@media (max-width: 640px) {
  .toolbar .tabs { flex: 1 1 100%; }
  .toolbar .input, .toolbar .select { flex: 1 1 130px; min-width: 0; }
}
.tab { padding: 8px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text-muted); font-size: 12px; cursor: pointer; }
.tab.selected { border-color: var(--primary); color: var(--primary-text); background: var(--primary-soft); }
.num { text-align: right; }
</style>
