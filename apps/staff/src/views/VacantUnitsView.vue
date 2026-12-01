<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { currency, formatDate, titleCase } from '@zoniq/shared/utils/format'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const store = useAppStore()
const units = computed(() => store.vacant_units ?? [])

function setPage(page) {
  router.push({ query: { ...route.query, page: String(page) } })
}

usePageLoad({
  vacantUnits: () => store.loadVacantUnits({ page: Number(route.query.page) || 1, q: route.query.q }),
})
</script>

<template>
  <div class="page">
    <PageState
      :loading="store.isLoading('vacantUnits')"
      :error="store.apiError('vacantUnits')"
      :empty="store.isLoaded('vacantUnits') && units.length === 0"
    />
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('route.vacantUnitsTitle') }}</h1>
        <p class="page-subtitle">{{ t('route.vacantUnitsSubtitle') }}</p>
      </div>
    </div>
    <div class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>{{ t('vacantUnits.unit') }}</th>
            <th>{{ t('vacantUnits.property') }}</th>
            <th class="num">{{ t('vacantUnits.baseRent') }}</th>
            <th>{{ t('vacantUnits.since') }}</th>
            <th class="num">{{ t('vacantUnits.days') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="unit in units" :key="unit.id">
            <td><strong>{{ unit.unit_number }}</strong> <span class="badge badge-neutral">{{ titleCase(unit.type || 'apartment') }}</span></td>
            <td>{{ store.propertyById(unit.property_id)?.name ?? ` #${unit.property_id}` }}</td>
            <td class="num">{{ currency(unit.base_rent) }}</td>
            <td class="muted">{{ formatDate(unit.vacant_since) }}</td>
            <td class="num">{{ unit.vacancy_duration_days ?? '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <PaginationBar :meta="store.apiMeta('vacantUnits')" :model-value="Number(route.query.page) || 1" @update:model-value="setPage" />
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; }
.page-header { display: flex; align-items: center; justify-content: space-between; }
.page-title { font-size: 22px; font-weight: 750; }
.page-subtitle { color: var(--text-muted); font-size: 13px; }
.num { text-align: right; }
</style>
