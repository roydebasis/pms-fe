<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRenterStore } from '../stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { currency } from '@zoniq/shared/utils/format'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = useRenterStore()
const payments = computed(() => store.payments ?? [])
usePageLoad({ payments: () => store.loadPayments() })
</script>

<template>
  <div class="stack">
    <PageState :loading="store.isLoading('payments')" :error="store.apiError('payments')" :empty="store.isLoaded('payments') && !payments.length" />
    <h1>{{ t('renter.payments') }}</h1>
    <div class="card table-wrap">
      <table class="table">
        <thead><tr><th>{{ t('paymentMethods.label') }}</th><th class="num">{{ t('common.amount') }}</th><th>{{ t('common.status') }}</th></tr></thead>
        <tbody>
          <tr v-for="payment in payments" :key="payment.id">
            <td>{{ payment.method ?? '—' }}</td>
            <td class="num">{{ currency(payment.amount, { currency: payment.currency }) }}</td>
            <td>{{ payment.status }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <PaginationBar :meta="store.apiMeta('payments')" />
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
.num { text-align: right; }
</style>
