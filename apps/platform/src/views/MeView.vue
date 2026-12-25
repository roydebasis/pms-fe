<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePlatformStore } from '../stores/app'
import { currentAdmin, abilities } from '../composables/useAuth'
import PageState from '@zoniq/shared/components/PageState.vue'
import { openFreshSignedUrl } from '@zoniq/shared/api/signedUrl'
import { notify } from '@zoniq/shared/composables/useUi'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const store = usePlatformStore()
const me = computed(() => store.me ?? {})
const effectiveAbilities = computed(() => me.value.abilities ?? abilities.value)
const avatar = ref(null)
const avatarFile = ref(null)

onMounted(async () => {
  if (!store.me) store.loadMe().catch(() => {})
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
  }, 'platform.avatarUploaded')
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
    <PageState :loading="store.isLoading('me')" :error="store.apiError('me')" :empty="false" />
    <h1>{{ t('platform.me') }}</h1>
    <section class="card card-pad">
      <p><strong>{{ currentAdmin?.name ?? me.name }}</strong> · {{ currentAdmin?.email ?? me.email }}</p>
      <p class="muted">{{ t('platform.abilities') }}: {{ effectiveAbilities.join(', ') || '—' }}</p>
    </section>
    <section class="card card-pad avatar-card">
      <div>
        <strong>{{ t('platform.avatar') }}</strong>
        <p class="muted">{{ avatar?.path_set ? avatar.mime : t('platform.noAvatar') }}</p>
      </div>
      <div class="avatar-actions">
        <button v-if="avatar?.path_set" class="btn btn-sm" type="button" @click="viewAvatar">{{ t('common.viewAll') }}</button>
        <input class="file" type="file" accept=".jpg,.jpeg,.png,.webp" @change="pickAvatar" />
        <button class="btn btn-sm btn-primary" type="button" :disabled="!avatarFile" @click="uploadAvatar">{{ t('platform.uploadAvatar') }}</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
.avatar-card { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.avatar-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.file { font-size: 11px; max-width: 190px; }
</style>
