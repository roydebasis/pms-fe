<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRenterStore } from '../stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { formatDate } from '@zoniq/shared/utils/format'
import { runAction } from '@zoniq/shared/composables/useAction'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = useRenterStore()
const items = computed(() => store.notifications ?? [])

const notificationLabel = (item) => item.data?.title ?? item.data?.message ?? item.type

const prefsForm = ref(emptyPrefs())

function emptyPrefs() {
  return {
    channels: { email: true, sms: false, push: true },
    categories: { rent_due: true, maintenance_updates: true, announcements: true },
  }
}

function applyPrefs(data) {
  prefsForm.value = {
    channels: { ...emptyPrefs().channels, ...(data?.channels ?? {}) },
    categories: { ...emptyPrefs().categories, ...(data?.categories ?? {}) },
  }
}

async function savePrefs() {
  const ok = await runAction(
    () => store.updateNotificationPreferences(prefsForm.value),
    'settings.prefsSaved',
  )
  if (ok && store.notificationPreferences) applyPrefs(store.notificationPreferences)
}

usePageLoad({
  notifications: () => store.loadNotifications(),
  notificationPreferences: async () => {
    const ok = await runAction(() => store.loadNotificationPreferences())
    if (ok && store.notificationPreferences) applyPrefs(store.notificationPreferences)
  },
})

watch(() => store.notificationPreferences, (value) => { if (value) applyPrefs(value) })
</script>

<template>
  <div class="stack">
    <PageState :loading="store.isLoading('notifications')" :error="store.apiError('notifications')" :empty="store.isLoaded('notifications') && !items.length" />
    <div class="header">
      <h1>{{ t('renter.notifications') }}</h1>
      <button class="btn btn-sm" type="button" @click="runAction(() => store.markAllNotificationsRead(), 'renter.markedAll')">{{ t('topbar.markAllRead') }}</button>
    </div>

    <section class="card card-pad prefs">
      <h2 class="section-title">{{ t('settings.notificationPrefsTitle') }}</h2>
      <p class="muted" style="font-size: 12px">{{ t('settings.notificationPrefsHint') }}</p>
      <div class="pref-grid">
        <div class="pref-group">
          <strong>{{ t('settings.channels') }}</strong>
          <label class="pref-check"><input v-model="prefsForm.channels.email" type="checkbox" /> {{ t('settings.channelEmail') }}</label>
          <label class="pref-check"><input v-model="prefsForm.channels.sms" type="checkbox" /> {{ t('settings.channelSms') }}</label>
          <label class="pref-check"><input v-model="prefsForm.channels.push" type="checkbox" /> {{ t('settings.channelPush') }}</label>
        </div>
        <div class="pref-group">
          <strong>{{ t('settings.categories') }}</strong>
          <label class="pref-check"><input v-model="prefsForm.categories.rent_due" type="checkbox" /> {{ t('settings.categoryRentDue') }}</label>
          <label class="pref-check"><input v-model="prefsForm.categories.maintenance_updates" type="checkbox" /> {{ t('settings.categoryMaintenanceUpdates') }}</label>
          <label class="pref-check"><input v-model="prefsForm.categories.announcements" type="checkbox" /> {{ t('settings.categoryAnnouncements') }}</label>
        </div>
      </div>
      <button class="btn btn-sm btn-primary" type="button" @click="savePrefs">{{ t('common.save') }}</button>
    </section>

    <div class="card table-wrap">
      <table class="table">
        <thead><tr><th>{{ t('notifications.type') }}</th><th>{{ t('common.status') }}</th><th>{{ t('notifications.received') }}</th></tr></thead>
        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td>{{ notificationLabel(item) }}</td>
            <td>{{ item.read_at ? t('notifications.read') : t('notifications.unread') }}</td>
            <td class="muted">{{ formatDate(item.created_at) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <PaginationBar :meta="store.apiMeta('notifications')" />
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
.header { display: flex; align-items: center; justify-content: space-between; }
h1 { font-size: 22px; font-weight: 750; }
.prefs { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }
.pref-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%; }
.pref-group { display: flex; flex-direction: column; gap: 7px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px; font-size: 12.5px; }
.pref-check { display: flex; align-items: center; gap: 8px; color: var(--text-muted); }
@media (max-width: 720px) { .pref-grid { grid-template-columns: 1fr; } }
</style>
