import { i18n } from '../i18n'
import { notify } from './useUi'

// Runs an async store action, notifies only after it resolves, and maps API
// failures to error_code translation keys. Returns false on failure.
export async function runAction(action, successKey, type = 'success') {
  try {
    await action()
    if (successKey) notify(i18n.global.t(successKey), type)
    return true
  } catch (error) {
    notify(i18n.global.t(error?.i18nKey ?? 'errors.SERVER_ERROR'), 'error')
    return false
  }
}
