<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { CheckCheck } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { formatDate } from '@zoniq/shared/utils/format'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const store = useAppStore()
const showUnread = ref(false)

const items = computed(() => (store.notifications ?? []).filter((item) => !showUnread.value || !item.read_at))

const currentQuery = () => ({ page: Number(route.query.page) || 1, q: route.query.q })

function setPage(page) {
  router.push({ query: { ...route.query, page: String(page) } })
}

usePageLoad({
  notifications: () => store.loadNotifications({ page: Number(route.query.page) || 1, q: route.query.q }),
})
</script>

<template>
  <div class="page">
    <PageState
      :loading="store.isLoading('notifications')"
      :error="store.apiError('notifications')"
      :empty="store.isLoaded('notifications') && items.length === 0"
    />
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('route.notificationsTitle') }}</h1>
        <p class="page-subtitle">{{ t('route.notificationsSubtitle') }}</p>
      </div>
      <div class="header-actions">
        <button class="btn btn-sm" type="button" :aria-pressed="showUnread" @click="showUnread = !showUnread">
          {{ t('notifications.unread') }}
        </button>
        <button class="btn btn-primary" type="button" @click="runAction(async () => { await store.markAllNotificationsRead(); await store.loadNotifications(currentQuery()) }, 'notifications.markAll')">
          <CheckCheck :size="15" /> {{ t('notifications.markAll') }}
        </button>
      </div>
    </div>
    <div class="card table-wrap">
      <table class="table">
        <thead><tr><th>{{ t('notifications.type') }}</th><th></th><th>{{ t('notifications.received') }}</th></tr></thead>
        <tbody>
          <tr v-for="item in items" :key="item.id" :class="{ unread: !item.read_at }">
            <td>{{ item.title || item.type }}</td>
            <td class="muted">{{ item.body }}</td>
            <td class="muted">{{ formatDate(item.created_at) }}</td>
            <td>
              <button
                v-if="!item.read_at"
                class="btn btn-sm"
                type="button"
                @click="runAction(async () => { await store.markNotificationRead(item.id); await store.loadNotifications(currentQuery()) }, 'notifications.markRead')"
              >{{ t('notifications.markRead') }}</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <PaginationBar :meta="store.apiMeta('notifications')" :model-value="Number(route.query.page) || 1" @update:model-value="setPage" />
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; }
.page-title { font-size: 22px; font-weight: 750; }
.page-subtitle { color: var(--text-muted); font-size: 13px; }
.header-actions { display: flex; gap: 8px; flex-wrap: wrap; }
@media (max-width: 640px) { .header { flex-direction: column; align-items: stretch; gap: 10px; } }
.unread { background: var(--primary-soft); }
</style>
