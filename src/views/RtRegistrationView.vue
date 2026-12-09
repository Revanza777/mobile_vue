<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { rtApi } from '../api/client'
import { rtSession } from '../auth/session'

const filters = [
  { label: 'Semua', value: 'Semua' },
  { label: 'Menunggu', value: 'Menunggu Konfirmasi' },
  { label: 'Disetujui', value: 'Disetujui' },
  { label: 'Ditolak', value: 'Ditolak' },
]
const filter = ref('Menunggu Konfirmasi')
const selectedId = ref('')
const rejectionReason = ref('')
const feedback = ref('')
const isLoading = ref(true)
const isLoadingDetail = ref(false)
const loadError = ref('')
const registrations = ref(null)
const photoUrl = ref('')

const visibleRegistrations = computed(() => {
  const items = registrations.value || []
  return filter.value === 'Semua'
    ? items
    : items.filter((item) => item.status === filter.value)
})
const selectedRegistration = computed(() => registrations.value?.find((item) => item.id === selectedId.value))
const selectedIsVisible = computed(() => visibleRegistrations.value.some((item) => item.id === selectedId.value))

function formatDate(value) {
  const date = new Date(value.replace(' ', 'T') + 'Z')
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function normalizeRegistration(item) {
  const profile = item.profile || {}
  return {
    ...item,
    name: profile.full_name || 'Data identitas belum tersedia',
    familyNumber: profile.family_number || 'Belum tersedia',
    address: profile.address || 'Belum tersedia',
    date: formatDate(item.submitted_at),
    status: item.status === 'approved' ? 'Disetujui' : item.status === 'rejected' ? 'Ditolak' : 'Menunggu Konfirmasi',
    reviewNote: item.review_note || '',
    profile,
  }
}

onMounted(async () => {
  try {
    const data = await rtApi.registrations(rtSession.value.access_token)
    registrations.value = data.map(normalizeRegistration)
    const first = visibleRegistrations.value[0]
    if (first) await selectRegistration(first)
  } catch (error) {
    loadError.value = error.message
  } finally {
    isLoading.value = false
  }
})

onBeforeUnmount(() => {
  if (photoUrl.value) URL.revokeObjectURL(photoUrl.value)
})

function changeFilter(value) {
  filter.value = value
  const first = visibleRegistrations.value[0]
  selectedId.value = ''
  rejectionReason.value = ''
  feedback.value = ''
  if (first) selectRegistration(first)
}

async function selectRegistration(registration) {
  selectedId.value = registration.id
  rejectionReason.value = ''
  feedback.value = ''
  isLoadingDetail.value = true
  if (photoUrl.value) URL.revokeObjectURL(photoUrl.value)
  photoUrl.value = ''
  try {
    const [detail, photo] = await Promise.all([
      rtApi.registration(rtSession.value.access_token, registration.id),
      rtApi.registrationPhoto(rtSession.value.access_token, registration.id),
    ])
    Object.assign(registration, normalizeRegistration(detail))
    photoUrl.value = photo
  } catch (error) {
    feedback.value = error.message
  } finally {
    isLoadingDetail.value = false
  }
}

async function decide(status) {
  if (!selectedRegistration.value || !selectedIsVisible.value) return

  if (status === 'Ditolak' && !rejectionReason.value.trim()) {
    feedback.value = 'Isi alasan penolakan terlebih dahulu.'
    return
  }

  const registration = selectedRegistration.value
  try {
    const result = await rtApi.decideRegistration(
      rtSession.value.access_token,
      registration.id,
      status === 'Disetujui' ? 'approved' : 'rejected',
      status === 'Ditolak' ? rejectionReason.value.trim() : '',
    )
    Object.assign(registration, normalizeRegistration(result))
    feedback.value = `Pendaftaran berhasil ${status.toLowerCase()}.`
    rejectionReason.value = ''
    filter.value = 'Semua'
  } catch (error) {
    feedback.value = error.message
  }
}
</script>

<template>
  <div class="page-stack registration-page">
    <nav class="module-switch" aria-label="Bagian data warga">
      <RouterLink to="/rt/warga/pendaftaran" class="nav-link" active-class="active">Pendaftaran</RouterLink>
      <RouterLink to="/rt/warga/perubahan-data" class="nav-link" active-class="active">Perubahan Data</RouterLink>
    </nav>

    <section class="card content-card">
      <div class="card-heading">
        <span class="round-icon red-icon"><i class="bi bi-person-plus" aria-hidden="true"></i></span>
        <div>
          <h1>Antrean Pendaftaran Warga</h1>
          <p>Periksa data pendaftar sebelum memberi keputusan.</p>
        </div>
      </div>
    </section>

    <div class="filter-tabs" role="group" aria-label="Filter status pendaftaran">
      <button
        v-for="item in filters"
        :key="item.value"
        type="button"
        :class="{ selected: filter === item.value }"
        :aria-pressed="filter === item.value"
        @click="changeFilter(item.value)"
      >
        {{ item.label }}
      </button>
    </div>

    <p v-if="isLoading" class="empty-state" role="status">Memuat pendaftaran dari API...</p>
    <p v-else-if="loadError" class="empty-state" role="alert">{{ loadError }}</p>
    <template v-else>
      <button
        v-for="registration in visibleRegistrations"
        :key="registration.id"
        type="button"
        class="history-row history-button"
        :class="{ 'row-selected': selectedId === registration.id }"
        :aria-pressed="selectedId === registration.id"
        @click="selectRegistration(registration)"
      >
        <span class="round-icon red-icon"><i class="bi bi-person" aria-hidden="true"></i></span>
        <span class="person-copy">
          <strong>{{ registration.name }}</strong>
          <small>{{ registration.date }}</small>
        </span>
        <span
          class="status-pill"
          :class="registration.status === 'Disetujui' ? 'status-green' : registration.status === 'Ditolak' ? 'status-red' : 'status-amber'"
        >
          {{ registration.status === 'Menunggu Konfirmasi' ? 'Menunggu' : registration.status }}
        </span>
      </button>

      <p v-if="!visibleRegistrations.length" class="empty-state">
        Tidak ada pendaftaran dengan status ini.
      </p>

      <section v-if="selectedRegistration && selectedIsVisible" class="card content-card registration-detail">
        <div class="section-heading">
          <h2>Detail Pendaftar</h2>
          <span class="status-pill status-amber">{{ selectedRegistration.status }}</span>
        </div>
        <div class="person-summary">
          <span class="avatar-initial">{{ selectedRegistration.name.slice(0, 1) }}</span>
          <span class="person-copy">
            <strong>{{ selectedRegistration.name }}</strong>
            <small>{{ selectedRegistration.date }}</small>
          </span>
        </div>
        <div class="detail-pair"><span>Status pendaftaran</span><strong>{{ selectedRegistration.status }}</strong></div>
        <div class="detail-pair"><span>NIK</span><strong>{{ selectedRegistration.nik }}</strong></div>
        <div class="detail-pair"><span>Nomor KK</span><strong>{{ selectedRegistration.familyNumber }}</strong></div>
        <div class="detail-pair"><span>Nomor HP</span><strong>{{ selectedRegistration.phone }}</strong></div>
        <div class="detail-pair"><span>Alamat</span><strong>{{ selectedRegistration.address }}</strong></div>
        <div v-if="selectedRegistration.profile.birth_place || selectedRegistration.profile.birth_date" class="detail-pair">
          <span>Tempat, tanggal lahir</span>
          <strong>{{ [selectedRegistration.profile.birth_place, selectedRegistration.profile.birth_date].filter(Boolean).join(', ') }}</strong>
        </div>
        <div v-if="selectedRegistration.profile.gender" class="detail-pair"><span>Jenis kelamin</span><strong>{{ selectedRegistration.profile.gender }}</strong></div>
        <div v-if="selectedRegistration.profile.religion" class="detail-pair"><span>Agama</span><strong>{{ selectedRegistration.profile.religion }}</strong></div>
        <div v-if="selectedRegistration.profile.marital_status" class="detail-pair"><span>Status perkawinan</span><strong>{{ selectedRegistration.profile.marital_status }}</strong></div>
        <div v-if="selectedRegistration.profile.occupation" class="detail-pair"><span>Pekerjaan</span><strong>{{ selectedRegistration.profile.occupation }}</strong></div>
        <div v-if="selectedRegistration.profile.education" class="detail-pair"><span>Pendidikan</span><strong>{{ selectedRegistration.profile.education }}</strong></div>
        <div v-if="selectedRegistration.profile.education_title" class="detail-pair"><span>Gelar pendidikan</span><strong>{{ selectedRegistration.profile.education_title }}</strong></div>
        <div v-if="selectedRegistration.reviewNote" class="detail-pair">
          <span>Alasan penolakan</span><strong>{{ selectedRegistration.reviewNote }}</strong>
        </div>

        <div class="registration-photo">
          <h3>Bukti foto pendaftaran</h3>
          <p v-if="isLoadingDetail" class="muted-copy">Memuat foto pendaftaran...</p>
          <img v-else-if="photoUrl" :src="photoUrl" alt="Foto bukti pendaftaran warga" />
          <p v-else class="local-result" role="alert">Foto pendaftaran tidak dapat dimuat.</p>
        </div>

        <template v-if="selectedRegistration.status === 'Menunggu Konfirmasi'">
          <label for="rejection-reason" class="form-label">Alasan penolakan (wajib saat menolak)</label>
          <textarea
            id="rejection-reason"
            v-model="rejectionReason"
            class="form-control"
            rows="3"
            placeholder="Tulis alasan yang akan disampaikan kepada pendaftar"
          ></textarea>
          <div class="action-pair mt-3">
            <button type="button" class="btn btn-approve" @click="decide('Disetujui')">Setujui pendaftaran</button>
            <button type="button" class="btn btn-reject" @click="decide('Ditolak')">Tolak pendaftaran</button>
          </div>
        </template>

        <p v-if="feedback" class="local-result mt-3 mb-0" role="status" aria-live="polite">{{ feedback }}</p>
      </section>
    </template>

    <p class="local-note">
      <i class="bi bi-info-circle" aria-hidden="true"></i>
      Data pendaftar, profil identitas, foto, dan keputusan dibaca dari API. Profil lengkap memerlukan pemetaan database identitas.
    </p>
  </div>
</template>
