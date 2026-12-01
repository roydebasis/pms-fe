import { createRouter, createWebHistory } from 'vue-router'
import { isAuthenticated } from '../composables/useAuth'

const routes = [
  { path: '/login', name: 'renter-login', component: () => import('../views/LoginView.vue'), meta: { public: true } },
  { path: '/register', name: 'renter-register', component: () => import('../views/RegisterView.vue'), meta: { public: true } },
  { path: '/', name: 'renter-dashboard', component: () => import('../views/DashboardView.vue') },
  { path: '/leases', name: 'renter-leases', component: () => import('../views/LeasesView.vue') },
  { path: '/payments', name: 'renter-payments', component: () => import('../views/PaymentsView.vue') },
  { path: '/payment-methods', name: 'renter-payment-methods', component: () => import('../views/PaymentMethodsView.vue') },
  { path: '/documents', name: 'renter-documents', component: () => import('../views/DocumentsView.vue') },
  { path: '/maintenance', name: 'renter-maintenance', component: () => import('../views/MaintenanceView.vue') },
  { path: '/notifications', name: 'renter-notifications', component: () => import('../views/NotificationsView.vue') },
  { path: '/invitations', name: 'renter-invitations', component: () => import('../views/InvitationsView.vue') },
  { path: '/audit', name: 'renter-audit', component: () => import('../views/AuditView.vue') },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory('/renter/'),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to) => {
  if (!to.meta.public && !isAuthenticated.value) return { name: 'renter-login' }
  if (to.meta.public && ['renter-login', 'renter-register'].includes(to.name) && isAuthenticated.value) {
    return { name: 'renter-dashboard' }
  }
  return true
})

export default router
