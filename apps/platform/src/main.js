import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { i18n, applyStoredLocale } from '@zoniq/shared/i18n'
import '@zoniq/shared/styles/tailwind.css'
import '@zoniq/shared/styles/main.css'

applyStoredLocale()
createApp(App).use(createPinia()).use(router).use(i18n).mount('#app')
