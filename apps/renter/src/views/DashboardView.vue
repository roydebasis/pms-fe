<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRenterStore } from '../stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import { currency, formatDate } from '@zoniq/shared/utils/format'
import { openFreshSignedUrl } from '@zoniq/shared/api/signedUrl'
import { notify } from '@zoniq/shared/composables/useUi'
import { runAction } from '@zoniq/shared/composables/useAction'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = useRenterStore()
const summary = computed(() => store.dashboard ?? {})
const leases = computed(() => summary.value.leases ?? [])
const avatar = ref(null)
const avatarFile = ref(null)

usePageLoad({ dashboard: () => store.loadDashboard() })

onMounted(async () => {
  try {
    avatar.value = await store.loadAvatar()
  } catch {
    avatar.value = null
  }
})

function pickAvatar(event) {
  avatarFile.value = event.target.files?.[0] ?? null
}

async function uploadAvatar() {
  if (!avatarFile.value) return
  const form = new FormData()
  form.append('file', avatarFile.value)
  const saved = await runAction(async () => {
    await store.uploadAvatar(form)
    avatar.value = await store.loadAvatar()
  }, 'renter.avatarUploaded')
  if (saved) avatarFile.value = null
}

async function viewAvatar() {
  const ok = await openFreshSignedUrl(avatar.value?.url, async () => {
    avatar.value = await store.loadAvatar()
    return avatar.value?.url
  })
  if (!ok) notify(t('common.linkExpired'), 'error')
}
</script>

<template>
  <div class="stack">
    <PageState :loading="store.isLoading('dashboard')" :error="store.apiError('dashboard')" :empty="false" />
    <h1>{{ t('renter.dashboard') }}</h1>
    <div class="kpis">
      <div class="card card-pad"><small>{{ t('renter.rentCollected') }}</small><strong>{{ currency(summary.rent_collected_this_month ?? 0) }}</strong></div>
      <div class="card card-pad"><small>{{ t('renter.outstandingDues') }}</small><strong>{{ currency(summary.outstanding_dues ?? 0) }}</strong></div>
      <div class="card card-pad"><small>{{ t('renter.occupancy') }}</small><strong>{{ summary.occupancy_rate ?? 0 }}%</strong></div>
    </div>
    <section class="card card-pad avatar-card">
      <div>
        <strong>{{ t('renter.avatar') }}</strong>
        <p class="muted">{{ avatar?.path_set ? avatar.mime : t('renter.noAvatar') }}</p>
      </div>
      <div class="avatar-actions">
        <button v-if="avatar?.path_set" class="btn btn-sm" type="button" @click="viewAvatar">{{ t('common.viewAll') }}</button>
        <input class="file" type="file" accept=".jpg,.jpeg,.png,.webp" @change="pickAvatar" />
        <button class="btn btn-sm btn-primary" type="button" :disabled="!avatarFile" @click="uploadAvatar">{{ t('renter.uploadAvatar') }}</button>
      </div>
    </section>
    <div class="card table-wrap">
      <table class="table">
        <thead><tr><th>{{ t('properties.title') }}</th><th>{{ t('maintenance.fieldUnit') }}</th><th class="num">{{ t('leases.monthlyRent') }}</th><th>{{ t('common.status') }}</th></tr></thead>
        <tbody>
          <tr v-for="lease in leases" :key="lease.id">
            <td>{{ lease.property_name ?? '—' }}</td>
            <td>{{ lease.unit_number ?? '—' }}</td>
            <td class="num">{{ currency(lease.monthly_rent) }}</td>
            <td>{{ lease.status }} <span class="muted">· {{ formatDate(lease.end_date) }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
.kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.kpis strong { display: block; font-size: 20px; margin-top: 6px; }
.num { text-align: right; }
.avatar-card { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.avatar-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.file { font-size: 11px; max-width: 190px; }
@media (max-width: 700px) { .kpis { grid-template-columns: 1fr; } }
</style>
