import { Capacitor } from '@capacitor/core'

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
const fallbackBaseUrl = Capacitor.isNativePlatform()
  ? 'http://10.0.2.2:8000'
  : 'http://localhost:8000'
const baseUrl = (configuredBaseUrl || fallbackBaseUrl).replace(/\/+$/, '')

const demoRtLetters = [
  { id: 'SKD-DEMO-1', service_code: 'domicile', purpose: 'Keperluan administrasi demo', nik: '3200000000000001', status: 'pending', submitted_at: '2026-11-24 08:00:00', profile: { full_name: 'Pengguna Demo' } },
]
const demoRtChanges = []
let demoDataChangePeriod = {
  status: 'not_configured',
  starts_at: null,
  ends_at: null,
}
const demoRtBills = [
  { id: 'demo-bill-1', name: 'Iuran Kebersihan', amount: 50000, unit: 'Per KK', period: 'Periode demo', due_date: 'Contoh jatuh tempo', status: 'unpaid' },
  { id: 'demo-bill-2', name: 'Iuran Keamanan', amount: 25000, unit: 'Per Individu', period: 'Periode demo', due_date: 'Contoh jatuh tempo', status: 'unpaid' },
]
const demoRtChangePhotos = new Map()

function demoRtResponse(path, method, body) {
  if (path === 'rt/profile') return { rt_id: 'rt-demo' }
  if (path === 'rt/registrations') return []
  if (path === 'rt/data-change-period' || path === 'resident/data-change-period') {
    if (method === 'POST') {
      demoDataChangePeriod = { ...body, status: 'scheduled' }
    }
    if (demoDataChangePeriod.starts_at && demoDataChangePeriod.ends_at) {
      const now = Date.now()
      const start = Date.parse(`${demoDataChangePeriod.starts_at.replace(' ', 'T')}Z`)
      const end = Date.parse(`${demoDataChangePeriod.ends_at.replace(' ', 'T')}Z`)
      demoDataChangePeriod.status = now < start ? 'scheduled' : now <= end ? 'open' : 'closed'
    }
    return demoDataChangePeriod
  }
  if (path === 'resident/data-changes' && method === 'POST') {
    const changes = body instanceof FormData ? JSON.parse(body.get('changes') || '[]') : body?.changes
    if (!Array.isArray(changes) || changes.length === 0) {
      throw new Error('Pilih minimal satu data yang ingin diperbarui.')
    }

    const batchId = `demo-data-change-${demoRtChanges.length + 1}`
    const submittedAt = new Date().toISOString().slice(0, 19).replace('T', ' ')
    const photo = body instanceof FormData ? body.get('photo') : null
    const submittedChanges = changes.map((change, index) => {
      const item = {
        id: `${batchId}-${index + 1}`,
        batch_id: batchId,
        nik: '3200000000000001',
        field_key: change.field_key,
        requested_value: change.field_key === 'profile_photo' ? 'Foto profil baru' : String(change.value || ''),
        status: 'pending',
        review_note: '',
        submitted_at: submittedAt,
        profile: { full_name: 'Pengguna Demo' },
      }
      if (item.field_key === 'profile_photo' && typeof File !== 'undefined' && photo instanceof File) {
        demoRtChangePhotos.set(item.id, photo)
      }
      return item
    })
    demoRtChanges.unshift(...submittedChanges)
    return { changes: submittedChanges }
  }
  if (path === 'rt/letters') {
    if (method === 'POST') return { provider_ready: false }
    return demoRtLetters
  }
  if (path.startsWith('rt/letters/') && path.endsWith('/decision')) {
    const id = path.split('/')[1]
    const row = demoRtLetters.find((item) => item.id === id)
    if (row) row.status = body.status
    return row
  }
  if (path === 'rt/data-changes') return demoRtChanges
  if (path.startsWith('rt/data-change-batches/') && path.endsWith('/decision')) {
    const batchId = path.split('/')[2]
    const batch = demoRtChanges.filter((change) => (change.batch_id || change.id) === batchId)
    for (const change of batch) {
      change.status = body.status
      change.review_note = body.note
    }
    return batch
  }
  if (path === 'rt/bills') {
    if (method === 'POST') {
      const row = { id: `demo-bill-${demoRtBills.length + 1}`, ...body, status: 'unpaid' }
      demoRtBills.push(row)
      return row
    }
    return demoRtBills
  }
  if (path === 'rt/notifications') return []
  if (path === 'rt/notifications/read') return { read: true }
  if (path === 'auth/logout') return { logged_out: true }
  if (path === 'rt/device/deactivate') return { status: 'inactive' }
  return []
}

async function apiPhoto(path, token) {
  if (token === 'demo-rt-token') {
    const match = path.match(/^rt\/data-changes\/([^/]+)\/photo$/)
    const photo = match ? demoRtChangePhotos.get(decodeURIComponent(match[1])) : null
    if (!photo) throw new Error('Foto demo belum tersedia.')
    return URL.createObjectURL(photo)
  }

  let response
  try {
    response = await fetch(`${baseUrl}/api/v1/${path.replace(/^\/+/, '')}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch {
    throw new Error(`API tidak dapat dihubungi di ${baseUrl}. Periksa alamat API dan koneksi jaringan.`)
  }
  if (!response.ok) {
    let payload
    try {
      payload = await response.json()
    } catch {
      throw new Error(`Foto gagal dimuat (HTTP ${response.status}).`)
    }
    throw new Error(payload.error?.message || `Foto gagal dimuat (HTTP ${response.status}).`)
  }
  return URL.createObjectURL(await response.blob())
}

export async function apiRequest(path, { method = 'GET', token, body, headers = {} } = {}) {
  if (token === 'demo-rt-token') {
    return demoRtResponse(path, method, body)
  }
  const requestHeaders = { ...headers }
  if (token) requestHeaders.Authorization = `Bearer ${token}`
  if (body && !(body instanceof FormData)) requestHeaders['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${baseUrl}/api/v1/${path.replace(/^\/+/, '')}`, {
      method,
      headers: requestHeaders,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error(`API tidak dapat dihubungi di ${baseUrl}. Periksa alamat API dan koneksi jaringan.`)
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error(`API mengembalikan respons yang tidak dapat dibaca (HTTP ${response.status}).`)
  }

  if (!response.ok || payload.success !== true) {
    const error = new Error(payload.error?.message || `Permintaan API gagal (HTTP ${response.status}).`)
    error.code = payload.error?.code || 'api_request_failed'
    error.status = response.status
    throw error
  }
  return payload.data
}

export const rtApi = {
  registerDevice(deviceCode) {
    return apiRequest('rt/devices', { method: 'POST', body: { device_code: deviceCode } })
  },
  deviceStatus(deviceCode) {
    return apiRequest(`rt/devices/status?device_code=${encodeURIComponent(deviceCode)}`)
  },
  login(deviceCode) {
    return apiRequest('rt/session', { method: 'POST', body: { device_code: deviceCode } })
  },
  profile(token) {
    return apiRequest('rt/profile', { token })
  },
  residentProfile(token) {
    return apiRequest('resident/profile', { token })
  },
  residentProfilePhoto(token) {
    return apiPhoto('resident/profile/photo', token)
  },
  residentDataChangePeriod(token) {
    return apiRequest('resident/data-change-period', { token })
  },
  submitResidentDataChanges(token, changes, photo) {
    let body
    if (photo) {
      body = new FormData()
      body.append('changes', JSON.stringify(changes))
      body.append('photo', photo)
    } else {
      body = { changes }
    }
    return apiRequest('resident/data-changes', { method: 'POST', token, body })
  },
  residentLogout(token) {
    return apiRequest('auth/logout', { method: 'POST', token, body: {} })
  },
  logout(token) {
    return apiRequest('auth/logout', { method: 'POST', token, body: {} })
  },
  deactivateDevice(token) {
    return apiRequest('rt/device/deactivate', { method: 'POST', token, body: {} })
  },
  registrations(token) {
    return apiRequest('rt/registrations', { token })
  },
  registration(token, id) {
    return apiRequest(`rt/registrations/${encodeURIComponent(id)}`, { token })
  },
  registrationPhoto(token, id) {
    return apiPhoto(`rt/registrations/${encodeURIComponent(id)}/photo`, token)
  },
  decideRegistration(token, id, status, note = '') {
    return apiRequest(`rt/registrations/${encodeURIComponent(id)}/decision`, {
      method: 'POST',
      token,
      body: { status, note },
    })
  },
  dataChanges(token) {
    return apiRequest('rt/data-changes', { token })
  },
  dataChangePeriod(token) {
    return apiRequest('rt/data-change-period', { token })
  },
  saveDataChangePeriod(token, startsAt, endsAt) {
    return apiRequest('rt/data-change-period', {
      method: 'POST',
      token,
      body: { starts_at: startsAt, ends_at: endsAt },
    })
  },
  dataChangePhoto(token, id) {
    return apiPhoto(`rt/data-changes/${encodeURIComponent(id)}/photo`, token)
  },
  decideDataChange(token, id, status, note = '') {
    return apiRequest(`rt/data-changes/${encodeURIComponent(id)}/decision`, {
      method: 'POST',
      token,
      body: { status, note },
    })
  },
  decideDataChangeBatch(token, batchId, status, note = '') {
    return apiRequest(`rt/data-change-batches/${encodeURIComponent(batchId)}/decision`, {
      method: 'POST',
      token,
      body: { status, note },
    })
  },
  letters(token) {
    return apiRequest('rt/letters', { token })
  },
  decideLetter(token, id, status, note = '') {
    return apiRequest(`rt/letters/${encodeURIComponent(id)}/decision`, {
      method: 'POST',
      token,
      body: { status, note },
    })
  },
  bills(token) {
    return apiRequest('rt/bills', { token })
  },
  createBill(token, bill) {
    return apiRequest('rt/bills', { method: 'POST', token, body: bill })
  },
  notifications(token) {
    return apiRequest('rt/notifications', { token })
  },
  markNotificationsRead(token) {
    return apiRequest('rt/notifications/read', { method: 'POST', token, body: {} })
  },
}
