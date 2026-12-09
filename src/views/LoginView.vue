<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Capacitor } from '@capacitor/core'
import { Device } from '@capacitor/device'
import { rtApi } from '../api/client'
import { startRtSession } from '../auth/session'

const route = useRoute()
const router = useRouter()
const deviceCode = ref('')
const isDeviceCodeVisible = ref(false)
const statusTitle = ref('Membaca identitas perangkat')
const statusMessage = ref('ID perangkat Android sedang diperiksa.')
const feedback = ref('')
const feedbackType = ref('success')
const isChecking = ref(false)
const isDemoSubmitting = ref(false)

function logInAsDemo() {
  isDemoSubmitting.value = true
  feedback.value = ''
  try {
    startRtSession({
      access_token: 'demo-rt-token',
      token_type: 'Bearer',
      expires_at: '2099-12-31T23:59:59Z',
      rt_id: 'rt-demo',
    })
    router.replace('/rt/home')
  } finally {
    isDemoSubmitting.value = false
  }
}

const whatsappUrl = computed(() => {
  if (!deviceCode.value) return ''

  const message = `Permintaan pendaftaran perangkat aplikasi RT.\nID perangkat Android: ${deviceCode.value}`
  return `https://wa.me/?text=${encodeURIComponent(message)}`
})

onMounted(async () => {
  await loadDeviceIdentifier()
  if (route.query.resident_logout === 'failed') {
    feedbackType.value = 'warning'
    feedback.value = 'Sesi Warga di API belum dapat diakhiri. Token mungkin tetap berlaku sampai kedaluwarsa.'
  }
})

async function loadDeviceIdentifier() {
  if (Capacitor.getPlatform() !== 'android') {
    statusTitle.value = 'Gunakan aplikasi Android'
    statusMessage.value = 'ID perangkat asli hanya tersedia dari aplikasi RT di Android.'
    feedbackType.value = 'warning'
    feedback.value = 'Masuk demo pengembang tetap tersedia di browser.'
    return
  }

  try {
    const { identifier } = await Device.getId()
    if (!/^[a-f0-9]{16}$/i.test(identifier)) {
      throw new Error('Android tidak mengembalikan ID perangkat dengan format yang dikenali.')
    }

    deviceCode.value = identifier.toLowerCase()
    if (route.query.deactivated === '1') {
      statusTitle.value = 'Perangkat dinonaktifkan'
      statusMessage.value = 'ID perangkat tetap sama. Hubungi admin RT jika akses perlu diaktifkan kembali.'
    } else {
      statusTitle.value = 'ID perangkat siap'
      statusMessage.value = 'Tampilkan ID ini dan kirim ke admin RT untuk didaftarkan.'
    }
  } catch (error) {
    statusTitle.value = 'ID perangkat tidak tersedia'
    statusMessage.value = error.message
    feedbackType.value = 'warning'
  }
}

async function copyDeviceCode() {
  if (!deviceCode.value) return

  try {
    await navigator.clipboard.writeText(deviceCode.value)
    feedback.value = 'Kode perangkat berhasil disalin.'
    feedbackType.value = 'success'
  } catch {
    feedback.value = 'Penyalinan otomatis tidak tersedia. Tekan lama kode untuk menyalinnya secara manual.'
    feedbackType.value = 'warning'
  }
}

async function checkRegistration() {
  if (!deviceCode.value || isChecking.value) return

  isChecking.value = true
  feedback.value = ''
  try {
    await rtApi.registerDevice(deviceCode.value)
    const device = await rtApi.deviceStatus(deviceCode.value)
    if (device.status === 'approved') {
      statusTitle.value = 'Perangkat disetujui'
      statusMessage.value = 'Membuka aplikasi RT...'
      const session = await rtApi.login(deviceCode.value)
      startRtSession(session)
      await router.replace('/rt/home')
      return
    }

    if (device.status === 'inactive') {
      statusTitle.value = 'Perangkat dinonaktifkan'
      statusMessage.value = 'ID perangkat tetap tersimpan di API. Hubungi admin RT jika akses perlu diaktifkan kembali.'
    } else {
      statusTitle.value = device.status === 'rejected' ? 'Pendaftaran perangkat ditolak' : 'Menunggu persetujuan admin'
      statusMessage.value = device.review_note || 'Akses aplikasi RT akan aktif setelah admin menyetujui perangkat ini.'
    }
  } catch (error) {
    statusTitle.value = 'Status belum dapat diperiksa'
    statusMessage.value = error.message
  } finally {
    isChecking.value = false
  }
}
</script>

<template>
  <main class="login-screen">
    <div class="login-content">
      <header class="login-brand">
        <div class="brand-mark"><i class="bi bi-house-heart-fill" aria-hidden="true"></i></div>
        <div class="login-brand-copy">
          <strong>Aplikasi RT</strong>
          <span>Portal pengurus RT</span>
        </div>
      </header>

      <section class="card login-panel" aria-labelledby="login-title">
        <div class="card-body">
          <div class="login-heading">
            <h1 id="login-title">Aktivasi perangkat</h1>
            <p class="muted-copy">Daftarkan perangkat satu kali untuk membuka aplikasi RT.</p>
          </div>

          <div class="status-banner warning-banner" role="status" aria-live="polite">
            <i class="bi bi-info-circle" aria-hidden="true"></i>
            <span>
              <strong>{{ statusTitle }}</strong>
              <small>{{ statusMessage }}</small>
            </span>
          </div>

          <div class="device-code-block mt-3">
            <span class="form-label">ID perangkat Android</span>
            <code>{{ deviceCode ? (isDeviceCodeVisible ? deviceCode : '••••••••••••••••') : (Capacitor.getPlatform() === 'android' ? 'Memuat ID perangkat...' : 'Tersedia di aplikasi Android') }}</code>
            <button
              class="btn btn-outline-brand device-code-toggle"
              type="button"
              :disabled="!deviceCode"
              :aria-pressed="isDeviceCodeVisible"
              :aria-label="isDeviceCodeVisible ? 'Sembunyikan ID perangkat' : 'Tampilkan ID perangkat'"
              @click="isDeviceCodeVisible = !isDeviceCodeVisible"
            >
              <i :class="isDeviceCodeVisible ? 'bi bi-eye-slash' : 'bi bi-eye'" aria-hidden="true"></i>
              {{ isDeviceCodeVisible ? 'Sembunyikan ID' : 'Tampilkan ID' }}
            </button>
          </div>

          <div class="device-actions mt-3">
            <button class="btn btn-outline-brand" type="button" :disabled="!deviceCode" @click="copyDeviceCode">
              <i class="bi bi-copy" aria-hidden="true"></i>
              Salin ID
            </button>
            <a
              v-if="deviceCode"
              class="btn btn-outline-brand"
              :href="whatsappUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              <i class="bi bi-whatsapp" aria-hidden="true"></i>
              Kirim via WhatsApp
            </a>
            <button v-else class="btn btn-outline-brand" type="button" disabled>
              <i class="bi bi-whatsapp" aria-hidden="true"></i>
              Kirim via WhatsApp
            </button>
            <button
              class="btn btn-brand device-action-check"
              type="button"
              :disabled="!deviceCode || isChecking"
              @click="checkRegistration"
            >
              <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
              {{ isChecking ? 'Memeriksa status...' : 'Periksa status pendaftaran' }}
            </button>
          </div>

          <p v-if="feedback" class="local-result mt-3 mb-0" :class="{ 'device-feedback-warning': feedbackType === 'warning' }" role="status" aria-live="polite">
            {{ feedback }}
          </p>

          <div class="activation-help">
            <strong>Langkah aktivasi</strong>
            <ol class="activation-steps mb-0">
              <li>Kirim ID ini ke admin RT untuk didaftarkan.</li>
              <li>Setelah itu, periksa status pendaftaran di sini.</li>
            </ol>
          </div>

          <section class="device-demo-entry" aria-label="Akses pengembangan">
            <span>Akses pengembangan</span>
            <button
              class="btn btn-outline-brand"
              type="button"
              :disabled="isDemoSubmitting"
              @click="logInAsDemo"
            >
              {{ isDemoSubmitting ? 'Menyiapkan demo...' : 'Masuk demo pengembang' }}
            </button>
          </section>
        </div>
      </section>

      <p class="local-note login-note">
        ID berasal dari Android, bukan IMEI, dan tetap sama saat ditampilkan ulang. ID dapat berubah setelah reset pabrik, perubahan profil, atau penggunaan kunci tanda tangan aplikasi yang berbeda.
      </p>
    </div>
  </main>
</template>
