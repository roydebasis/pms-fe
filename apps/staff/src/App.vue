<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { CheckCircle2, AlertTriangle, Info } from 'lucide-vue-next'
import AppSidebar from '@/components/AppSidebar.vue'
import AppTopbar from '@/components/AppTopbar.vue'
import {
  activeOrganizationId,
  hydrateSessionFromApi,
  isAuthenticated,
  isLoggingOut,
  organizations,
} from '@/composables/useAuth'
import { useAppStore } from '@/stores/app'
import { i18n } from '@zoniq/shared/i18n'
import { applyTheme, notify, toastStack } from '@zoniq/shared/composables/useUi'

const store = useAppStore()
const route = useRoute()
const router = useRouter()
const { t: translate } = useI18n()

// The login/register payload owns the organization list; mirror it into Pinia
// so shell and views can resolve the current organization without seed data.
watch(
  [organizations, activeOrganizationId],
  ([orgs, id]) => store.hydrateSession({ organizations: orgs, activeOrganizationId: id }),
  { immediate: true },
)
const isPublicPage = computed(() => route.meta.public === true)
// Gated views must not read until /auth/me has supplied activeOrganizationId;
// otherwise org-scoped loaders run with a null organization id.
const sessionReady = ref(!isAuthenticated.value)
const mobileOpen = ref(false)

// A stored token is re-hydrated from GET /auth/me on every fresh load, so the
// shell and dashboard know the user and organizations without persisting them.
// A 401 from any API client clears the session; leave gated pages immediately.
watch(
  isAuthenticated,
  async (authenticated) => {
    if (!authenticated) {
      sessionReady.value = true
      if (!isLoggingOut.value && !isPublicPage.value) {
        notify(translate('errors.UNAUTHENTICATED'), 'error')
        router.push({ name: 'login' })
      }
      return
    }
    sessionReady.value = false
    // A failed /me is handled by the global 401 handler; never block the shell.
    try {
      await hydrateSessionFromApi()
    } catch {
      // No extra toast: errors are mapped centrally by the API client.
    }
    sessionReady.value = true
  },
  { immediate: true },
)

watch(
  () => i18n.global.locale.value,
  () => {
    const title = route.meta.titleKey ? translate(route.meta.titleKey) : 'Zoniq'
    document.title = `${title} — Zoniq`
  },
)

onMounted(applyTheme)

const toastIcon = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
}
</script>

<template>
  <div :class="isPublicPage ? 'public-shell' : 'app-shell'">
    <template v-if="!isPublicPage">
      <AppSidebar :mobile-open="mobileOpen" @close="mobileOpen = false" />

      <div class="main-column">
        <AppTopbar @menu="mobileOpen = true" />
        <main class="main-content">
          <RouterView v-if="sessionReady" />
        </main>
      </div>
    </template>

    <RouterView v-if="isPublicPage" />

    <div class="toast-stack">
      <TransitionGroup name="toast">
        <div v-for="toast in toastStack" :key="toast.id" class="toast">
          <span
            class="toast-icon"
            :style="{
              background: `var(--${toast.type === 'error' ? 'danger' : toast.type === 'info' ? 'info' : 'success'}-soft)`,
              color: `var(--${toast.type === 'error' ? 'danger' : toast.type === 'info' ? 'info' : 'success'})`,
            }"
          >
            <component :is="toastIcon[toast.type]" :size="15" />
          </span>
          {{ toast.message }}
        </div>
      </TransitionGroup>
    </div>
  </div>
</template>
