import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { notify } from './useUi'

// Loads a page's API reads on mount and maps failures to translated error_code
// messages. Sequential loads keep error handling predictable.
export function usePageLoad(loaders) {
  const { t } = useI18n()

  onMounted(async () => {
    for (const loader of Object.values(loaders)) {
      try {
        await loader()
      } catch (error) {
        notify(t(error?.i18nKey ?? 'errors.SERVER_ERROR'), 'error')
      }
    }
  })
}
