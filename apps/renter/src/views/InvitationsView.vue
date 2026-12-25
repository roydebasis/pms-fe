<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRenterStore } from '../stores/app'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'
import { verificationUrl } from '../composables/useAuth'
import { openSignedUrl } from '@zoniq/shared/api/signedUrl'
import { formatDate } from '@zoniq/shared/utils/format'
import { runAction } from '@zoniq/shared/composables/useAction'
import { usePageLoad } from '@zoniq/shared/composables/usePageLoad'

const { t } = useI18n()
const store = useRenterStore()
const tokens = ref({})
const consent = ref({})
const invitations = computed(() => store.invitations ?? [])
usePageLoad({ invitations: () => store.loadInvitations() })

async function accept(invitation) {
  const saved = await runAction(
    () => store.acceptInvitation(invitation.id, tokens.value[invitation.id] ?? ''),
    'renter.accepted',
  )
  if (saved) {
    tokens.value[invitation.id] = ''
    consent.value[invitation.id] = false
  }
}

async function decline(invitation) {
  await runAction(() => store.declineInvitation(invitation.id), 'renter.declined', 'info')
}
</script>

<template>
  <div class="stack">
    <PageState :loading="store.isLoading('invitations')" :error="store.apiError('invitations')" :empty="store.isLoaded('invitations') && !invitations.length" />
    <h1>{{ t('renter.accept') }}</h1>
    <div v-if="verificationUrl" class="card card-pad">
      <p>{{ t('renter.verifyHint') }}</p>
      <button class="btn btn-sm" type="button" @click="openSignedUrl(verificationUrl)">{{ t('renter.verifyTitle') }}</button>
    </div>
    <div v-for="invitation in invitations" :key="invitation.id" class="card card-pad invite">
      <div class="meta">
        <strong>#{{ invitation.id }}</strong>
        <span class="muted">{{ invitation.invitation_type }} · {{ formatDate(invitation.expires_at) }}</span>
      </div>
      <input v-model="tokens[invitation.id]" class="input" :placeholder="t('renter.token')" />
      <label class="check"><input v-model="consent[invitation.id]" type="checkbox" /> {{ t('renter.consent') }}</label>
      <div class="actions">
        <button class="btn btn-primary" type="button" :disabled="!consent[invitation.id] || !tokens[invitation.id]" @click="accept(invitation)">{{ t('renter.accept') }}</button>
        <button class="btn" type="button" @click="decline(invitation)">{{ t('renter.decline') }}</button>
      </div>
    </div>
    <p v-if="store.isLoaded('invitations') && !invitations.length" class="muted">{{ t('renter.noInvitations') }}</p>
    <PaginationBar :meta="store.apiMeta('invitations')" />
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 22px; font-weight: 750; }
.invite { display: flex; flex-direction: column; gap: 10px; }
.meta { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: 12px; flex-wrap: wrap; }
.check { display: flex; align-items: center; gap: 8px; font-size: 12px; }
.actions { display: flex; gap: 8px; flex-wrap: wrap; }
</style>
