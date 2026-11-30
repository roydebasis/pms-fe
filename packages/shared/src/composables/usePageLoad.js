import { onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { notify } from './useUi'

// Loads a page's API reads on mount and whenever the shared ?page= / ?q=
// query state changes. Failures map to translated error_code messages.
export function usePageLoad(loaders) {
  const { t } = useI18n()
  const route = useRoute()

  async function run() {
    for (const loader of Object.values(loaders)) {
      try {
        await loader()
      } catch (error) {
        notify(t(error?.i18nKey ?? 'errors.SERVER_ERROR'), 'error')
      }
    }
  }

  onMounted(run)
  watch(() => [route.query.page, route.query.q], run)
}
