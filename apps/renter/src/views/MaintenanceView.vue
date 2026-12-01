<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRenterStore } from '../stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import { runAction } from '@zoniq/shared/composables/useAction'
import { notify } from '@zoniq/shared/composables/useUi'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = useRenterStore()
const leases = computed(() => store.leases ?? [])
const form = ref({ unit_id: '', title: '', description: '', category: 'other', priority: 'medium' })
const comments = ref({})

const categories = ['plumbing', 'electrical', 'hvac', 'appliance', 'structural', 'pest', 'other']
const priorities = ['low', 'medium', 'high', 'emergency']

const categoryLabel = (value) => (value ? t(`renter.category${value.charAt(0).toUpperCase()}${value.slice(1)}`) : '—')
const priorityLabel = (value) => (value ? t(`renter.priority${value.charAt(0).toUpperCase()}${value.slice(1)}`) : '—')

usePageLoad({
  leases: () => store.loadLeases(),
  maintenance: () => store.loadMaintenance(),
})

async function submit() {
  if (!form.value.unit_id || !form.value.title || !form.value.description) {
    notify(t('renter.formIncomplete'), 'error')
    return
  }
  const saved = await runAction(
    () => store.addMaintenance({ ...form.value, unit_id: Number(form.value.unit_id) }),
    'maintenance.requestCreated',
  )
  if (saved) {
    form.value = { unit_id: '', title: '', description: '', category: 'other', priority: 'medium' }
  }
}

async function addComment(item) {
  const body = (comments.value[item.id] ?? '').trim()
  if (!body) return
  const saved = await runAction(() => store.addMaintenanceComment(item.id, body), 'renter.commentAdded')
  if (saved) comments.value[item.id] = ''
}
</script>

<template>
  <div class="stack">
    <PageState :loading="store.isLoading('maintenance')" :error="store.apiError('maintenance')" :empty="store.isLoaded('maintenance') && !store.maintenance.length" />
    <h1>{{ t('renter.maintenance') }}</h1>
    <section class="card card-pad form">
      <label class="field-label">{{ t('renter.unit') }}</label>
      <select v-model="form.unit_id" class="select">
        <option value="">{{ t('renter.selectUnit') }}</option>
        <option v-for="lease in leases" :key="lease.id" :value="lease.unit_id">
          {{ lease.property_name ?? '—' }} · {{ lease.unit_number ?? `#${lease.unit_id}` }}
        </option>
      </select>
      <label class="field-label">{{ t('maintenance.fieldTitle') }}</label>
      <input v-model="form.title" class="input" :placeholder="t('maintenance.titlePlaceholder')" />
      <label class="field-label">{{ t('maintenance.fieldDescription') }}</label>
      <textarea v-model="form.description" class="textarea" :placeholder="t('maintenance.descriptionPlaceholder')"></textarea>
      <div class="row">
        <div class="col">
          <label class="field-label">{{ t('renter.category') }}</label>
          <select v-model="form.category" class="select">
            <option v-for="value in categories" :key="value" :value="value">{{ categoryLabel(value) }}</option>
          </select>
        </div>
        <div class="col">
          <label class="field-label">{{ t('renter.priority') }}</label>
          <select v-model="form.priority" class="select">
            <option v-for="value in priorities" :key="value" :value="value">{{ priorityLabel(value) }}</option>
          </select>
        </div>
      </div>
      <button class="btn btn-primary" type="button" @click="submit">{{ t('maintenance.createRequest') }}</button>
    </section>
    <div class="card table-wrap">
      <table class="table">
        <thead><tr><th>{{ t('maintenance.fieldTitle') }}</th><th>{{ t('common.status') }}</th><th>{{ t('maintenance.fieldPriority') }}</th><th>{{ t('renter.comment') }}</th></tr></thead>
        <tbody>
          <tr v-for="item in store.maintenance" :key="item.id">
            <td>{{ item.title }}</td>
            <td>{{ item.status }}</td>
            <td>{{ priorityLabel(item.priority) }}</td>
            <td class="comment-cell">
              <input v-model="comments[item.id]" class="input" :placeholder="t('maintenance.writeComment')" />
              <button class="btn btn-sm" type="button" :disabled="!(comments[item.id] ?? '').trim()" @click="addComment(item)">{{ t('renter.addComment') }}</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
.form { display: flex; flex-direction: column; gap: 8px; }
.textarea { margin-bottom: 4px; }
.row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.col { display: flex; flex-direction: column; gap: 6px; }
.comment-cell { display: flex; gap: 6px; align-items: center; }
.comment-cell .input { min-width: 180px; }
@media (max-width: 700px) { .row { grid-template-columns: 1fr; } }
</style>
