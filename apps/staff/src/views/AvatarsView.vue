<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Upload } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import { currentUser } from '@/composables/useAuth'
import { initials } from '@zoniq/shared/utils/format'
import { notify } from '@zoniq/shared/composables/useUi'
import { openSignedUrl } from '@zoniq/shared/api/signedUrl'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const store = useAppStore()
const userMeta = ref(null)
const logoMeta = ref(null)
const userFile = ref(null)
const logoFile = ref(null)

onMounted(async () => {
  await runAction(async () => {
    userMeta.value = await store.userAvatar(currentUser.value?.id)
    logoMeta.value = await store.organizationLogo(store.activeOrganizationId)
  })
})

async function upload(kind) {
  const file = kind === 'user' ? userFile.value : logoFile.value
  if (!file) return
  const form = new FormData()
  form.append('file', file)
  const ok = kind === 'user'
    ? await runAction(() => store.uploadUserAvatar(currentUser.value?.id, form), 'avatars.uploaded')
    : await runAction(() => store.uploadOrganizationLogo(store.activeOrganizationId, form), 'avatars.uploaded')
  if (!ok) return
  await runAction(async () => {
    if (kind === 'user') userMeta.value = await store.userAvatar(currentUser.value?.id)
    else logoMeta.value = await store.organizationLogo(store.activeOrganizationId)
  })
}

async function open(meta) {
  await runAction(async () => {
    if (!openSignedUrl(meta?.url)) throw { i18nKey: 'avatars.initialsFallback' }
  })
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('route.avatarsTitle') }}</h1>
        <p class="page-subtitle">{{ t('avatars.initialsFallback') }}</p>
      </div>
    </div>
    <div class="grid">
      <section class="card card-pad">
        <h2 class="section-title">{{ t('avatars.user') }}</h2>
        <div class="avatar-row">
          <span class="avatar avatar-lg">{{ initials(currentUser?.name || '') }}</span>
          <button v-if="userMeta?.url" class="btn btn-sm" type="button" @click="open(userMeta)">{{ t('documents.download') }}</button>
        </div>
        <p class="muted hint">{{ t('avatars.hint') }}</p>
        <input class="input" type="file" accept=".jpg,.jpeg,.png,.webp" @change="userFile = $event.target.files?.[0]" />
        <button class="btn btn-primary" type="button" @click="upload('user')"><Upload :size="15" /> {{ t('avatars.upload') }}</button>
      </section>

      <section class="card card-pad">
        <h2 class="section-title">{{ t('avatars.organization') }}</h2>
        <div class="avatar-row">
          <span class="avatar avatar-lg">{{ initials(store.currentOrganization?.name || '') }}</span>
          <button v-if="logoMeta?.url" class="btn btn-sm" type="button" @click="open(logoMeta)">{{ t('documents.download') }}</button>
        </div>
        <p class="muted hint">{{ t('avatars.hint') }}</p>
        <input class="input" type="file" accept=".jpg,.jpeg,.png,.webp" @change="logoFile = $event.target.files?.[0]" />
        <button class="btn btn-primary" type="button" @click="upload('organization')"><Upload :size="15" /> {{ t('avatars.upload') }}</button>
      </section>
    </div>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; }
.page-header { display: flex; align-items: center; justify-content: space-between; }
.page-title { font-size: 22px; font-weight: 750; }
.page-subtitle { color: var(--text-muted); font-size: 13px; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.avatar-row { display: flex; align-items: center; gap: 12px; margin: 14px 0; }
.hint { font-size: 12px; }
@media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
</style>
