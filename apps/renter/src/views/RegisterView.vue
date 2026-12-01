<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { register, verificationUrl } from '../composables/useAuth'
import { runAction } from '@zoniq/shared/composables/useAction'
import { notify } from '@zoniq/shared/composables/useUi'
import { openSignedUrl } from '@zoniq/shared/api/signedUrl'

const { t } = useI18n()
const router = useRouter()
const form = ref({ token: '', name: '', email: '', password: '', password_confirmation: '' })

async function submit() {
  if (form.value.password.length < 8) {
    notify(t('renter.passwordTooShort'), 'error')
    return
  }
  if (form.value.password !== form.value.password_confirmation) return
  if (await runAction(() => register({ ...form.value }))) {
    if (verificationUrl.value) openSignedUrl(verificationUrl.value)
    await router.push({ name: 'renter-dashboard' })
  }
}
</script>

<template>
  <section class="card card-pad auth-card">
    <h1>{{ t('renter.registerTitle') }}</h1>
    <p class="muted">{{ t('renter.registerSubtitle') }}</p>
    <form class="stack" @submit.prevent="submit">
      <label class="field-label">{{ t('renter.token') }}</label>
      <input v-model="form.token" class="input" />
      <label class="field-label">{{ t('renter.name') }}</label>
      <input v-model="form.name" class="input" />
      <label class="field-label">{{ t('renter.email') }}</label>
      <input v-model="form.email" class="input" type="email" />
      <label class="field-label">{{ t('renter.password') }}</label>
      <input v-model="form.password" class="input" type="password" autocomplete="new-password" />
      <label class="field-label">{{ t('renter.confirmPassword') }}</label>
      <input v-model="form.password_confirmation" class="input" type="password" autocomplete="new-password" />
      <button class="btn btn-primary" type="submit">{{ t('renter.register') }}</button>
    </form>
    <p class="muted switch">{{ t('renter.haveAccount') }} <RouterLink :to="{ name: 'renter-login' }">{{ t('renter.signIn') }}</RouterLink></p>
  </section>
</template>

<style scoped>
.auth-card { width: 100%; max-width: 460px; }
h1 { font-size: 22px; font-weight: 750; }
.stack { display: flex; flex-direction: column; gap: 10px; margin-top: 18px; }
.switch { margin-top: 16px; font-size: 12px; }
</style>
