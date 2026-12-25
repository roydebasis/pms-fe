<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps({
  meta: { type: Object, default: null },
  modelValue: { type: Number, default: 1 },
})
const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()
const current = computed(() => props.meta?.current_page ?? props.modelValue ?? 1)
const last = computed(() => Math.max(props.meta?.last_page ?? 1, 1))
const total = computed(() => props.meta?.total ?? 0)

function go(page) {
  if (page < 1 || page > last.value || page === current.value) return
  emit('update:modelValue', page)
}
</script>

<template>
  <nav v-if="last > 1" class="pagination" :aria-label="t('common.nextPage')">
    <span class="pagination-info">{{ current }} / {{ last }} · {{ total }}</span>
    <button class="btn btn-sm" type="button" :disabled="current <= 1" @click="go(current - 1)">
      <ChevronLeft :size="14" /> {{ t('common.previousPage') }}
    </button>
    <button class="btn btn-sm" type="button" :disabled="current >= last" @click="go(current + 1)">
      {{ t('common.nextPage') }} <ChevronRight :size="14" />
    </button>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 0;
  flex-wrap: wrap;
}
.pagination-info { color: var(--text-muted); font-size: 12px; }
</style>
