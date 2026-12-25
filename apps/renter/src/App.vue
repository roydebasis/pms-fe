<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { LogOut } from 'lucide-vue-next'
import { isAuthenticated, isLoggingOut, currentTenant, hydrateSessionFromApi, logout } from './composables/useAuth'
import { applyTheme, notify } from '@zoniq/shared/composables/useUi'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const isPublic = computed(() => route.meta.public === true)

onMounted(applyTheme)

watch(isAuthenticated, async (value) => {
  if (!value) {
    if (!isLoggingOut.value && !isPublic.value) {
      notify(t('errors.UNAUTHENTICATED'), 'error')
      router.push({ name: 'renter-login' })
    }
    return
  }
  // Re-hydrate the tenant identity from GET /auth/me after a hard reload.
  try {
    await hydrateSessionFromApi()
  } catch {
    // The API client clears the session on 401; no duplicate toast.
  }
}, { immediate: true })

async function signOut() {
  try {
    await logout()
  } catch (error) {
    notify(t(error?.i18nKey ?? 'errors.SERVER_ERROR'), 'error')
  }
  router.push({ name: 'renter-login' })
}
</script>

<template>
  <div class="renter-shell">
    <header v-if="!isPublic" class="renter-header">
      <strong class="brand">zoniq · {{ t('renter.dashboard') }}</strong>
      <nav class="renter-nav">
        <RouterLink to="/">{{ t('renter.dashboard') }}</RouterLink>
        <RouterLink to="/leases">{{ t('renter.leases') }}</RouterLink>
        <RouterLink to="/payments">{{ t('renter.payments') }}</RouterLink>
        <RouterLink to="/payment-methods">{{ t('nav.paymentMethods') }}</RouterLink>
        <RouterLink to="/documents">{{ t('renter.documents') }}</RouterLink>
        <RouterLink to="/maintenance">{{ t('renter.maintenance') }}</RouterLink>
        <RouterLink to="/notifications">{{ t('renter.notifications') }}</RouterLink>
        <RouterLink to="/invitations">{{ t('renter.accept') }}</RouterLink>
        <RouterLink to="/audit">{{ t('nav.audit') }}</RouterLink>
      </nav>
      <div class="user-area">
        <span>{{ currentTenant?.email }}</span>
        <button class="btn btn-sm" type="button" @click="signOut"><LogOut :size="14" /> {{ t('renter.leave') }}</button>
      </div>
    </header>
    <main :class="isPublic ? 'public-main' : 'renter-main'">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.renter-shell { min-height: 100vh; background: var(--bg); color: var(--text); }
.renter-header { display: flex; align-items: center; gap: 20px; padding: 12px 24px; border-bottom: 1px solid var(--border); background: var(--surface); flex-wrap: wrap; }
.brand { font-size: 16px; }
.renter-nav { display: flex; gap: 14px; flex-wrap: wrap; }
.renter-nav a { color: var(--text-muted); font-size: 13px; text-decoration: none; }
.renter-nav a.router-link-active { color: var(--primary-text); font-weight: 650; }
.user-area { margin-left: auto; display: flex; align-items: center; gap: 10px; font-size: 12px; color: var(--text-muted); flex-wrap: wrap; min-width: 0; }
.user-area span { overflow-wrap: anywhere; }
.renter-main { max-width: 1100px; margin: 0 auto; padding: 24px; }
.public-main { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
@media (max-width: 680px) {
  .renter-header { padding: 12px 14px; gap: 10px; }
  .renter-main, .public-main { padding: 16px; }
}
</style>
