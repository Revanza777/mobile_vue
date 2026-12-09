<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { rtApi } from '../api/client'
import { endLinkedResidentSession, readLinkedResidentSession } from '../auth/linkedResidentSession'
import { endRtSession, rtSession } from '../auth/session'

const router = useRouter()
const rtId = ref('')
const rtProfileError = ref('')
const isRtProfileLoading = ref(true)
const linkedResident = ref(null)
const residentProfile = ref(null)
const residentProfilePhotoUrl = ref('')
const residentProfileError = ref('')
const dataChangePeriod = ref(null)
const periodLoadError = ref('')
const periodClock = ref(Date.now())
const isResidentLoading = ref(false)
const isSubmittingChanges = ref(false)
const isDeactivating = ref(false)
const selectedFields = ref([])
const formValues = reactive({})
const profilePhoto = ref(null)
const feedback = ref('')
const changeFormDisclosure = ref(null)
const deactivateDialog = ref(null)
const deactivateError = ref('')
let periodTimer

const changeTypes = [
  { value: 'marital_status', label: 'Status perkawinan' },
  { value: 'occupation', label: 'Pekerjaan atau status pelajar/mahasiswa' },
  { value: 'education', label: 'Pendidikan terakhir' },
  { value: 'religion', label: 'Agama' },
  { value: 'profile_photo', label: 'Foto profil aplikasi' },
  { value: 'education_title', label: 'Gelar pendidikan' },
]

const currentPeriodStatus = computed(() => {
  periodClock.value
  const period = dataChangePeriod.value
  if (!period || !period.starts_at || !period.ends_at) return period?.status || 'not_configured'
  const startsAt = Date.parse(`${period.starts_at.replace(' ', 'T')}Z`)
  const endsAt = Date.parse(`${period.ends_at.replace(' ', 'T')}Z`)
  if (Number.isNaN(startsAt) || Number.isNaN(endsAt)) return 'not_configured'
  if (periodClock.value < startsAt) return 'scheduled'
  return periodClock.value <= endsAt ? 'open' : 'closed'
})

const isPeriodOpen = computed(() => currentPeriodStatus.value === 'open' && !periodLoadError.value)
const isDemoSession = computed(() => rtSession.value?.access_token === 'demo-rt-token')
const canUseDataChangeForm = computed(() =>
  (Boolean(linkedResident.value) || isDemoSession.value) && isPeriodOpen.value && !isResidentLoading.value,
)

onMounted(loadProfile)

onBeforeUnmount(() => {
  if (residentProfilePhotoUrl.value) URL.revokeObjectURL(residentProfilePhotoUrl.value)
  if (periodTimer) window.clearTimeout(periodTimer)
})

async function loadProfile() {
  const [rtProfileResult, linkedSessionResult] = await Promise.allSettled([
    rtApi.profile(rtSession.value.access_token),
    Promise.resolve().then(readLinkedResidentSession),
  ])
  if (rtProfileResult.status === 'fulfilled') {
    rtId.value = rtProfileResult.value.rt_id
  } else {
    rtProfileError.value = rtProfileResult.reason.message
  }
  if (linkedSessionResult.status === 'fulfilled') {
    linkedResident.value = linkedSessionResult.value
  }
  isRtProfileLoading.value = false
  if (linkedResident.value) {
    await loadResidentProfile(linkedResident.value)
  } else if (isDemoSession.value) {
    await loadDemoDataChangePeriod()
  }
}

async function loadDemoDataChangePeriod() {
  isResidentLoading.value = true
  periodLoadError.value = ''
  try {
    dataChangePeriod.value = await rtApi.dataChangePeriod(rtSession.value.access_token)
    schedulePeriodBoundary()
  } catch (error) {
    periodLoadError.value = error.message
  } finally {
    isResidentLoading.value = false
  }
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value.replace(' ', 'T') + 'Z')
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

async function loadResidentProfile(session) {
  isResidentLoading.value = true
  residentProfileError.value = ''
  periodLoadError.value = ''

  const [profileResult, periodResult] = await Promise.allSettled([
    rtApi.residentProfile(session.accessToken),
    rtApi.residentDataChangePeriod(session.accessToken),
  ])

  if (profileResult.status === 'fulfilled') {
    residentProfile.value = profileResult.value.profile
    if (residentProfilePhotoUrl.value) URL.revokeObjectURL(residentProfilePhotoUrl.value)
    residentProfilePhotoUrl.value = ''
    if (residentProfile.value?.profile_photo) {
      try {
        residentProfilePhotoUrl.value = await rtApi.residentProfilePhoto(session.accessToken)
      } catch (error) {
        residentProfileError.value = error.message
      }
    }
  } else {
    residentProfileError.value = profileResult.reason.message
  }

  if (periodResult.status === 'fulfilled') {
    dataChangePeriod.value = periodResult.value
    schedulePeriodBoundary()
  } else {
    periodLoadError.value = periodResult.reason.message
  }
  isResidentLoading.value = false
}

function schedulePeriodBoundary() {
  if (periodTimer) window.clearTimeout(periodTimer)
  const period = dataChangePeriod.value
  if (!period?.starts_at || !period?.ends_at) return
  const start = Date.parse(`${period.starts_at.replace(' ', 'T')}Z`)
  const end = Date.parse(`${period.ends_at.replace(' ', 'T')}Z`) + 1
  if (Number.isNaN(start) || Number.isNaN(end)) return
  const now = Date.now()
  const nextBoundary = [start, end].filter((value) => value > now).sort((a, b) => a - b)[0]
  if (!nextBoundary) return
  periodTimer = window.setTimeout(() => {
    periodClock.value = Date.now()
    schedulePeriodBoundary()
  }, Math.min(nextBoundary - now, 2147483647))
}

async function releaseLinkedResidentSession() {
  const cleanupErrors = []
  if (!linkedResident.value) return cleanupErrors

  try {
    await rtApi.residentLogout(linkedResident.value.accessToken)
  } catch (error) {
    cleanupErrors.push(`Sesi Warga di API belum dapat diakhiri: ${error.message}`)
  }
  try {
    endLinkedResidentSession()
  } catch (error) {
    cleanupErrors.push(error.message)
  }
  linkedResident.value = null
  clearResidentProfile()
  return cleanupErrors
}

function clearResidentProfile() {
  if (residentProfilePhotoUrl.value) URL.revokeObjectURL(residentProfilePhotoUrl.value)
  residentProfile.value = null
  residentProfilePhotoUrl.value = ''
  residentProfileError.value = ''
  dataChangePeriod.value = null
  periodLoadError.value = ''
  selectedFields.value = []
  for (const field of changeTypes) delete formValues[field.value]
  profilePhoto.value = null
  feedback.value = ''
  if (periodTimer) window.clearTimeout(periodTimer)
}

function clearDeselectedField(item, event) {
  if (event.target.checked) return
  delete formValues[item.value]
  if (item.value === 'profile_photo') profilePhoto.value = null
}

function selectProfilePhoto(event) {
  profilePhoto.value = event.target.files?.[0] || null
}

async function submitChangeRequest() {
  if (!linkedResident.value && !isDemoSession.value) {
    feedback.value = 'Identitas warga belum tersedia pada sesi RT.'
    return
  }
  if (!isPeriodOpen.value) {
    feedback.value = 'Periode pengajuan sedang ditutup atau belum dapat diverifikasi.'
    return
  }
  if (selectedFields.value.length === 0) {
    feedback.value = 'Pilih minimal satu data yang ingin diperbarui.'
    return
  }
  const hasMissingValue = selectedFields.value.some((field) => field === 'profile_photo'
    ? !profilePhoto.value
    : !String(formValues[field] || '').trim())
  if (hasMissingValue) {
    feedback.value = 'Lengkapi nilai setiap perubahan yang dipilih.'
    return
  }

  isSubmittingChanges.value = true
  feedback.value = ''
  try {
    const changes = selectedFields.value.map((field_key) => ({
      field_key,
      value: field_key === 'profile_photo' ? '' : String(formValues[field_key]).trim(),
    }))
    const token = linkedResident.value?.accessToken || rtSession.value.access_token
    await rtApi.submitResidentDataChanges(
      token,
      changes,
      profilePhoto.value,
    )
    feedback.value = isDemoSession.value
      ? 'Pengajuan demo tersimpan sementara dan dapat ditinjau di menu Warga, Perubahan Data.'
      : 'Pengajuan perubahan terkirim untuk ditinjau RT.'
    selectedFields.value = []
    for (const field of changeTypes) delete formValues[field.value]
    profilePhoto.value = null
    if (changeFormDisclosure.value) changeFormDisclosure.value.open = false
  } catch (error) {
    feedback.value = error.message
    if (error.code === 'data_change_period_closed') {
      try {
        const token = linkedResident.value?.accessToken || rtSession.value.access_token
        dataChangePeriod.value = await rtApi.residentDataChangePeriod(token)
        periodLoadError.value = ''
        schedulePeriodBoundary()
      } catch (periodError) {
        periodLoadError.value = periodError.message
      }
    }
  } finally {
    isSubmittingChanges.value = false
  }
}

function openDeactivateDialog() {
  deactivateError.value = ''
  deactivateDialog.value?.showModal()
}

function closeDeactivateDialog() {
  deactivateDialog.value?.close()
}

function handleDeactivateKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    deactivateError.value = ''
    closeDeactivateDialog()
  }
}

async function deactivateAccount() {
  isDeactivating.value = true
  deactivateError.value = ''
  let cleanupErrors = []
  try {
    cleanupErrors = await releaseLinkedResidentSession()
    await rtApi.deactivateDevice(rtSession.value.access_token)
    endRtSession()
    closeDeactivateDialog()
    await router.replace({
      path: '/login',
      query: {
        deactivated: '1',
        ...(cleanupErrors.length ? { resident_logout: 'failed' } : {}),
      },
    })
  } catch (error) {
    deactivateError.value = [...cleanupErrors, error.message].join(' ')
  } finally {
    isDeactivating.value = false
  }
}
</script>

<template>
  <div class="page-stack profile-page">
    <section class="card content-card profile-card" aria-labelledby="profile-title">
      <div class="profile-summary">
        <span class="profile-avatar">
          <img
            v-if="residentProfilePhotoUrl"
            :src="residentProfilePhotoUrl"
            alt="Foto profil warga"
            width="52"
            height="52"
          />
          <i v-else class="bi bi-person-vcard" aria-hidden="true"></i>
        </span>
        <div class="profile-summary-copy">
          <h1 id="profile-title">{{ residentProfile?.full_name || 'Nama belum tersedia' }}</h1>
          <div class="profile-identity">
            <span>NIK</span>
            <strong>{{ linkedResident?.nik || 'Belum tersedia' }}</strong>
          </div>
        </div>
      </div>

      <div class="detail-pair profile-region">
        <span>Wilayah yang ditangani</span>
        <strong>{{ isRtProfileLoading ? 'Memuat wilayah...' : rtId || 'Belum tersedia' }}</strong>
      </div>
      <p v-if="rtProfileError" class="local-result" role="alert">{{ rtProfileError }}</p>
      <p v-if="residentProfileError" class="local-result" role="alert">{{ residentProfileError }}</p>
    </section>

    <section class="card content-card data-change-card" aria-labelledby="data-change-title">
      <header class="data-change-intro">
        <h2 id="data-change-title">Perubahan data</h2>
        <p>Pilih beberapa data untuk dikirim dalam satu pengajuan.</p>
      </header>

      <p v-if="linkedResident && isResidentLoading" class="empty-state" role="status">Memuat data profil...</p>

      <section class="data-change-period" aria-labelledby="data-change-period-title">
        <div class="period-heading">
          <h3 id="data-change-period-title">Periode pengajuan</h3>
          <span class="status-pill" :class="(linkedResident || isDemoSession) && isPeriodOpen ? 'status-green' : 'status-amber'">
            {{ !linkedResident && !isDemoSession ? 'Tidak tersedia' : isResidentLoading ? 'Memuat' : periodLoadError ? 'Tidak tersedia' : currentPeriodStatus === 'open' ? 'Dibuka' : currentPeriodStatus === 'scheduled' ? 'Terjadwal' : 'Ditutup' }}
          </span>
        </div>
        <p v-if="isDemoSession" class="period-copy period-demo-note" role="status">
          Mode demo menyimpan pengajuan sementara di aplikasi ini, bukan ke API.
        </p>
        <p v-if="!linkedResident && !isDemoSession" class="period-copy" role="status">
          Identitas warga belum tersedia pada sesi RT, sehingga jadwal pengajuan tidak dapat dimuat.
        </p>
        <p v-else-if="isResidentLoading" class="period-copy" role="status">Memuat jadwal pengajuan...</p>
        <p v-else-if="periodLoadError" class="period-copy" role="alert">Jadwal belum dapat diverifikasi. Pengajuan dinonaktifkan sampai status periode berhasil dimuat.</p>
        <p v-else-if="currentPeriodStatus === 'open'" class="period-copy">
          Pengajuan dapat dikirim sampai {{ formatDate(dataChangePeriod.ends_at) }}.
        </p>
        <p v-else-if="currentPeriodStatus === 'scheduled'" class="period-copy">
          Pengajuan dibuka mulai {{ formatDate(dataChangePeriod.starts_at) }}.
        </p>
        <p v-else-if="currentPeriodStatus === 'closed'" class="period-copy">
          Periode berakhir {{ formatDate(dataChangePeriod.ends_at) }}. Pengajuan tidak dapat dikirim saat periode ditutup.
        </p>
        <p v-else class="period-copy">RT belum membuka periode pengajuan perubahan data.</p>
        <p v-if="!canUseDataChangeForm" class="period-locked-note">
          {{ !linkedResident && !isDemoSession ? 'Pengajuan belum dapat dikirim karena identitas warga belum tersedia.' : currentPeriodStatus === 'not_configured' ? 'Atur dan buka periode di menu Warga, Perubahan Data untuk mencoba pengajuan demo.' : isResidentLoading ? 'Menunggu jadwal pengajuan dimuat.' : 'Pengajuan baru tidak dapat dikirim saat periode ditutup.' }}
        </p>
      </section>

      <details ref="changeFormDisclosure" class="data-change-accordion" name="rt-resident-profile">
        <summary>
          <span class="accordion-summary-copy">
            <strong>Ajukan perubahan</strong>
            <small>{{ !linkedResident && !isDemoSession ? 'Identitas warga belum tersedia' : isResidentLoading ? 'Memuat jadwal pengajuan' : periodLoadError ? 'Jadwal tidak dapat diverifikasi' : !isPeriodOpen ? currentPeriodStatus === 'not_configured' ? 'Periode belum dibuka' : 'Periode pengajuan ditutup' : selectedFields.length ? `${selectedFields.length} bidang dipilih` : 'Pilih data yang ingin diperbarui' }}</small>
          </span>
        </summary>
        <p v-if="!linkedResident && !isDemoSession" class="period-locked-note">
          Formulir belum dapat digunakan karena sesi RT belum menyediakan identitas warga.
        </p>
        <p v-else-if="isDemoSession && !isPeriodOpen" class="period-locked-note">
          Formulir dan pengajuan tersedia setelah periode perubahan data dibuka.
        </p>
        <form class="change-form" :class="{ 'period-locked-content': !canUseDataChangeForm }" @submit.prevent="submitChangeRequest">
          <fieldset class="change-fieldset" :disabled="!canUseDataChangeForm || isSubmittingChanges">
            <legend class="visually-hidden">Data yang ingin diperbarui</legend>
            <div v-for="item in changeTypes" :key="item.value" class="change-option">
              <label class="change-option-toggle" :for="`rt-change-select-${item.value}`">
                <input
                  :id="`rt-change-select-${item.value}`"
                  v-model="selectedFields"
                  type="checkbox"
                  :value="item.value"
                  @change="clearDeselectedField(item, $event)"
                />
                <span>{{ item.label }}</span>
              </label>

              <div v-if="selectedFields.includes(item.value)" class="change-option-value">
                <label :for="`rt-change-value-${item.value}`">
                  {{ item.value === 'profile_photo' ? 'Foto profil baru' : item.value === 'marital_status' ? 'Status baru' : item.value === 'religion' ? 'Agama baru' : item.value === 'education_title' ? 'Gelar pendidikan' : 'Nilai baru' }}
                  <span class="required">*</span>
                </label>
                <select v-if="item.value === 'marital_status'" :id="`rt-change-value-${item.value}`" v-model="formValues[item.value]" class="form-select" required>
                  <option value="" disabled>Pilih status</option>
                  <option>Belum kawin</option>
                  <option>Kawin</option>
                  <option>Cerai hidup</option>
                  <option>Cerai mati</option>
                </select>
                <select v-else-if="item.value === 'religion'" :id="`rt-change-value-${item.value}`" v-model="formValues[item.value]" class="form-select" required>
                  <option value="" disabled>Pilih agama atau kepercayaan</option>
                  <option>Islam</option>
                  <option>Kristen</option>
                  <option>Katolik</option>
                  <option>Hindu</option>
                  <option>Buddha</option>
                  <option>Khonghucu</option>
                  <option>Kepercayaan terhadap Tuhan Yang Maha Esa</option>
                </select>
                <input
                  v-else-if="item.value === 'profile_photo'"
                  :id="`rt-change-value-${item.value}`"
                  class="form-control"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                  @change="selectProfilePhoto"
                />
                <input
                  v-else
                  :id="`rt-change-value-${item.value}`"
                  v-model="formValues[item.value]"
                  class="form-control"
                  type="text"
                  maxlength="1000"
                  :placeholder="item.value === 'occupation' ? 'Contoh: Pelajar/Mahasiswa' : item.value === 'education_title' ? 'Tuliskan gelar sesuai dokumen' : item.value === 'education' ? 'Tuliskan pendidikan terakhir' : 'Tuliskan nilai sesuai dokumen'"
                  required
                />
                <small v-if="item.value === 'profile_photo'" class="form-hint">Foto akan diteruskan ke RT bersama pengajuan ini.</small>
                <small v-else class="form-hint">Pastikan nilai sesuai dokumen pendukung.</small>
              </div>
            </div>
            <button class="btn btn-brand w-100 mt-3" type="submit" :disabled="!canUseDataChangeForm || isSubmittingChanges">
              {{ isSubmittingChanges ? 'Mengirim...' : 'Ajukan semua perubahan' }}
            </button>
          </fieldset>
        </form>
        <p class="local-note mt-3">
          <i class="bi bi-info-circle" aria-hidden="true"></i>
          <span>Nilai yang disetujui RT menjadi data aplikasi. Perubahan data identitas resmi tetap mengikuti prosedur Dukcapil.</span>
        </p>
      </details>

      <p v-if="feedback" class="local-result mt-3" role="status" aria-live="polite">{{ feedback }}</p>
    </section>

    <button
      class="btn btn-deactivate w-100"
      type="button"
      :disabled="isSubmittingChanges || isDeactivating"
      @click="openDeactivateDialog"
    >
      <i class="bi bi-person-x" aria-hidden="true"></i> Nonaktifkan akun
    </button>
    <p class="local-note">
      <i class="bi bi-info-circle" aria-hidden="true"></i>
      <span>Penonaktifan mematikan akses perangkat RT di database pusat, tanpa menghapus ID perangkat.</span>
    </p>
  </div>

  <dialog
    ref="deactivateDialog"
    class="account-dialog"
    aria-labelledby="deactivate-title"
    aria-describedby="deactivate-description"
    @cancel="deactivateError = ''"
    @keydown="handleDeactivateKeydown"
  >
    <div class="account-dialog-body">
      <h2 id="deactivate-title">Nonaktifkan akun RT?</h2>
      <p id="deactivate-description">
        Status perangkat pada database pusat akan dinonaktifkan dan sesi aplikasi diakhiri.
        Data perangkat tidak dihapus, sehingga ID yang sama tetap dapat ditampilkan kembali.
      </p>
      <p v-if="deactivateError" class="alert alert-danger py-2" role="alert">{{ deactivateError }}</p>
      <div class="action-pair">
        <button type="button" class="btn btn-outline-brand" :disabled="isDeactivating" @click="closeDeactivateDialog">Batal</button>
        <button type="button" class="btn btn-deactivate" :disabled="isDeactivating" @click="deactivateAccount">
          {{ isDeactivating ? 'Menonaktifkan...' : 'Nonaktifkan akun' }}
        </button>
      </div>
    </div>
  </dialog>
</template>
