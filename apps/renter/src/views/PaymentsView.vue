<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRenterStore } from '../stores/app'
import { currentTenant } from '../composables/useAuth'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { openSignedUrl } from '@zoniq/shared/api/signedUrl'
import { currency } from '@zoniq/shared/utils/format'
import { notify } from '@zoniq/shared/composables/useUi'
import { runAction } from '@zoniq/shared/composables/useAction'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = useRenterStore()
const payments = computed(() => store.payments ?? [])
const leases = computed(() => store.leases ?? [])
const methods = computed(() => store.paymentMethods ?? [])

const checkout = ref({ lease_id: '', amount: '', method: '' })
const paying = ref(false)
const proofFiles = ref({})

usePageLoad({
  payments: () => store.loadPayments(),
  paymentMethods: () => store.loadPaymentMethods(),
  leases: () => store.loadLeases(),
})

const methodLabel = (value) => methods.value.find((m) => m.value === value)?.label ?? value
const canUploadProof = (payment) => payment.paid_by_tenant_id === currentTenant.value?.id

async function startCheckout() {
  if (!checkout.value.lease_id || !checkout.value.amount || !checkout.value.method) {
    notify(t('renter.checkoutIncomplete'), 'error')
    return
  }
  paying.value = true
  try {
    const data = await store.startCheckout({
      lease_id: Number(checkout.value.lease_id),
      amount: String(checkout.value.amount),
      method: checkout.value.method,
    })
    notify(t('renter.checkoutStarted'))
    openSignedUrl(data?.redirect_url)
  } catch (error) {
    notify(t(error?.i18nKey ?? 'errors.SERVER_ERROR'), 'error')
  } finally {
    paying.value = false
  }
}

function setProofFile(paymentId, event) {
  proofFiles.value[paymentId] = event.target.files?.[0] ?? null
}

async function uploadProof(payment) {
  const file = proofFiles.value[payment.id]
  if (!file) return
  const form = new FormData()
  form.append('file', file)
  const saved = await runAction(() => store.uploadPaymentProof(payment.id, form), 'renter.proofUploaded')
  if (saved) proofFiles.value[payment.id] = null
}

async function viewProof(payment) {
  try {
    const data = await store.paymentProof(payment.id)
    openSignedUrl(data?.url)
  } catch (error) {
    notify(t(error?.status === 404 ? 'renter.noProof' : (error?.i18nKey ?? 'errors.SERVER_ERROR')), 'error')
  }
}
</script>

<template>
  <div class="stack">
    <h1>{{ t('renter.payments') }}</h1>

    <section class="card card-pad form">
      <h2>{{ t('renter.payOnline') }}</h2>
      <div class="row">
        <div class="col">
          <label class="field-label">{{ t('renter.selectLease') }}</label>
          <select v-model="checkout.lease_id" class="select">
            <option value="">{{ t('renter.selectLease') }}</option>
            <option v-for="lease in leases" :key="lease.id" :value="lease.id">
              {{ lease.property_name ?? '—' }} · {{ lease.unit_number ?? `#${lease.unit_id}` }}
            </option>
          </select>
        </div>
        <div class="col">
          <label class="field-label">{{ t('common.amount') }}</label>
          <input v-model="checkout.amount" class="input" type="number" min="10" step="0.01" />
        </div>
        <div class="col">
          <label class="field-label">{{ t('paymentMethods.label') }}</label>
          <select v-model="checkout.method" class="select">
            <option value="">{{ t('paymentMethods.selectMethod') }}</option>
            <option v-for="method in methods" :key="method.value" :value="method.value">{{ method.label }}</option>
          </select>
        </div>
      </div>
      <button class="btn btn-primary" type="button" :disabled="paying" @click="startCheckout">{{ t('renter.checkout') }}</button>
    </section>

    <PageState :loading="store.isLoading('payments')" :error="store.apiError('payments')" :empty="store.isLoaded('payments') && !payments.length" />
    <div class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>{{ t('paymentMethods.label') }}</th>
            <th class="num">{{ t('common.amount') }}</th>
            <th>{{ t('common.status') }}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="payment in payments" :key="payment.id">
            <td>{{ methodLabel(payment.method) }}</td>
            <td class="num">{{ currency(payment.amount, { currency: payment.currency }) }}</td>
            <td>{{ payment.status }}</td>
            <td class="actions">
              <template v-if="canUploadProof(payment)">
                <input class="file" type="file" accept=".pdf,.jpg,.jpeg,.png" @change="setProofFile(payment.id, $event)" />
                <button class="btn btn-sm" type="button" :disabled="!proofFiles[payment.id]" @click="uploadProof(payment)">{{ t('renter.uploadProof') }}</button>
                <button class="btn btn-sm" type="button" @click="viewProof(payment)">{{ t('renter.viewProof') }}</button>
              </template>
            </td>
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
h2 { font-size: 16px; font-weight: 700; margin-bottom: 10px; }
.form { display: flex; flex-direction: column; gap: 10px; }
.row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.col { display: flex; flex-direction: column; gap: 6px; }
.num { text-align: right; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.file { font-size: 11px; max-width: 170px; }
@media (max-width: 800px) { .row { grid-template-columns: 1fr; } }
</style>
