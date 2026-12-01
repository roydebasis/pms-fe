<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRenterStore } from '../stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { currency, formatDate } from '@zoniq/shared/utils/format'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = useRenterStore()
const leases = computed(() => store.leases ?? [])
const ledger = computed(() => store.ledger ?? null)
const charges = computed(() => ledger.value?.charges ?? [])
const openLeaseId = ref(null)

async function openLedger(id) {
  openLeaseId.value = id
  await store.loadLedger(id)
}

usePageLoad({ leases: () => store.loadLeases() })
</script>

<template>
  <div class="stack">
    <PageState :loading="store.isLoading('leases')" :error="store.apiError('leases')" :empty="store.isLoaded('leases') && !leases.length" />
    <h1>{{ t('renter.leases') }}</h1>
    <div class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>{{ t('properties.title') }}</th>
            <th>{{ t('maintenance.fieldUnit') }}</th>
            <th>{{ t('rentCharges.dueDate') }}</th>
            <th class="num">{{ t('leases.monthlyRent') }}</th>
            <th>{{ t('common.status') }}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="lease in leases" :key="lease.id">
            <td>{{ lease.property_name ?? '—' }}</td>
            <td>{{ lease.unit_number ?? '—' }}</td>
            <td class="muted">{{ formatDate(lease.start_date) }} – {{ formatDate(lease.end_date) }}</td>
            <td class="num">{{ currency(lease.monthly_rent) }}</td>
            <td>{{ lease.status }}</td>
            <td>
              <button class="btn btn-sm" type="button" @click="openLedger(lease.id)">{{ t('renter.ledger') }}</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <PaginationBar :meta="store.apiMeta('leases')" />

    <section v-if="openLeaseId && ledger" class="stack">
      <h2>{{ t('renter.ledger') }}</h2>
      <PageState :loading="store.isLoading('ledger')" :error="store.apiError('ledger')" :empty="!charges.length" />
      <div class="card card-pad balance">
        <span>{{ t('renter.balanceDue') }}</span>
        <strong>{{ currency(ledger.balance_due, { currency: ledger.currency }) }}</strong>
      </div>
      <div class="card table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>{{ t('rentCharges.dueDate') }}</th>
              <th>{{ t('reports.period') }}</th>
              <th class="num">{{ t('common.amount') }}</th>
              <th class="num">{{ t('payments.amountPaid') }}</th>
              <th>{{ t('common.status') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="charge in charges" :key="charge.id">
              <td>{{ formatDate(charge.due_date) }}</td>
              <td class="muted">{{ formatDate(charge.period_start) }} – {{ formatDate(charge.period_end) }}</td>
              <td class="num">{{ currency(charge.total_due, { currency: charge.currency }) }}</td>
              <td class="num">{{ currency(charge.amount_paid, { currency: charge.currency }) }}</td>
              <td>{{ charge.status }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
h2 { font-size: 17px; font-weight: 700; }
.num { text-align: right; }
.balance { display: flex; align-items: center; justify-content: space-between; }
.balance strong { font-size: 20px; }
</style>
