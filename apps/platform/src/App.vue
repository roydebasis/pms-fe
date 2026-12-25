<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { LogOut } from 'lucide-vue-next'
import { isAuthenticated, isLoggingOut, currentAdmin, can, logout } from './composables/useAuth'
import { applyTheme, notify } from '@zoniq/shared/composables/useUi'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const isPublic = computed(() => route.meta.public === true)

onMounted(applyTheme)

watch(isAuthenticated, (value) => {
  if (!value && !isLoggingOut.value && !isPublic.value) {
    notify(t('errors.UNAUTHENTICATED'), 'error')
    router.push({ name: 'platform-login' })
  }
})

async function signOut() {
  try {
    await logout()
  } catch (error) {
    notify(t(error?.i18nKey ?? 'errors.SERVER_ERROR'), 'error')
  }
  router.push({ name: 'platform-login' })
}
</script>

<template>
  <div class="admin-shell">
    <header v-if="!isPublic" class="admin-header">
      <strong>zoniq · {{ t('platform.organizations') }}</strong>
      <nav>
        <RouterLink to="/">{{ t('platform.me') }}</RouterLink>
        <RouterLink v-if="can('platform.organizations.view')" to="/organizations">{{ t('platform.organizations') }}</RouterLink>
        <RouterLink v-if="can('platform.plans.view')" to="/plans">{{ t('platform.plans') }}</RouterLink>
        <RouterLink v-if="can('platform.support.grant')" to="/support">{{ t('platform.support') }}</RouterLink>
      </nav>
      <div class="user">
        <span>{{ currentAdmin?.email }}</span>
        <button class="btn btn-sm" type="button" @click="signOut"><LogOut :size="14" /> {{ t('platform.signOut') }}</button>
      </div>
    </header>
    <main :class="isPublic ? 'public-main' : 'admin-main'"><RouterView /></main>
  </div>
</template>

<style scoped>
.admin-shell { min-height: 100vh; background: var(--bg); color: var(--text); }
.admin-header { display: flex; align-items: center; gap: 20px; padding: 12px 24px; border-bottom: 1px solid var(--border); background: var(--surface); flex-wrap: wrap; }
.admin-header nav { display: flex; gap: 14px; flex-wrap: wrap; }
.admin-header nav a { color: var(--text-muted); font-size: 13px; text-decoration: none; }
.admin-header nav a.router-link-active { color: var(--primary-text); font-weight: 650; }
.user { margin-left: auto; display: flex; align-items: center; gap: 10px; font-size: 12px; flex-wrap: wrap; min-width: 0; }
.user span { overflow-wrap: anywhere; }
.admin-main { max-width: 1100px; margin: 0 auto; padding: 24px; }
.public-main { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
@media (max-width: 680px) {
  .admin-header { padding: 12px 14px; gap: 10px; }
  .admin-main, .public-main { padding: 16px; }
}
</style>
