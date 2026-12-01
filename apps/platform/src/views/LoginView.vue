<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { login } from '../composables/useAuth'
import { runAction } from '@zoniq/shared/composables/useAction'

const { t } = useI18n()
const router = useRouter()
const email = ref('')
const password = ref('')

async function submit() {
  if (!email.value || !password.value) return
  if (await runAction(() => login({ email: email.value, password: password.value }))) {
    await router.push({ name: 'platform-me' })
  }
}
</script>

<template>
  <section class="card card-pad auth-card">
    <h1>{{ t('platform.loginTitle') }}</h1>
    <p class="muted">{{ t('platform.loginSubtitle') }}</p>
    <form class="stack" @submit.prevent="submit">
      <label class="field-label">{{ t('platform.email') }}</label>
      <input v-model="email" class="input" type="email" autocomplete="username" />
      <label class="field-label">{{ t('platform.password') }}</label>
      <input v-model="password" class="input" type="password" autocomplete="current-password" />
      <button class="btn btn-primary" type="submit">{{ t('platform.signIn') }}</button>
    </form>
  </section>
</template>

<style scoped>
.auth-card { width: 100%; max-width: 420px; }
h1 { font-size: 22px; font-weight: 750; }
.stack { display: flex; flex-direction: column; gap: 10px; margin-top: 18px; }
</style>
