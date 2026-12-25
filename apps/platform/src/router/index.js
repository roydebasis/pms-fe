import { createRouter, createWebHistory } from 'vue-router'
import { ensureSession, isAuthenticated } from '../composables/useAuth'

const routes = [
  { path: '/login', name: 'platform-login', component: () => import('../views/LoginView.vue'), meta: { public: true } },
  { path: '/', name: 'platform-me', component: () => import('../views/MeView.vue') },
  { path: '/organizations', name: 'platform-organizations', component: () => import('../views/OrganizationsView.vue') },
  { path: '/plans', name: 'platform-plans', component: () => import('../views/PlansView.vue') },
  { path: '/support', name: 'platform-support', component: () => import('../views/SupportView.vue') },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory('/platform/'),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  if (to.meta.public) {
    if (to.name === 'platform-login' && isAuthenticated.value) return { name: 'platform-me' }
    return true
  }
  if (!isAuthenticated.value) return { name: 'platform-login' }
  await ensureSession()
  if (!isAuthenticated.value) return { name: 'platform-login' }
  return true
})

export default router
