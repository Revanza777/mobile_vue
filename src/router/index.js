import { createRouter, createWebHistory } from 'vue-router'
import { rtSession } from '../auth/session'

const routes = [
  { path: '/', redirect: '/splash' },
  { path: '/splash', name: 'splash', component: () => import('../views/SplashView.vue') },
  { path: '/login', name: 'login', component: () => import('../views/LoginView.vue') },
  {
    path: '/rt',
    component: () => import('../components/AppLayout.vue'),
    children: [
      { path: '', redirect: '/rt/home' },
      { path: 'home', name: 'rt-home', component: () => import('../views/RtHomeView.vue'), meta: { title: 'Beranda RT' } },
      { path: 'warga', redirect: '/rt/warga/pendaftaran' },
      { path: 'warga/pendaftaran', name: 'rt-registrations', component: () => import('../views/RtRegistrationView.vue'), meta: { title: 'Pendaftaran Akun Warga' } },
      { path: 'warga/perubahan-data', name: 'rt-data-review', component: () => import('../views/RtDataReviewView.vue'), meta: { title: 'Peninjauan Data Warga' } },
      { path: 'perubahan-data', redirect: '/rt/warga/perubahan-data' },
      { path: 'surat', redirect: '/rt/surat/masuk' },
      { path: 'surat/masuk', name: 'rt-approvals', component: () => import('../views/RtApprovalsView.vue'), meta: { title: 'Surat untuk Ditinjau' } },
      { path: 'iuran', redirect: '/rt/iuran/kelola' },
      { path: 'iuran/kelola', name: 'rt-fee', component: () => import('../views/RtFeeView.vue'), meta: { title: 'Iuran RT' } },
      { path: 'saya', name: 'rt-profile', component: () => import('../views/ProfileView.vue'), meta: { title: 'Profil Saya' } },
      { path: 'notifikasi', name: 'rt-notifications', component: () => import('../views/ResidentNotificationsView.vue'), meta: { title: 'Notifikasi', showBack: true } },
      { path: 'tagihan', redirect: '/rt/iuran/kelola' },
      { path: 'persetujuan', redirect: '/rt/surat/masuk' },
      { path: 'profil', redirect: '/rt/saya' },
    ],
  },
  { path: '/warga/:pathMatch(.*)*', redirect: '/rt/home' },
  { path: '/:pathMatch(.*)*', redirect: '/splash' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  if (to.path.startsWith('/rt') && !rtSession.value?.access_token) {
    return { name: 'login' }
  }

  if (to.name === 'login' && rtSession.value?.access_token) {
    return { name: 'rt-home' }
  }
})

export default router
