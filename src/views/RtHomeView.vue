<script setup>
import { computed, onMounted, ref } from 'vue'
import { rtApi } from '../api/client'
import { rtSession } from '../auth/session'

const letters = ref([])
const dataChanges = ref([])
const registrations = ref([])
const bills = ref([])
const loadError = ref('')
const isLoading = ref(true)
const pendingLetters = computed(() => letters.value.filter((item) => item.status === 'pending').length)
const pendingChanges = computed(() => dataChanges.value.filter((item) => item.status === 'pending').length)
const pendingRegistrations = computed(() => registrations.value.filter((item) => item.status === 'pending').length)
const unpaidBills = computed(() => bills.value.filter((item) => item.status === 'unpaid').length)

onMounted(async () => {
  try {
    const token = rtSession.value.access_token
    const [letterRows, changeRows, registrationRows, billRows] = await Promise.all([
      rtApi.letters(token),
      rtApi.dataChanges(token),
      rtApi.registrations(token),
      rtApi.bills(token),
    ])
    letters.value = letterRows
    dataChanges.value = changeRows
    registrations.value = registrationRows
    bills.value = billRows
  } catch (error) {
    loadError.value = error.message
  } finally {
    isLoading.value = false
  }
})

</script>

<template>
  <div class="page-stack">
    <section class="welcome-card">
      <div>
        <span class="eyebrow">Selamat pagi,</span>
        <h1>Ketua RT</h1>
        <span class="role-pill">Pengurus RT</span>
      </div>
      <div class="welcome-logo"><i class="bi bi-house-heart-fill" aria-hidden="true"></i><small>Aplikasi RT</small></div>
    </section>

    <section aria-labelledby="rt-kpi-title">
      <div class="section-heading"><h2 id="rt-kpi-title">Status Tugas RT</h2></div>
      <p class="dashboard-caption">Jumlah yang masih perlu diperhatikan.</p>
      <p v-if="isLoading" class="empty-state dashboard-state" role="status">Memuat status tugas...</p>
      <p v-else-if="loadError" class="local-result" role="alert">{{ loadError }}</p>
      <div v-else class="summary-grid">
        <article class="metric-card">
          <div class="metric-card-top">
            <i class="bi bi-file-earmark-text metric-icon red-icon" aria-hidden="true"></i>
            <span class="metric-card-label">Surat</span>
          </div>
          <strong class="metric-value">{{ pendingLetters }}</strong>
          <span class="metric-card-detail">Menunggu persetujuan</span>
        </article>
        <article class="metric-card">
          <div class="metric-card-top">
            <i class="bi bi-person-vcard metric-icon green-icon" aria-hidden="true"></i>
            <span class="metric-card-label">Perubahan data</span>
          </div>
          <strong class="metric-value">{{ pendingChanges }}</strong>
          <span class="metric-card-detail">Menunggu verifikasi</span>
        </article>
        <article class="metric-card">
          <div class="metric-card-top">
            <i class="bi bi-cash-coin metric-icon red-icon" aria-hidden="true"></i>
            <span class="metric-card-label">Iuran</span>
          </div>
          <strong class="metric-value">{{ unpaidBills }}</strong>
          <span class="metric-card-detail">Belum dibayar</span>
        </article>
        <article class="metric-card">
          <div class="metric-card-top">
            <i class="bi bi-person-plus metric-icon red-icon" aria-hidden="true"></i>
            <span class="metric-card-label">Pendaftaran</span>
          </div>
          <strong class="metric-value">{{ pendingRegistrations }}</strong>
          <span class="metric-card-detail">Menunggu konfirmasi</span>
        </article>
      </div>
    </section>

    <p class="local-note"><i class="bi bi-info-circle" aria-hidden="true"></i> Angka merangkum status yang tersedia pada akun ini.</p>
  </div>
</template>
