<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Play } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import { currency } from '@zoniq/shared/utils/format'
import { notify } from '@zoniq/shared/composables/useUi'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const store = useAppStore()
const methods = computed(() => store.payment_methods ?? [])
const methodId = ref('')
const amount = ref('')
const leaseId = ref('')
const chargeId = ref('')
const result = ref(null)

onMounted(() => store.loadPaymentMethods().catch(() => {}))

const selected = computed(() => methods.value.find((method) => String(method.value ?? method.id) === String(methodId.value)))

async function checkout() {
  if (!selected.value || !amount.value || !leaseId.value) {
    notify(t('paymentMethods.selectMethod'), 'error')
    return
  }
  const gateway = selected.value.gateway
  if (gateway !== 'stripe' && gateway !== 'sslcommerz') {
    notify(t('paymentMethods.noGateway'), 'error')
    return
  }
  const base = {
    lease_id: Number(leaseId.value),
    rent_charge_id: chargeId.value ? Number(chargeId.value) : null,
    amount: Number(amount.value),
    currency: store.api.dashboard?.currency ?? 'BDT',
  }
  await runAction(async () => {
    // /payments/intent has no `method` field; only the hosted session does.
    result.value = gateway === 'stripe'
      ? await store.paymentIntent(base)
      : await store.sslcommerzSession({
          ...base,
          method: ['bkash', 'nagad', 'bank_transfer'].includes(selected.value.value)
            ? selected.value.value
            : 'sslcommerz',
        })
  })
}
</script>

<template>
  <div class="page">
    <PageState
      :loading="store.isLoading('paymentMethods')"
      :error="store.apiError('paymentMethods')"
      :empty="store.isLoaded('paymentMethods') && methods.length === 0"
    />
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('route.paymentMethodsTitle') }}</h1>
        <p class="page-subtitle">{{ t('route.paymentMethodsSubtitle') }}</p>
      </div>
    </div>

    <div class="card table-wrap">
      <table class="table">
        <thead><tr><th>{{ t('paymentMethods.label') }}</th><th>{{ t('paymentMethods.gateway') }}</th></tr></thead>
        <tbody>
          <tr v-for="method in methods" :key="method.value ?? method.id">
            <td><strong>{{ method.label ?? method.value }}</strong></td>
            <td><span class="badge" :class="method.gateway ? 'badge-primary' : 'badge-neutral'">{{ method.gateway ?? t('paymentMethods.noGateway') }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <section class="card card-pad">
      <h2 class="section-title">{{ t('paymentMethods.checkout') }}</h2>
      <div class="form-grid">
        <div class="field">
          <label class="field-label">{{ t('paymentMethods.selectMethod') }}</label>
          <select v-model="methodId" class="select">
            <option value="">{{ t('paymentMethods.selectMethod') }}</option>
            <option v-for="method in methods" :key="method.value ?? method.id" :value="method.value ?? method.id">{{ method.label ?? method.value }}</option>
          </select>
        </div>
        <div class="field"><label class="field-label">{{ t('paymentMethods.amount') }}</label><input v-model="amount" class="input" type="number" min="0" /></div>
        <div class="field"><label class="field-label">{{ t('paymentMethods.lease') }}</label><input v-model.number="leaseId" class="input" type="number" /></div>
        <div class="field"><label class="field-label">{{ t('paymentMethods.charge') }}</label><input v-model.number="chargeId" class="input" type="number" /></div>
      </div>
      <button class="btn btn-primary" type="button" @click="checkout"><Play :size="15" /> {{ t('paymentMethods.checkout') }}</button>
      <div v-if="result" class="result">
        <p><strong>{{ t('paymentMethods.result') }}</strong></p>
        <p v-if="result.client_secret">{{ t('paymentMethods.clientSecret') }}: <code>{{ result.client_secret }}</code></p>
        <p v-if="result.session_key">{{ t('paymentMethods.sessionKey') }}: <code>{{ result.session_key }}</code></p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; }
.page-header { display: flex; align-items: center; justify-content: space-between; }
.page-title { font-size: 22px; font-weight: 750; }
.page-subtitle { color: var(--text-muted); font-size: 13px; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 14px 0; }
.result { margin-top: 14px; padding: 12px; border-radius: 10px; background: var(--surface-2); font-size: 12px; }
@media (max-width: 640px) { .form-grid { grid-template-columns: 1fr; } }
</style>
