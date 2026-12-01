<script setup>
import { computed } from 'vue'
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

usePageLoad({ notifications: () => store.loadNotifications() })
</script>

<template>
  <div class="stack">
    <PageState :loading="store.isLoading('notifications')" :error="store.apiError('notifications')" :empty="store.isLoaded('notifications') && !items.length" />
    <div class="header">
      <h1>{{ t('renter.notifications') }}</h1>
      <button class="btn btn-sm" type="button" @click="runAction(() => store.markAllNotificationsRead(), 'renter.markedAll')">{{ t('topbar.markAllRead') }}</button>
    </div>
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
</style>
