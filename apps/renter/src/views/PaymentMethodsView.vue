<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRenterStore } from '../stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = useRenterStore()
const methods = computed(() => store.paymentMethods ?? [])
usePageLoad({ paymentMethods: () => store.loadPaymentMethods() })
</script>

<template>
  <div class="stack">
    <h1>{{ t('nav.paymentMethods') }}</h1>
    <PageState :loading="store.isLoading('paymentMethods')" :error="store.apiError('paymentMethods')" :empty="store.isLoaded('paymentMethods') && !methods.length" />
    <div class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>{{ t('paymentMethods.label') }}</th>
            <th>{{ t('paymentMethods.gateway') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="method in methods" :key="method.value">
            <td>{{ method.label }}</td>
            <td>{{ method.gateway ?? t('paymentMethods.noGateway') }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
</style>
