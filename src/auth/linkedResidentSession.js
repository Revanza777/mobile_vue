const LINKED_RESIDENT_STORAGE_KEY = 'rt-linked-resident-session'

export function readLinkedResidentSession() {
  try {
    const stored = window.localStorage.getItem(LINKED_RESIDENT_STORAGE_KEY)
    if (!stored) return null

    const session = JSON.parse(stored)
    if (!session?.nik || !session?.accessToken) {
      throw new Error('Data akun Warga tertaut tidak lengkap.')
    }
    return session
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('Data akun Warga tertaut tidak dapat dibaca.')
    }
    throw error
  }
}

export function startLinkedResidentSession(session) {
  try {
    window.localStorage.setItem(LINKED_RESIDENT_STORAGE_KEY, JSON.stringify(session))
  } catch {
    throw new Error('Akun Warga tidak dapat disimpan di perangkat.')
  }
}

export function endLinkedResidentSession() {
  try {
    window.localStorage.removeItem(LINKED_RESIDENT_STORAGE_KEY)
  } catch {
    throw new Error('Akun Warga tertaut tidak dapat dihapus dari perangkat.')
  }
}
