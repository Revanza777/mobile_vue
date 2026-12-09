<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { rtApi } from '../api/client'
import { rtSession } from '../auth/session'

const filter = ref('Semua')
const selectedId = ref('')
const reason = ref('')
const message = ref('')
const applications = ref([])
const loadError = ref('')
const isLoading = ref(true)
const isSaving = ref(false)

function displayStatus(status) {
  return {
    pending: 'Menunggu Verifikasi',
    approved: 'Disetujui',
    rejected: 'Ditolak',
    needs_revision: 'Perlu Perbaikan',
  }[status] || status
}

function normalizeLetter(item) {
  const date = new Date(item.submitted_at.replace(' ', 'T') + 'Z')
  return {
    ...item,
    name: item.service_code === 'domicile' ? 'Surat Keterangan Domisili' : item.service_code,
    person: item.profile?.full_name || 'Data identitas belum tersedia',
    date: Number.isNaN(date.getTime()) ? item.submitted_at : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date),
    status: displayStatus(item.status),
  }
}

const visibleApplications = computed(() => {
  if (filter.value === 'Semua') return applications.value
  return applications.value.filter((application) => application.status === filter.value)
})
const selectedApplication = computed(() => applications.value.find((application) => application.id === selectedId.value))

onMounted(async () => {
  try {
    applications.value = (await rtApi.letters(rtSession.value.access_token)).map(normalizeLetter)
    selectedId.value = visibleApplications.value[0]?.id || ''
  } catch (error) {
    loadError.value = error.message
  } finally {
    isLoading.value = false
  }
})

async function setStatus(status) {
  if (!selectedApplication.value) return
  if (status !== 'Disetujui' && !reason.value.trim()) {
    message.value = 'Isi alasan penolakan terlebih dahulu.'
    return
  }
  isSaving.value = true
  message.value = ''
  try {
    const result = await rtApi.decideLetter(
      rtSession.value.access_token,
      selectedApplication.value.id,
      status === 'Disetujui' ? 'approved' : 'rejected',
      status === 'Disetujui' ? '' : reason.value.trim(),
    )
    Object.assign(selectedApplication.value, normalizeLetter(result))
    message.value = `Status pengajuan diperbarui menjadi “${status}”.`
    reason.value = ''
  } catch (error) {
    message.value = error.message
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="page-stack">
    <nav class="module-switch" aria-label="Bagian surat">
      <RouterLink to="/rt/surat/masuk" class="nav-link" active-class="active">Pemeriksaan RT</RouterLink>
      <RouterLink to="/rt/surat/saya" class="nav-link" active-class="active">Surat Saya</RouterLink>
    </nav>

    <div class="filter-tabs">
      <button v-for="item in ['Semua', 'Menunggu Verifikasi', 'Disetujui', 'Ditolak']" :key="item" type="button" :class="{ selected: filter === item }" @click="filter = item">{{ item === 'Menunggu Verifikasi' ? 'Menunggu' : item }}</button>
    </div>

    <p v-if="isLoading" class="empty-state" role="status">Memuat pengajuan surat dari API...</p>
    <p v-else-if="loadError" class="local-result" role="alert">{{ loadError }}</p>
    <button v-for="application in visibleApplications" :key="application.id" type="button" class="history-row history-button" :class="{ 'row-selected': selectedId === application.id }" @click="selectedId = application.id; message = ''">
      <span class="round-icon red-icon"><i class="bi bi-file-earmark-text" aria-hidden="true"></i></span>
      <span class="person-copy"><strong>{{ application.name }}</strong><small>{{ application.person }} · {{ application.date }}</small></span>
      <span class="status-pill" :class="application.status === 'Disetujui' ? 'status-green' : application.status === 'Ditolak' ? 'status-red' : 'status-amber'">{{ application.status }}</span>
    </button>

    <section v-if="selectedApplication && visibleApplications.length" class="card content-card">
      <div class="section-heading"><h2>Detail Pengajuan Surat</h2><span class="status-pill status-amber">{{ selectedApplication.status }}</span></div>
      <div class="person-summary">
        <span class="avatar-initial">{{ selectedApplication.person.slice(0, 1) }}</span>
        <span class="person-copy"><strong>{{ selectedApplication.person }}</strong><small>NIK {{ selectedApplication.nik }} · RT 04 / RW 02</small></span>
      </div>
      <div class="detail-pair"><span>Jenis Surat</span><strong>{{ selectedApplication.name }}</strong></div>
      <div class="detail-pair"><span>Perihal</span><strong>{{ selectedApplication.purpose }}</strong></div>
      <div class="detail-pair"><span>Diajukan pada</span><strong>{{ selectedApplication.date }}</strong></div>
      <label class="form-label mt-3" for="rejection-reason">Alasan Penolakan (wajib bila menolak)</label>
      <textarea id="rejection-reason" v-model="reason" class="form-control" rows="2" maxlength="200" placeholder="Tulis alasan"></textarea>
      <div class="action-pair mt-3">
        <button class="btn btn-approve" type="button" :disabled="isSaving" @click="setStatus('Disetujui')"><i class="bi bi-check-lg" aria-hidden="true"></i> Setujui</button>
        <button class="btn btn-reject" type="button" :disabled="isSaving" @click="setStatus('Ditolak')"><i class="bi bi-x-lg" aria-hidden="true"></i> Tolak</button>
      </div>
      <p v-if="message" class="local-result mt-3 mb-0" role="status">{{ message }}</p>
    </section>
    <p v-else class="empty-state">Tidak ada pengajuan pada status ini.</p>
    <p class="local-note"><i class="bi bi-info-circle" aria-hidden="true"></i> Status surat dibagikan dengan aplikasi Warga. API belum menyimpan file dokumen pengajuan atau surat final.</p>
  </div>
</template>
