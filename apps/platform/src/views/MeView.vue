<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePlatformStore } from '../stores/app'
import { currentAdmin, abilities } from '../composables/useAuth'
import PageState from '@zoniq/shared/components/PageState.vue'

const { t } = useI18n()
const store = usePlatformStore()
const me = computed(() => store.me ?? {})
const effectiveAbilities = computed(() => me.value.abilities ?? abilities.value)
onMounted(() => {
  if (!store.me) store.loadMe().catch(() => {})
})
</script>

<template>
  <div class="stack">
    <PageState :loading="store.isLoading('me')" :error="store.apiError('me')" :empty="false" />
    <h1>{{ t('platform.me') }}</h1>
    <section class="card card-pad">
      <p><strong>{{ currentAdmin?.name ?? me.name }}</strong> · {{ currentAdmin?.email ?? me.email }}</p>
      <p class="muted">{{ t('platform.abilities') }}: {{ effectiveAbilities.join(', ') || '—' }}</p>
    </section>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
</style>
