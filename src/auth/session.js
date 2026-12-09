import { ref } from 'vue'

const SESSION_STORAGE_KEY = 'rt-api-session'

function readStoredSession() {
  try {
    const stored = window.localStorage.getItem(SESSION_STORAGE_KEY)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

export const rtSession = ref(readStoredSession())

export function startRtSession(session) {
  rtSession.value = session
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    rtSession.value = null
    throw new Error('Sesi RT tidak dapat disimpan di perangkat.')
  }
}

export function endRtSession() {
  rtSession.value = null
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    throw new Error('Sesi RT tidak dapat dihapus dari perangkat.')
  }
}
