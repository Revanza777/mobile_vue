<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { rtApi } from '../api/client'
import { rtSession } from '../auth/session'

const filter = ref('Semua')
const selectedId = ref('')
const message = ref('')
const note = ref('')
const changes = ref([])
const dataChangePeriod = ref(null)
const startsOn = ref('')
const endsOn = ref('')
const startTime = ref('')
const endTime = ref('')
const calendarDateTarget = ref('start')
const calendarMonth = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
const calendarWeekdays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const periodFeedback = ref('')
const loadError = ref('')
const periodError = ref('')
const isLoading = ref(true)
const isSaving = ref(false)
const isSavingPeriod = ref(false)
const photoUrl = ref('')
const isLoadingPhoto = ref(false)

const fieldLabels = {
  marital_status: 'Status perkawinan',
  occupation: 'Pekerjaan atau status pelajar/mahasiswa',
  education: 'Pendidikan terakhir',
  religion: 'Agama',
  education_title: 'Gelar pendidikan',
  profile_photo: 'Foto profil aplikasi',
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value.replace(' ', 'T') + 'Z')
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function toLocalInput(value) {
  if (!value) return ''
  const date = new Date(value.replace(' ', 'T') + 'Z')
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

function toUtcTimestamp(value) {
  return new Date(value).toISOString().slice(0, 19).replace('T', ' ')
}

function dateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function formatCalendarDate(value) {
  if (!value) return 'Pilih tanggal'
  const [year, month, day] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(year, month - 1, day))
}

function calendarDayNumber(value) {
  return Number(value.slice(-2))
}

function selectCalendarTarget(target) {
  calendarDateTarget.value = target
  const selectedDate = target === 'start' ? startsOn.value : endsOn.value
  if (!selectedDate) return
  const [year, month] = selectedDate.split('-').map(Number)
  calendarMonth.value = new Date(year, month - 1, 1)
}

function selectCalendarDate(value) {
  if (calendarDateTarget.value === 'start') startsOn.value = value
  else endsOn.value = value
}

function shiftCalendarMonth(offset) {
  calendarMonth.value = new Date(calendarMonth.value.getFullYear(), calendarMonth.value.getMonth() + offset, 1)
}

function isCalendarDateInRange(value) {
  return Boolean(startsOn.value && endsOn.value && startsOn.value <= endsOn.value && value >= startsOn.value && value <= endsOn.value)
}

function normalizeChange(change) {
  const labels = {
    pending: 'Menunggu Verifikasi',
    approved: 'Disetujui',
    rejected: 'Ditolak',
    needs_revision: 'Perlu Perbaikan',
  }
  return {
    ...change,
    batchId: change.batch_id || change.id,
    change: fieldLabels[change.field_key] || change.field_key,
    person: change.profile?.full_name || 'Data identitas belum tersedia',
    date: formatDate(change.submitted_at),
    status: labels[change.status] || change.status,
    after: change.requested_value,
  }
}

const requestBatches = computed(() => {
  const grouped = new Map()
  for (const change of changes.value) {
    if (!grouped.has(change.batchId)) {
      grouped.set(change.batchId, {
        id: change.batchId,
        person: change.person,
        nik: change.nik,
        date: change.date,
        status: change.status,
        changes: [],
      })
    }
    grouped.get(change.batchId).changes.push(change)
  }
  return Array.from(grouped.values())
})
const visibleBatches = computed(() => filter.value === 'Semua'
  ? requestBatches.value
  : requestBatches.value.filter((batch) => batch.status === filter.value))
const selectedBatch = computed(() => requestBatches.value.find((batch) => batch.id === selectedId.value))
const selectedPhotoChange = computed(() => selectedBatch.value?.changes.find((change) => change.field_key === 'profile_photo'))
const isSelectedBatchVisible = computed(() => visibleBatches.value.some((batch) => batch.id === selectedId.value))
const isDemoMode = computed(() => rtSession.value?.access_token === 'demo-rt-token')
const calendarMonthLabel = computed(() => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(calendarMonth.value))
const calendarDays = computed(() => {
  const year = calendarMonth.value.getFullYear()
  const month = calendarMonth.value.getMonth()
  const leadingDays = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  return [
    ...Array.from({ length: leadingDays }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => dateKey(year, month, index + 1)),
  ]
})
const activeCalendarDate = computed(() => calendarDateTarget.value === 'start' ? startsOn.value : endsOn.value)
const todayCalendarDate = computed(() => {
  const today = new Date()
  return dateKey(today.getFullYear(), today.getMonth(), today.getDate())
})

onMounted(async () => {
  const token = rtSession.value.access_token
  const [changesResult, periodResult] = await Promise.allSettled([
    rtApi.dataChanges(token),
    rtApi.dataChangePeriod(token),
  ])
  if (changesResult.status === 'fulfilled') {
    changes.value = changesResult.value.map(normalizeChange)
    if (periodResult.status === 'fulfilled') dataChangePeriod.value = periodResult.value
    const first = visibleBatches.value[0]
    if (first) await selectBatch(first)
  } else {
    loadError.value = changesResult.reason.message
  }
  if (periodResult.status === 'fulfilled') {
    dataChangePeriod.value = periodResult.value
    const localStart = toLocalInput(periodResult.value.starts_at)
    const localEnd = toLocalInput(periodResult.value.ends_at)
    startsOn.value = localStart ? localStart.slice(0, 10) : ''
    startTime.value = localStart ? localStart.slice(11, 16) : ''
    endsOn.value = localEnd ? localEnd.slice(0, 10) : ''
    endTime.value = localEnd ? localEnd.slice(11, 16) : ''
    if (startsOn.value) {
      const [year, month] = startsOn.value.split('-').map(Number)
      calendarMonth.value = new Date(year, month - 1, 1)
    }
  } else {
    periodError.value = periodResult.reason.message
  }
  isLoading.value = false
})

onBeforeUnmount(() => {
  if (photoUrl.value) URL.revokeObjectURL(photoUrl.value)
})

async function selectBatch(batch) {
  selectedId.value = batch.id
  message.value = ''
  if (photoUrl.value) URL.revokeObjectURL(photoUrl.value)
  photoUrl.value = ''
  const photoChange = batch.changes.find((change) => change.field_key === 'profile_photo')
  if (!photoChange) return

  isLoadingPhoto.value = true
  try {
    photoUrl.value = await rtApi.dataChangePhoto(rtSession.value.access_token, photoChange.id)
  } catch (error) {
    message.value = error.message
  } finally {
    isLoadingPhoto.value = false
  }
}

async function savePeriod() {
  isSavingPeriod.value = true
  periodError.value = ''
  periodFeedback.value = ''
  try {
    const period = await rtApi.saveDataChangePeriod(
      rtSession.value.access_token,
      toUtcTimestamp(`${startsOn.value}T${startTime.value}`),
      toUtcTimestamp(`${endsOn.value}T${endTime.value}`),
    )
    dataChangePeriod.value = period
    periodFeedback.value = isDemoMode.value
      ? 'Jadwal demo tersimpan sementara di memori aplikasi ini, bukan di API.'
      : 'Periode pengajuan perubahan data tersimpan.'
  } catch (error) {
    periodError.value = error.message
  } finally {
    isSavingPeriod.value = false
  }
}

async function updateChange(status) {
  if (!selectedBatch.value) return
  if (status !== 'approved' && !note.value.trim()) {
    message.value = 'Isi catatan untuk permintaan yang ditolak atau perlu diperbaiki.'
    return
  }
  isSaving.value = true
  message.value = ''
  try {
    const updated = await rtApi.decideDataChangeBatch(
      rtSession.value.access_token,
      selectedBatch.value.id,
      status,
      status === 'approved' ? '' : note.value.trim(),
    )
    for (const item of updated) {
      const index = changes.value.findIndex((change) => change.id === item.id)
      if (index >= 0) changes.value.splice(index, 1, normalizeChange(item))
    }
    filter.value = 'Semua'
    message.value = `Status seluruh perubahan pada pengajuan diperbarui menjadi “${selectedBatch.value?.status || status}”.`
    note.value = ''
  } catch (error) {
    message.value = error.message
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="page-stack">
    <nav class="module-switch" aria-label="Bagian data warga">
      <RouterLink to="/rt/warga/pendaftaran" class="nav-link" active-class="active">Pendaftaran</RouterLink>
      <RouterLink to="/rt/warga/perubahan-data" class="nav-link" active-class="active">Perubahan Data</RouterLink>
    </nav>

    <section class="card content-card period-settings" aria-labelledby="change-period-title">
      <h2 id="change-period-title">Periode pengajuan perubahan data</h2>
      <p class="muted-copy">Pilih tanggal mulai dan berakhir pada kalender, lalu tentukan waktunya. Warga hanya dapat mengirim pengajuan saat jadwal dibuka.</p>
      <p v-if="isDemoMode" class="period-demo-note">Mode demo hanya menyimpan jadwal di memori aplikasi RT ini.</p>
      <section class="period-calendar" aria-labelledby="period-calendar-title">
        <div class="calendar-date-targets" role="group" aria-label="Tanggal yang sedang diatur">
          <button
            class="calendar-date-target"
            :class="{ selected: calendarDateTarget === 'start' }"
            type="button"
            :aria-pressed="calendarDateTarget === 'start'"
            @click="selectCalendarTarget('start')"
          >
            <span>Tanggal mulai</span>
            <strong>{{ formatCalendarDate(startsOn) }}</strong>
          </button>
          <button
            class="calendar-date-target"
            :class="{ selected: calendarDateTarget === 'end' }"
            type="button"
            :aria-pressed="calendarDateTarget === 'end'"
            @click="selectCalendarTarget('end')"
          >
            <span>Tanggal berakhir</span>
            <strong>{{ formatCalendarDate(endsOn) }}</strong>
          </button>
        </div>
        <div class="calendar-month-heading">
          <button class="calendar-month-step" type="button" aria-label="Bulan sebelumnya" @click="shiftCalendarMonth(-1)">
            <i class="bi bi-chevron-left" aria-hidden="true"></i>
          </button>
          <h3 id="period-calendar-title">{{ calendarMonthLabel }}</h3>
          <button class="calendar-month-step" type="button" aria-label="Bulan berikutnya" @click="shiftCalendarMonth(1)">
            <i class="bi bi-chevron-right" aria-hidden="true"></i>
          </button>
        </div>
        <div class="calendar-weekdays" aria-hidden="true">
          <span v-for="weekday in calendarWeekdays" :key="weekday">{{ weekday }}</span>
        </div>
        <div class="calendar-days" role="group" :aria-label="`Tanggal pada ${calendarMonthLabel}`">
          <template v-for="(date, index) in calendarDays" :key="date || `blank-${index}`">
            <span v-if="!date" class="calendar-day-spacer" aria-hidden="true"></span>
            <button
              v-else
              class="calendar-day"
              :class="{
                'calendar-day-in-range': isCalendarDateInRange(date),
                'calendar-day-start': date === startsOn,
                'calendar-day-end': date === endsOn,
              }"
              type="button"
              :aria-label="`Pilih ${formatCalendarDate(date)} sebagai tanggal ${calendarDateTarget === 'start' ? 'mulai' : 'berakhir'}`"
              :aria-pressed="date === activeCalendarDate"
              :aria-current="date === todayCalendarDate ? 'date' : undefined"
              @click="selectCalendarDate(date)"
            >
              {{ calendarDayNumber(date) }}
            </button>
          </template>
        </div>
      </section>
      <div class="period-time-fields">
        <div>
          <label class="form-label" for="change-period-start-time">Waktu mulai</label>
          <input id="change-period-start-time" v-model="startTime" class="form-control" type="time" required />
        </div>
        <div>
          <label class="form-label" for="change-period-end-time">Waktu berakhir</label>
          <input id="change-period-end-time" v-model="endTime" class="form-control" type="time" required />
        </div>
      </div>
      <p class="period-current-status" role="status">
        Status saat ini:
        <strong>{{ isLoading ? 'Memuat...' : dataChangePeriod?.status === 'open' ? 'Dibuka' : dataChangePeriod?.status === 'scheduled' ? 'Terjadwal' : dataChangePeriod?.status === 'closed' ? 'Ditutup' : 'Belum diatur' }}</strong>
        <span v-if="dataChangePeriod?.starts_at && dataChangePeriod?.ends_at">
          ({{ formatDate(dataChangePeriod.starts_at) }} sampai {{ formatDate(dataChangePeriod.ends_at) }})
        </span>
      </p>
      <p v-if="periodError" class="local-result" role="alert">{{ periodError }}</p>
      <p v-if="periodFeedback" class="local-result" role="status">{{ periodFeedback }}</p>
      <button class="btn btn-brand w-100 mt-2" type="button" :disabled="isSavingPeriod || !startsOn || !startTime || !endsOn || !endTime" @click="savePeriod">
        {{ isSavingPeriod ? 'Menyimpan...' : 'Simpan periode' }}
      </button>
    </section>

    <div class="filter-tabs">
      <button v-for="item in ['Semua', 'Menunggu Verifikasi', 'Disetujui', 'Ditolak', 'Perlu Perbaikan']" :key="item" type="button" :class="{ selected: filter === item }" @click="filter = item">{{ item === 'Menunggu Verifikasi' ? 'Menunggu' : item }}</button>
    </div>
    <p v-if="isLoading" class="empty-state" role="status">Memuat permintaan perubahan dari API...</p>
    <p v-else-if="loadError" class="local-result" role="alert">{{ loadError }}</p>
    <button v-for="batch in visibleBatches" :key="batch.id" type="button" class="history-row history-button" :class="{ 'row-selected': selectedId === batch.id }" @click="selectBatch(batch)">
      <span class="round-icon red-icon"><i class="bi bi-person-vcard" aria-hidden="true"></i></span>
      <span class="person-copy">
        <strong>{{ batch.changes.length }} perubahan data</strong>
        <small>{{ batch.person }} · {{ batch.date }}</small>
      </span>
      <span class="status-pill" :class="batch.status === 'Disetujui' ? 'status-green' : batch.status === 'Ditolak' ? 'status-red' : 'status-amber'">{{ batch.status === 'Menunggu Verifikasi' ? 'Menunggu' : batch.status }}</span>
    </button>

    <section v-if="selectedBatch && isSelectedBatchVisible" class="card content-card">
      <div class="section-heading">
        <h2>Detail pengajuan perubahan</h2>
        <span class="status-pill" :class="selectedBatch.status === 'Disetujui' ? 'status-green' : selectedBatch.status === 'Ditolak' ? 'status-red' : 'status-amber'">{{ selectedBatch.status }}</span>
      </div>
      <div class="person-summary">
        <span class="avatar-initial">{{ selectedBatch.person.slice(0, 1) }}</span>
        <span class="person-copy"><strong>{{ selectedBatch.person }}</strong><small>NIK {{ selectedBatch.nik }} · {{ selectedBatch.date }}</small></span>
      </div>
      <div v-for="change in selectedBatch.changes" :key="change.id" class="detail-pair batch-detail-pair">
        <span>{{ change.change }}</span>
        <strong>{{ change.after }}</strong>
      </div>
      <div v-if="selectedPhotoChange" class="registration-photo">
        <h3>Foto profil yang diajukan</h3>
        <p v-if="isLoadingPhoto" class="muted-copy">Memuat foto...</p>
        <img v-else-if="photoUrl" :src="photoUrl" alt="Foto profil baru yang diajukan warga" />
        <p v-else class="local-result" role="alert">Foto belum dapat dimuat.</p>
      </div>
      <label class="form-label mt-3" for="change-review-note">Catatan RT (wajib bila menolak atau meminta perbaikan)</label>
      <textarea id="change-review-note" v-model="note" class="form-control" rows="2" maxlength="1000" placeholder="Tulis catatan untuk warga"></textarea>
      <div class="action-triple mt-3">
        <button class="btn btn-outline-brand" type="button" :disabled="isSaving" @click="updateChange('needs_revision')">Minta Perbaikan</button>
        <button class="btn btn-reject" type="button" :disabled="isSaving" @click="updateChange('rejected')">Tolak</button>
        <button class="btn btn-approve" type="button" :disabled="isSaving" @click="updateChange('approved')">Setujui</button>
      </div>
      <p v-if="message" class="local-result mt-3 mb-0" role="status">{{ message }}</p>
    </section>
    <p v-else-if="!isLoading && !loadError" class="empty-state">
      {{ visibleBatches.length ? 'Pilih satu pengajuan untuk meninjau seluruh perubahan di dalamnya.' : 'Tidak ada pengajuan pada status ini.' }}
    </p>
    <p class="local-note"><i class="bi bi-info-circle" aria-hidden="true"></i> Status permintaan dan profil yang disetujui disimpan pada API yang sama dengan aplikasi Warga.</p>
  </div>
</template>
