<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { AlertTriangle, LoaderCircle } from 'lucide-vue-next'

const props = defineProps({
  loading: Boolean,
  error: { type: Object, default: null },
  empty: Boolean,
})

const { t } = useI18n()
const message = computed(() =>
  props.error?.i18nKey ? t(props.error.i18nKey) : t('common.loadError'),
)
</script>

<template>
  <div v-if="loading || error || empty" class="page-state" role="status">
    <LoaderCircle v-if="loading" :size="18" class="spinner" />
    <AlertTriangle v-else-if="error" :size="18" class="warn" />
    <span v-if="loading">{{ t('common.loading') }}</span>
    <span v-else-if="error">{{ message }}</span>
    <span v-else>{{ t('common.noData') }}</span>
  </div>
</template>

<style scoped>
.page-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 120px;
  padding: 24px;
  color: var(--text-muted);
  font-size: 13px;
}
.spinner { animation: spin 1s linear infinite; color: var(--primary-text); }
.warn { color: var(--danger); }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
