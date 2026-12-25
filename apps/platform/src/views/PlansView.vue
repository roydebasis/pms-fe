<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePlatformStore } from '../stores/app'
import { can } from '../composables/useAuth'
import BaseModal from '@zoniq/shared/components/BaseModal.vue'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { runAction } from '@zoniq/shared/composables/useAction'
import { notify } from '@zoniq/shared/composables/useUi'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = usePlatformStore()
const plans = computed(() => store.plans ?? [])

const emptyForm = () => ({
  name: '',
  slug: '',
  amount: '',
  currency: 'BDT',
  billing_interval: 'monthly',
  trial_days: 0,
  is_active: true,
})
const form = ref(emptyForm())

const editing = ref(null)
const editForm = ref(emptyForm())
const deleting = ref(null)

const intervalLabel = (value) => (value === 'yearly' ? t('platform.yearly') : t('platform.monthly'))

usePageLoad({ plans: () => (can('platform.plans.view') ? store.loadPlans() : Promise.resolve()) })

function valid(value) {
  return Boolean(value.name && value.slug && value.amount !== '' && value.currency)
}

async function submit() {
  if (!valid(form.value)) {
    notify(t('platform.requiredFields'), 'error')
    return
  }
  const saved = await runAction(
    () =>
      store.createPlan({
        ...form.value,
        amount: String(form.value.amount),
        trial_days: Number(form.value.trial_days) || 0,
      }),
    'platform.createPlan',
  )
  if (saved) form.value = emptyForm()
}

function openEdit(plan) {
  editing.value = plan
  editForm.value = {
    name: plan.name ?? '',
    slug: plan.slug ?? '',
    amount: plan.amount ?? '',
    currency: plan.currency ?? 'BDT',
    billing_interval: plan.billing_interval ?? 'monthly',
    trial_days: plan.trial_days ?? 0,
    is_active: Boolean(plan.is_active),
  }
}

async function saveEdit() {
  if (!valid(editForm.value)) {
    notify(t('platform.requiredFields'), 'error')
    return
  }
  const saved = await runAction(
    () =>
      store.updatePlan(editing.value.id, {
        ...editForm.value,
        amount: String(editForm.value.amount),
        trial_days: Number(editForm.value.trial_days) || 0,
      }),
    'platform.planUpdated',
  )
  if (saved) editing.value = null
}

async function confirmDelete() {
  const saved = await runAction(() => store.removePlan(deleting.value.id), 'platform.planDeleted')
  if (saved) deleting.value = null
}
</script>

<template>
  <div class="stack">
    <h1>{{ t('platform.plans') }}</h1>
    <p v-if="!can('platform.plans.view')" class="card card-pad muted">{{ t('platform.noAccess') }}</p>
    <template v-else>
      <PageState :loading="store.isLoading('plans')" :error="store.apiError('plans')" :empty="store.isLoaded('plans') && !plans.length" />
      <section v-if="can('platform.plans.manage')" class="card card-pad form">
        <div class="row">
          <div class="col">
            <label class="field-label">{{ t('platform.planName') }}</label>
            <input v-model="form.name" class="input" />
          </div>
          <div class="col">
            <label class="field-label">{{ t('platform.slug') }}</label>
            <input v-model="form.slug" class="input" />
          </div>
        </div>
        <div class="row">
          <div class="col">
            <label class="field-label">{{ t('platform.amount') }}</label>
            <input v-model="form.amount" class="input" type="number" min="0" step="0.01" />
          </div>
          <div class="col">
            <label class="field-label">{{ t('platform.currency') }}</label>
            <input v-model="form.currency" class="input" maxlength="3" />
          </div>
        </div>
        <div class="row">
          <div class="col">
            <label class="field-label">{{ t('platform.billingInterval') }}</label>
            <select v-model="form.billing_interval" class="select">
              <option value="monthly">{{ t('platform.monthly') }}</option>
              <option value="yearly">{{ t('platform.yearly') }}</option>
            </select>
          </div>
          <div class="col">
            <label class="field-label">{{ t('platform.trialDays') }}</label>
            <input v-model="form.trial_days" class="input" type="number" min="0" max="365" />
          </div>
        </div>
        <label class="check"><input v-model="form.is_active" type="checkbox" /> {{ t('status.active') }}</label>
        <button class="btn btn-primary" type="button" @click="submit">{{ t('platform.createPlan') }}</button>
      </section>
      <div class="card table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>{{ t('platform.planName') }}</th>
              <th class="num">{{ t('platform.amount') }}</th>
              <th>{{ t('platform.billingInterval') }}</th>
              <th>{{ t('common.status') }}</th>
              <th v-if="can('platform.plans.manage')"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="plan in plans" :key="plan.id">
              <td>
                {{ plan.name }}
                <span class="muted">· {{ plan.slug }}</span>
              </td>
              <td class="num">{{ plan.amount }} {{ plan.currency }}</td>
              <td>{{ intervalLabel(plan.billing_interval) }}</td>
              <td>{{ plan.is_active ? t('status.active') : t('status.inactive') }}</td>
              <td v-if="can('platform.plans.manage')" class="actions">
                <button class="btn btn-sm" type="button" @click="openEdit(plan)">{{ t('platform.editPlan') }}</button>
                <button class="btn btn-sm btn-danger" type="button" @click="deleting = plan">{{ t('platform.deletePlan') }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :meta="store.apiMeta('plans')" />
    </template>

    <BaseModal :open="Boolean(editing)" :title="t('platform.editPlan')" @close="editing = null">
      <div class="form">
        <div class="row">
          <div class="col">
            <label class="field-label">{{ t('platform.planName') }}</label>
            <input v-model="editForm.name" class="input" />
          </div>
          <div class="col">
            <label class="field-label">{{ t('platform.slug') }}</label>
            <input v-model="editForm.slug" class="input" />
          </div>
        </div>
        <div class="row">
          <div class="col">
            <label class="field-label">{{ t('platform.amount') }}</label>
            <input v-model="editForm.amount" class="input" type="number" min="0" step="0.01" />
          </div>
          <div class="col">
            <label class="field-label">{{ t('platform.currency') }}</label>
            <input v-model="editForm.currency" class="input" maxlength="3" />
          </div>
        </div>
        <div class="row">
          <div class="col">
            <label class="field-label">{{ t('platform.billingInterval') }}</label>
            <select v-model="editForm.billing_interval" class="select">
              <option value="monthly">{{ t('platform.monthly') }}</option>
              <option value="yearly">{{ t('platform.yearly') }}</option>
            </select>
          </div>
          <div class="col">
            <label class="field-label">{{ t('platform.trialDays') }}</label>
            <input v-model="editForm.trial_days" class="input" type="number" min="0" max="365" />
          </div>
        </div>
        <label class="check"><input v-model="editForm.is_active" type="checkbox" /> {{ t('status.active') }}</label>
        <div class="actions">
          <button class="btn" type="button" @click="editing = null">{{ t('common.cancel') }}</button>
          <button class="btn btn-primary" type="button" @click="saveEdit">{{ t('platform.save') }}</button>
        </div>
      </div>
    </BaseModal>

    <BaseModal :open="Boolean(deleting)" :title="t('platform.deletePlan')" @close="deleting = null">
      <p>{{ t('platform.deleteConfirm') }}</p>
      <div class="actions">
        <button class="btn" type="button" @click="deleting = null">{{ t('common.cancel') }}</button>
        <button class="btn btn-danger" type="button" @click="confirmDelete">{{ t('platform.deletePlan') }}</button>
      </div>
    </BaseModal>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
.form { display: flex; flex-direction: column; gap: 10px; }
.row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.col { display: flex; flex-direction: column; gap: 6px; }
.check { display: flex; align-items: center; gap: 8px; font-size: 12px; }
.actions { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; }
.num { text-align: right; }
@media (max-width: 700px) { .row { grid-template-columns: 1fr; } }
</style>
