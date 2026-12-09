<script setup>
import { computed, onMounted, ref } from 'vue'
import { rtApi } from '../api/client'
import { rtSession } from '../auth/session'

const filter = ref('Semua')
const notifications = ref([])
const feedback = ref('')
const loadError = ref('')
const isLoading = ref(true)
const isMarkingRead = ref(false)
const unreadCount = computed(() => notifications.value.filter((item) => !item.read).length)
const visibleNotifications = computed(() => filter.value === 'Semua'
  ? notifications.value
  : notifications.value.filter((notification) => notification.type === filter.value))

onMounted(async () => {
  try {
    notifications.value = (await rtApi.notifications(rtSession.value.access_token)).map((item) => ({
      ...item,
      type: item.type === 'letter' ? 'Surat' : item.type === 'registration' ? 'Pendaftaran' : item.type === 'reminder' ? 'Pengingat' : 'Sistem',
      icon: item.type === 'letter' ? 'bi-file-earmark-check' : item.type === 'registration' ? 'bi-person-plus' : 'bi-bell',
      date: item.created_at,
      read: Boolean(item.read_at),
    }))
  } catch (error) {
    loadError.value = error.message
  } finally {
    isLoading.value = false
  }
})

async function markRead() {
  isMarkingRead.value = true
  feedback.value = ''
  try {
    await rtApi.markNotificationsRead(rtSession.value.access_token)
    notifications.value.forEach((item) => { item.read = true })
    feedback.value = 'Semua notifikasi ditandai sudah dibaca.'
  } catch (error) {
    feedback.value = error.message
  } finally {
    isMarkingRead.value = false
  }
}
</script>

<template>
  <div class="page-stack">
    <div class="filter-tabs">
      <button v-for="item in ['Semua', 'Surat', 'Pendaftaran', 'Pengingat', 'Sistem']" :key="item" type="button" :class="{ selected: filter === item }" @click="filter = item">{{ item }}</button>
    </div>
    <button v-if="unreadCount" class="text-action text-action-button" type="button" :disabled="isMarkingRead" @click="markRead">
      {{ isMarkingRead ? 'Memperbarui...' : 'Tandai dibaca' }}
    </button>
    <p v-if="isLoading" class="empty-state" role="status">Memuat notifikasi RT...</p>
    <p v-else-if="loadError" class="local-result" role="alert">{{ loadError }}</p>
    <article v-for="notification in visibleNotifications" :key="notification.id" class="notification-row" :class="{ 'notification-read': notification.read }">
      <span class="round-icon red-icon"><i class="bi" :class="notification.icon"></i></span>
      <span class="person-copy"><strong>{{ notification.title }}</strong><small>{{ notification.detail }}</small><small>{{ notification.date }}</small></span>
      <span class="status-pill" :class="notification.read ? 'status-green' : 'status-amber'">{{ notification.read ? 'Dibaca' : 'Baru' }}</span>
    </article>
    <p v-if="!isLoading && !loadError && visibleNotifications.length === 0" class="empty-state">Belum ada notifikasi pada kategori ini.</p>
    <p v-if="feedback" class="local-result" role="status">{{ feedback }}</p>
    <p class="local-note"><i class="bi bi-info-circle"></i> Notifikasi RT diterbitkan oleh API saat warga mengirim permohonan.</p>
  </div>
</template>
