<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { showActivityAlert } from '../stores/activityAlert'

const today = '2027-01-31'
const householdSeeds = [
  ['KK-01', 'Ahmad Fauzi', 'A-01', 3],
  ['KK-02', 'Siti Nurhaliza', 'A-02', 4],
  ['KK-03', 'Budi Santoso', 'A-03', 3],
  ['KK-04', 'Rina Oktaviani', 'A-04', 2],
  ['KK-05', 'Dewi Lestari', 'A-05', 4],
  ['KK-06', 'Agus Setiawan', 'A-06', 5],
  ['KK-07', 'Maya Puspita', 'A-07', 3],
  ['KK-08', 'Hendra Wijaya', 'A-08', 2],
  ['KK-09', 'Lina Marlina', 'A-09', 4],
  ['KK-10', 'Eko Prasetyo', 'A-10', 3],
  ['KK-11', 'Fitri Handayani', 'B-01', 4],
  ['KK-12', 'Dedi Kurniawan', 'B-02', 3],
  ['KK-13', 'Nia Permata', 'B-03', 2],
  ['KK-14', 'Yusuf Maulana', 'B-04', 5],
  ['KK-15', 'Ratna Wulandari', 'B-05', 3],
  ['KK-16', 'Tono Saputra', 'B-06', 4],
  ['KK-17', 'Indah Sari', 'B-07', 2],
  ['KK-18', 'Fajar Nugroho', 'B-08', 3],
  ['KK-19', 'Wati Susanti', 'B-09', 4],
  ['KK-20', 'Rudi Hartono', 'B-10', 3],
].map(([id, name, block, members]) => ({ id, name, block, members }))

const residentSeeds = householdSeeds.flatMap((household) => Array.from(
  { length: household.members },
  (_, index) => ({
    id: `${household.id}-W${String(index + 1).padStart(2, '0')}`,
    familyId: household.id,
    name: index === 0 ? household.name : `Anggota ${index + 1}`,
    block: household.block,
  }),
))

const billSeeds = [
  ['Iuran Kebersihan & Sampah', 15000, 'Per KK', true, '2027-01-15', 'Pengangkutan sampah Januari'],
  ['Iuran Keamanan', 10000, 'Per KK', true, '2027-01-15', 'Operasional ronda malam'],
  ['Perbaikan Lampu Jalan', 20000, 'Per KK', false, '2027-01-20', 'Penggantian lampu gang utama'],
  ['Iuran Kebersihan & Sampah', 15000, 'Per KK', true, '2026-12-15', 'Pengangkutan sampah Desember'],
  ['Iuran Keamanan', 10000, 'Per KK', true, '2026-12-15', 'Operasional ronda malam'],
  ['Perawatan Saluran Air', 12000, 'Per KK', false, '2026-12-20', 'Pembersihan saluran lingkungan'],
  ['Iuran Kebersihan & Sampah', 15000, 'Per KK', true, '2026-11-15', 'Pengangkutan sampah November'],
  ['Iuran Keamanan', 10000, 'Per KK', true, '2026-11-15', 'Operasional ronda malam'],
  ['Perbaikan Gerbang RT', 25000, 'Per KK', false, '2026-11-20', 'Perbaikan engsel gerbang'],
  ['Iuran Kebersihan & Sampah', 15000, 'Per KK', true, '2026-10-15', 'Pengangkutan sampah Oktober'],
  ['Iuran Keamanan', 10000, 'Per KK', true, '2026-10-15', 'Operasional ronda malam'],
  ['Dana Kegiatan Warga', 10000, 'Per Individu', false, '2026-10-20', 'Konsumsi kerja bakti'],
  ['Iuran Kebersihan & Sampah', 15000, 'Per KK', true, '2026-09-15', 'Pengangkutan sampah September'],
  ['Iuran Keamanan', 10000, 'Per KK', true, '2026-09-15', 'Operasional ronda malam'],
  ['Perawatan Pos Ronda', 18000, 'Per KK', false, '2026-08-20', 'Perbaikan atap pos ronda'],
  ['Iuran Kebersihan & Sampah', 15000, 'Per KK', true, '2026-08-15', 'Pengangkutan sampah Agustus'],
  ['Iuran Keamanan', 10000, 'Per KK', true, '2026-07-15', 'Operasional ronda malam'],
  ['Dana Kegiatan Warga', 10000, 'Per Individu', false, '2026-06-20', 'Konsumsi pertemuan warga'],
  ['Iuran Kebersihan & Sampah', 15000, 'Per KK', true, '2026-05-15', 'Pengangkutan sampah Mei'],
  ['Perbaikan Saluran Air', 22000, 'Per KK', false, '2026-04-20', 'Perbaikan saluran lingkungan'],
]

const daftarTagihan = ref(billSeeds.map(([name, amount, unit, recurring, dueDate, note], index) => {
  const payments = unit === 'Per Individu'
    ? residentSeeds.map((resident, residentIndex) => ({
      residentId: resident.id,
      familyId: resident.familyId,
      paid: (residentIndex + index) % 4 !== 0,
    }))
    : householdSeeds.map((household, householdIndex) => ({
      familyId: household.id,
      paid: householdIndex >= 17 || (householdIndex + index) % 4 !== 0,
    }))
  return {
    id: `TAG-${String(index + 1).padStart(3, '0')}`,
    name,
    amount,
    unit,
    frequency: recurring ? 'Rutin Bulanan' : 'Sekali Bayar',
    recurring,
    dueDate,
    note,
    totalCount: payments.length,
    paidCount: payments.filter((payment) => payment.paid).length,
    target: 'all',
    payments,
  }
}))
const bills = daftarTagihan

const masterRutin = ref([
  {
    id: 'RUTIN-001',
    name: 'Iuran Kebersihan & Sampah',
    amount: 15000,
    unit: 'Per KK',
    frequency: 'Rutin Bulanan',
    dueDay: 15,
    target: 'all',
    selectedResidents: [],
    note: 'Pengangkutan sampah',
    lastIssuedPeriod: '2027-01',
  },
  {
    id: 'RUTIN-002',
    name: 'Iuran Keamanan',
    amount: 10000,
    unit: 'Per KK',
    frequency: 'Rutin Bulanan',
    dueDay: 15,
    target: 'all',
    selectedResidents: [],
    note: 'Operasional ronda malam',
    lastIssuedPeriod: '2027-01',
  },
])

const transactionSeeds = [
  ['Iuran Kebersihan & Sampah', 'income', 3000000, 'Warga Blok A', '2027-01-31'],
  ['Iuran Keamanan', 'income', 2500000, 'Warga Blok B', '2027-01-30'],
  ['Iuran Kebersihan & Sampah', 'income', 2250000, 'Warga Blok A', '2027-01-29'],
  ['Iuran Keamanan', 'income', 1750000, 'Warga Blok B', '2027-01-28'],
  ['Iuran Kebersihan & Sampah', 'income', 1500000, 'Warga Blok A', '2027-01-27'],
  ['Iuran Keamanan', 'income', 1400000, 'Warga Blok B', '2027-01-26'],
  ['Iuran Kebersihan & Sampah', 'income', 1250000, 'Warga Blok A', '2027-01-25'],
  ['Iuran Keamanan', 'income', 1000000, 'Warga Blok B', '2027-01-24'],
  ['Iuran Kebersihan & Sampah', 'income', 800000, 'Warga Blok A', '2027-01-23'],
  ['Iuran Keamanan', 'income', 700000, 'Warga Blok B', '2027-01-22'],
  ['Pembelian lampu jalan', 'expense', 750000, 'Bukti belanja tersimpan', '2027-01-21'],
  ['Perawatan pos ronda', 'expense', 450000, 'Pembelian bahan perbaikan', '2027-01-20'],
  ['Perlengkapan kebersihan', 'expense', 500000, 'Sapu dan kantong sampah', '2027-01-19'],
  ['Konsumsi kerja bakti', 'expense', 350000, 'Kerja bakti lingkungan', '2027-01-18'],
  ['Perbaikan saluran air', 'expense', 300000, 'Upah dan perlengkapan', '2027-01-17'],
  ['Penggantian kunci gerbang', 'expense', 400000, 'Kunci gerbang utama', '2027-01-16'],
  ['Baterai lampu darurat', 'expense', 250000, 'Perlengkapan pos ronda', '2027-01-15'],
  ['Perlengkapan ronda malam', 'expense', 300000, 'Senter dan rompi', '2027-01-14'],
  ['Perawatan taman RT', 'expense', 200000, 'Tanaman dan media tanam', '2027-01-13'],
  ['Air minum pertemuan warga', 'expense', 200000, 'Pertemuan pengurus', '2027-01-12'],
]

const transactions = ref(transactionSeeds.map(([title, kind, amount, note, date], index) => ({
  id: `MUT-${String(index + 1).padStart(3, '0')}`,
  title,
  kind,
  amount,
  note,
  date,
  unit: kind === 'income' ? 'Per KK' : 'Pengeluaran',
})))

const activeTab = ref('bills')
const compactBalance = ref(false)
const billSearch = ref('')
const householdSearch = ref('')
const householdFilter = ref('Semua')
const transactionSearch = ref('')
const transactionFilter = ref('Semua')
const pages = reactive({ bills: 1, households: 1, transactions: 1 })
const isLoading = ref(true)
const invoiceError = ref('')
const billManagementError = ref('')
const expenseError = ref('')
const panel = ref('')
const modal = ref('')
const fabOpen = ref(false)
const editingBillId = ref('')
const selectedBillId = ref('')
const selectedHouseholdId = ref('')
const selectedTransactionId = ref('')
const selectedPayer = ref(null)
const pendingPayment = ref(null)
const familyBillSelection = ref([])
const payerSearch = ref('')
const payerFilter = ref('Semua')
const activeRoutineIndex = ref(0)
const editingRoutineId = ref('')
const selectedRoutineId = ref('')
const routineReviewId = ref('')
const routineFormError = ref('')
const residentPickerOwner = ref('')
const residentSearch = ref('')

const invoice = reactive({
  name: '',
  unit: 'Per KK',
  frequency: 'Sekali Bayar',
  amount: '',
  dueDate: '2027-01-31',
  target: 'all',
  selectedResidents: [],
  note: '',
})
const routineForm = reactive({
  name: '',
  amount: '',
  unit: 'Per KK',
  frequency: '',
  dueDay: null,
  target: 'all',
  selectedResidents: [],
  note: '',
})
const expense = reactive({ title: '', amount: '', note: '' })

const currency = (amount) => `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`
const dateLabel = (value) => new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
}).format(new Date(`${value}T12:00:00`))

function dateToISO(date) {
  return date.toISOString().slice(0, 10)
}

function routinePeriod(routine) {
  const currentDate = new Date(`${today}T00:00:00Z`)
  if (routine.frequency === 'Rutin Mingguan') {
    const weekStart = new Date(currentDate)
    weekStart.setUTCDate(currentDate.getUTCDate() - ((currentDate.getUTCDay() + 6) % 7))
    const dueDate = new Date(weekStart)
    dueDate.setUTCDate(weekStart.getUTCDate() + ((Number(routine.dueDay) + 6) % 7))
    const weekEnd = new Date(weekStart)
    weekEnd.setUTCDate(weekStart.getUTCDate() + 6)
    const label = `${dateLabel(dateToISO(weekStart))} - ${dateLabel(dateToISO(weekEnd))}`
    return {
      key: `mingguan-${dateToISO(weekStart)}`,
      dueDate: dateToISO(dueDate),
      label: `Minggu ${label}`,
    }
  }

  const year = currentDate.getUTCFullYear()
  const month = currentDate.getUTCMonth()
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const dueDate = new Date(Date.UTC(year, month, Math.min(Number(routine.dueDay), lastDay)))
  const periodLabel = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(currentDate)
  return {
    key: `${year}-${String(month + 1).padStart(2, '0')}`,
    dueDate: dateToISO(dueDate),
    label: periodLabel,
  }
}

function targetCount(unit, target = 'all', selectedResidents = []) {
  if (unit === 'Per KK') return householdSeeds.length
  return target === 'selected'
    ? selectedResidents.length
    : residentSeeds.length
}

function targetPayments(unit, target = 'all', selectedResidents = []) {
  if (unit === 'Per KK') {
    return householdSeeds.map((household) => ({ familyId: household.id, paid: false }))
  }
  const recipients = target === 'selected'
    ? residentSeeds.filter((resident) => selectedResidents.includes(resident.id))
    : residentSeeds
  return recipients.map((resident) => ({
    residentId: resident.id,
    familyId: resident.familyId,
    paid: false,
  }))
}

function billSettlement(bill) {
  const paidCount = bill.payments.filter((payment) => payment.paid).length
  const totalCount = bill.payments.length
  const targetAmount = bill.amount * totalCount
  const collectedAmount = bill.amount * paidCount
  const isFullyPaid = totalCount > 0 && paidCount === totalCount

  return {
    paidCount,
    totalCount,
    targetAmount,
    collectedAmount,
    outstandingAmount: targetAmount - collectedAmount,
    isFullyPaid,
    isOverdue: !isFullyPaid && bill.dueDate < today,
  }
}

function searchTokens(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('id-ID')
    .match(/\d+(?:[.,]\d+)*|[\p{L}]+/gu) || []
}

function normalizeSearchToken(token) {
  if (!/^\d/.test(token)) return token
  return token.replace(/[.,]/g, '').replace(/^0+(?=\d)/, '')
}

function searchRows(items, query, getFields) {
  const queryTokens = searchTokens(query).map(normalizeSearchToken)
  if (!queryTokens.length) return items

  return items
    .map((item, index) => {
      const fieldTokens = getFields(item)
        .map(searchTokens)
        .map((tokens) => tokens.map(normalizeSearchToken))
      const matchesAllTerms = queryTokens.every((term) => (
        fieldTokens.some((tokens) => tokens.includes(term))
      ))
      if (!matchesAllTerms) return null

      const matchesPhrase = fieldTokens.some((tokens) => tokens.some((_, start) => (
        queryTokens.every((term, offset) => tokens[start + offset] === term)
      )))
      return { item, index, rank: matchesPhrase ? 0 : 1 }
    })
    .filter(Boolean)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ item }) => item)
}

const incomeTotal = computed(() => transactions.value
  .filter((item) => item.kind === 'income')
  .reduce((sum, item) => sum + item.amount, 0))
const expenseTotal = computed(() => transactions.value
  .filter((item) => item.kind === 'expense')
  .reduce((sum, item) => sum + item.amount, 0))
const cashBalance = computed(() => incomeTotal.value - expenseTotal.value)
const unpaidTotal = computed(() => bills.value.reduce(
  (sum, bill) => sum + billSettlement(bill).outstandingAmount,
  0,
))
const currentBill = computed(() => bills.value.find((bill) => bill.id === selectedBillId.value))
const selectedRoutine = computed(() => masterRutin.value.find(
  (routine) => routine.id === selectedRoutineId.value,
))
const routinesReady = computed(() => masterRutin.value.filter((routine) => (
  routine.lastIssuedPeriod !== routinePeriod(routine).key
)))
const activeRoutine = computed(() => routinesReady.value[activeRoutineIndex.value] || null)
const activeRoutinePeriod = computed(() => (
  activeRoutine.value ? routinePeriod(activeRoutine.value) : null
))
const routineTargetTotal = computed(() => (
  targetCount(routineForm.unit, routineForm.target, routineForm.selectedResidents)
    * (parseAmount(routineForm.amount) || 0)
))
const invoiceTargetTotal = computed(() => (
  targetCount(invoice.unit, invoice.target, invoice.selectedResidents)
    * (parseAmount(invoice.amount) || 0)
))
const selectedInvoiceResidents = computed(() => residentSeeds.filter((resident) => (
  invoice.selectedResidents.includes(resident.id)
)))
const selectedRoutineResidents = computed(() => residentSeeds.filter((resident) => (
  routineForm.selectedResidents.includes(resident.id)
)))
const selectedPickerResidents = computed(() => (
  residentPickerOwner.value === 'routine'
    ? selectedRoutineResidents.value
    : selectedInvoiceResidents.value
))
const pickerTargetTotal = computed(() => {
  const amount = residentPickerOwner.value === 'routine'
    ? parseAmount(routineForm.amount) || 0
    : parseAmount(invoice.amount) || 0
  return amount * selectedPickerResidents.value.length
})
const pickerResidents = computed(() => {
  const query = residentSearch.value.trim().toLocaleLowerCase('id-ID')
  return residentSeeds.filter((resident) => (
    !query || `${resident.name} ${resident.id} ${resident.familyId} ${resident.block}`
      .toLocaleLowerCase('id-ID')
      .includes(query)
  ))
})
const currentBillSettlement = computed(() => (
  currentBill.value ? billSettlement(currentBill.value) : null
))
const currentBillHasPayments = computed(() => Boolean(currentBillSettlement.value?.paidCount > 0))
const currentHousehold = computed(() => householdRows.value.find(
  (household) => household.id === selectedHouseholdId.value,
))
const currentTransaction = computed(() => transactions.value.find(
  (item) => item.id === selectedTransactionId.value,
))

const billRows = computed(() => searchRows(
  bills.value,
  billSearch.value,
  (bill) => [
    bill.name,
    bill.note,
    bill.unit,
    bill.recurring ? 'Rutin' : '',
    dateLabel(bill.dueDate),
    currency(bill.amount),
  ],
))

const householdRows = computed(() => householdSeeds.map((household) => {
  const unpaidBills = bills.value.filter((bill) => householdBillAmount(bill, household) > 0)
  return {
    ...household,
    unpaidBills,
    unpaidTotal: unpaidBills.reduce((sum, bill) => sum + householdBillAmount(bill, household), 0),
  }
}))

const filteredHouseholds = computed(() => searchRows(
  householdRows.value.filter((household) => (
    householdFilter.value === 'Semua'
    || (householdFilter.value === 'Ada Tunggakan' && household.unpaidBills.length > 0)
    || (householdFilter.value === 'Lunas Semua' && household.unpaidBills.length === 0)
  )),
  householdSearch.value,
  (household) => [
    household.name,
    household.id,
    household.block,
    ...household.unpaidBills.flatMap((bill) => [bill.name, bill.note]),
    currency(household.unpaidTotal),
  ],
))

const transactionRows = computed(() => {
  const filteredTransactions = transactions.value
    .filter((item) => {
      return transactionFilter.value === 'Semua'
        || (transactionFilter.value === 'Uang Masuk' && item.kind === 'income')
        || (transactionFilter.value === 'Pengeluaran' && item.kind === 'expense')
    })
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
  return searchRows(
    filteredTransactions,
    transactionSearch.value,
    (item) => [
      item.title,
      item.note,
      item.unit,
      item.kind === 'income' ? 'Uang Masuk' : 'Pengeluaran',
      dateLabel(item.date),
      item.date,
      currency(item.amount),
    ],
  )
})

const billPayers = computed(() => {
  if (!currentBill.value) return []
  const query = payerSearch.value.trim().toLocaleLowerCase('id-ID')
  const isPerIndividual = currentBill.value.unit === 'Per Individu'
  const recipients = isPerIndividual ? residentSeeds : householdSeeds
  return recipients
    .map((recipient) => {
      const payment = currentBill.value.payments.find((item) => (
        isPerIndividual ? item.residentId === recipient.id : item.familyId === recipient.id
      ))
      return payment ? { ...recipient, paid: payment.paid } : null
    })
    .filter(Boolean)
    .filter((recipient) => {
      const matchesText = !query || `${recipient.name} ${recipient.id} ${recipient.familyId || ''} ${recipient.block}`
        .toLocaleLowerCase('id-ID')
        .includes(query)
      const matchesFilter = payerFilter.value === 'Semua'
        || (payerFilter.value === 'Lunas' && recipient.paid)
        || (payerFilter.value === 'Belum Bayar' && !recipient.paid)
      return matchesText && matchesFilter
    })
})

const selectedInvoiceBills = computed(() => currentHousehold.value
  ? currentHousehold.value.unpaidBills
  : [])

function visibleRows(items, page) {
  const start = (page - 1) * 7
  return items.slice(start, start + 7)
}

function pageCount(items) {
  return Math.max(1, Math.ceil(items.length / 7))
}

function changePage(key, direction, items) {
  pages[key] = Math.min(pageCount(items), Math.max(1, pages[key] + direction))
}

function setHouseholdFilter(value) {
  householdFilter.value = value
  pages.households = 1
}

function setTransactionFilter(value) {
  transactionFilter.value = value
  pages.transactions = 1
}

function setTab(value) {
  activeTab.value = value
}

function openBill(bill) {
  selectedBillId.value = bill.id
  billManagementError.value = ''
  payerSearch.value = ''
  payerFilter.value = 'Semua'
  panel.value = 'bill'
}

function openHousehold(household) {
  selectedHouseholdId.value = household.id
  familyBillSelection.value = []
  panel.value = 'household'
}

function openTransaction(item) {
  selectedTransactionId.value = item.id
  modal.value = 'transaction'
}

function openRoutineManager() {
  routineFormError.value = ''
  panel.value = 'routines'
}

function openRoutineForm(routine = null) {
  fabOpen.value = false
  editingRoutineId.value = routine?.id || ''
  routineFormError.value = ''
  Object.assign(routineForm, routine ? {
    name: routine.name,
    amount: formatAmountInput(routine.amount),
    unit: routine.unit,
    frequency: routine.frequency,
    dueDay: routine.dueDay,
    target: routine.target,
    selectedResidents: [...routine.selectedResidents],
    note: routine.note,
  } : {
    name: '',
    amount: '',
    unit: 'Per KK',
    frequency: '',
    dueDay: null,
    target: 'all',
    selectedResidents: [],
    note: '',
  })
  panel.value = 'routine-form'
}

function openRoutineReview(routine) {
  routineReviewId.value = routine.id
  editingBillId.value = ''
  invoiceError.value = ''
  Object.assign(invoice, {
    name: routine.name,
    unit: routine.unit,
    frequency: routine.frequency,
    amount: formatAmountInput(routine.amount),
    dueDate: routinePeriod(routine).dueDate,
    target: routine.target,
    selectedResidents: [...routine.selectedResidents],
    note: routine.note,
  })
  panel.value = 'invoice'
}

function openResidentPicker(owner) {
  residentPickerOwner.value = owner
  residentSearch.value = ''
  panel.value = 'resident-picker'
}

function closeResidentPicker() {
  panel.value = residentPickerOwner.value === 'routine' ? 'routine-form' : 'invoice'
  residentPickerOwner.value = ''
  residentSearch.value = ''
}

function toggleSelectedResident(owner, residentId) {
  const form = owner === 'routine' ? routineForm : invoice
  form.selectedResidents = form.selectedResidents.includes(residentId)
    ? form.selectedResidents.filter((id) => id !== residentId)
    : [...form.selectedResidents, residentId]
}

function submitRoutineForm() {
  const amount = parseAmount(routineForm.amount)
  const dueDay = routineForm.dueDay === null || routineForm.dueDay === ''
    ? NaN
    : Number(routineForm.dueDay)
  if (!['Rutin Bulanan', 'Rutin Mingguan'].includes(routineForm.frequency)) {
    routineFormError.value = 'Pilih jadwal bulanan atau mingguan.'
    return
  }
  const maxDueDay = routineForm.frequency === 'Rutin Bulanan' ? 31 : 6
  if (!routineForm.name.trim() || !Number.isSafeInteger(amount) || amount <= 0) {
    routineFormError.value = 'Isi nama jadwal dan nominal yang valid.'
    return
  }
  const minDueDay = routineForm.frequency === 'Rutin Bulanan' ? 1 : 0
  if (!Number.isInteger(dueDay) || dueDay < minDueDay || dueDay > maxDueDay) {
    routineFormError.value = routineForm.frequency === 'Rutin Bulanan'
      ? 'Tanggal jatuh tempo bulanan harus antara 1 dan 31.'
      : 'Pilih hari jatuh tempo yang valid.'
    return
  }
  if (routineForm.unit === 'Per Individu' && routineForm.target === 'selected'
    && routineForm.selectedResidents.length === 0) {
    routineFormError.value = 'Pilih minimal satu warga untuk jadwal ini.'
    return
  }

  const details = {
    name: routineForm.name.trim(),
    amount,
    unit: routineForm.unit,
    frequency: routineForm.frequency,
    dueDay,
    target: routineForm.unit === 'Per Individu' ? routineForm.target : 'all',
    selectedResidents: routineForm.unit === 'Per Individu' && routineForm.target === 'selected'
      ? [...routineForm.selectedResidents]
      : [],
    note: routineForm.note.trim(),
  }
  if (editingRoutineId.value) {
    const routine = masterRutin.value.find((item) => item.id === editingRoutineId.value)
    if (!routine) {
      routineFormError.value = 'Jadwal tidak ditemukan. Perubahan tidak disimpan.'
      return
    }
    Object.assign(routine, details)
    showActivityAlert(`Jadwal rutin ${routine.name} diperbarui.`)
  } else {
    masterRutin.value.push({
      id: `RUTIN-${Date.now()}`,
      ...details,
      lastIssuedPeriod: '',
    })
    showActivityAlert(`Jadwal rutin ${details.name} ditambahkan.`)
  }
  closePanel()
}

function requestDeleteRoutine(routine) {
  selectedRoutineId.value = routine.id
  modal.value = 'delete-routine'
}

function deleteRoutine() {
  const routine = masterRutin.value.find((item) => item.id === selectedRoutineId.value)
  if (!routine) {
    closeModal()
    return
  }
  masterRutin.value = masterRutin.value.filter((item) => item.id !== routine.id)
  activeRoutineIndex.value = 0
  closeModal()
  showActivityAlert(`Jadwal rutin ${routine.name} dihapus. Tagihan yang sudah terbit tetap tersimpan.`, 'delete')
}

function publishRoutine(routine, overrides = {}) {
  const period = routinePeriod(routine)
  if (routine.lastIssuedPeriod === period.key) return false
  const amount = overrides.amount ?? routine.amount
  const dueDate = overrides.dueDate ?? period.dueDate
  const note = overrides.note ?? routine.note
  const payments = targetPayments(routine.unit, routine.target, routine.selectedResidents)
  if (!payments.length) return false

  const bill = {
    id: `TAG-${Date.now()}`,
    name: routine.name,
    amount,
    unit: routine.unit,
    frequency: routine.frequency,
    recurring: true,
    dueDate,
    note: note ? `${note} ${period.label}` : period.label,
    target: routine.target,
    totalCount: payments.length,
    paidCount: 0,
    payments,
    routineId: routine.id,
    periodKey: period.key,
  }
  daftarTagihan.value.unshift(bill)
  routine.lastIssuedPeriod = period.key
  activeRoutineIndex.value = Math.min(activeRoutineIndex.value, Math.max(0, routinesReady.value.length - 1))
  pages.bills = 1
  activeTab.value = 'bills'
  showActivityAlert(`Tagihan ${bill.name} untuk ${period.label} diterbitkan.`)
  return true
}

function publishActiveRoutine() {
  if (!activeRoutine.value) return
  publishRoutine(activeRoutine.value)
}

function openPanel(value) {
  fabOpen.value = false
  invoiceError.value = ''
  if (value === 'invoice') {
    editingBillId.value = ''
    routineReviewId.value = ''
    Object.assign(invoice, {
      name: '',
      unit: 'Per KK',
      frequency: 'Sekali Bayar',
      amount: '',
      dueDate: today,
      target: 'all',
      selectedResidents: [],
      note: '',
    })
  }
  panel.value = value
}

function closePanel() {
  if (panel.value === 'invoice') {
    editingBillId.value = ''
    routineReviewId.value = ''
    invoiceError.value = ''
  }
  if (panel.value === 'routine-form') editingRoutineId.value = ''
  if (panel.value === 'resident-picker') residentPickerOwner.value = ''
  panel.value = ''
  familyBillSelection.value = []
}

function editCurrentBill() {
  const bill = currentBill.value
  if (!bill) return
  if (currentBillHasPayments.value) {
    billManagementError.value = 'Tagihan yang sudah memiliki pembayaran tidak dapat diubah.'
    return
  }

  editingBillId.value = bill.id
  billManagementError.value = ''
  Object.assign(invoice, {
    name: bill.name,
    unit: bill.unit,
    frequency: bill.frequency || (bill.recurring ? 'Rutin Bulanan' : 'Sekali Bayar'),
    amount: formatAmountInput(bill.amount),
    dueDate: bill.dueDate,
    target: bill.unit === 'Per Individu' && bill.target === 'selected' ? 'selected' : 'all',
    selectedResidents: bill.payments
      .map((payment) => payment.residentId)
      .filter(Boolean),
    note: bill.note || '',
  })
  panel.value = 'invoice'
}

function requestDeleteBill() {
  if (!currentBill.value) return
  if (currentBillHasPayments.value) {
    billManagementError.value = 'Tagihan yang sudah memiliki pembayaran tidak dapat dihapus.'
    return
  }
  billManagementError.value = ''
  modal.value = 'delete-bill'
}

function deleteCurrentBill() {
  const bill = currentBill.value
  if (!bill) {
    closeModal()
    return
  }
  if (currentBillHasPayments.value) {
    billManagementError.value = 'Tagihan yang sudah memiliki pembayaran tidak dapat dihapus.'
    closeModal()
    return
  }

  bills.value = bills.value.filter((item) => item.id !== bill.id)
  pages.bills = Math.min(pages.bills, pageCount(billRows.value))
  selectedBillId.value = ''
  activeTab.value = 'bills'
  closeModal()
  closePanel()
  showActivityAlert(`Tagihan ${bill.name} dihapus dari daftar aktif.`, 'delete')
}

function closeModal() {
  modal.value = ''
  pendingPayment.value = null
  selectedPayer.value = null
  selectedRoutineId.value = ''
}

function closeFab(restoreFocus = false) {
  fabOpen.value = false
  if (restoreFocus) {
    nextTick(() => document.querySelector('.rt-fab-btn')?.focus())
  }
}

function closeOverlay() {
  if (modal.value) {
    closeModal()
    return
  }
  closePanel()
  fabOpen.value = false
}

function requestClose() {
  if (modal.value) closeModal()
  else if (panel.value) closeOverlay()
  else if (fabOpen.value) closeFab(true)
}

function handleOutsideFabPointer(event) {
  if (!fabOpen.value || !(event.target instanceof Element)) return
  if (!event.target.closest('.rt-fab-wrap')) fabOpen.value = false
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    requestClose()
    return
  }
  if (event.key !== 'Tab' || (!modal.value && !panel.value)) return

  const selector = modal.value
    ? '.rt-modal-overlay [role="dialog"]'
    : '.rt-overlay [role="dialog"]'
  const dialog = document.querySelector(selector)
  const controls = dialog?.querySelectorAll(
    'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)',
  )
  if (!controls?.length) return

  const first = controls[0]
  const last = controls[controls.length - 1]
  if (!dialog.contains(document.activeElement) || document.activeElement === dialog) {
    event.preventDefault()
    const target = event.shiftKey ? last : first
    target.focus()
  } else if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

watch([panel, modal], async ([currentPanel, currentModal]) => {
  const appContent = document.querySelector('.app-content.iuran-content')
  if (appContent) appContent.style.overflowY = currentPanel || currentModal ? 'hidden' : ''

  const selector = currentModal
    ? '.rt-modal-overlay [role="dialog"]'
    : currentPanel
      ? '.rt-overlay [role="dialog"]'
      : ''
  if (!selector) return
  await nextTick()
  const dialog = document.querySelector(selector)
  if (currentModal === 'expense') {
    dialog?.focus()
    return
  }
  dialog
    ?.querySelector('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)')
    ?.focus()
})

function selectPayer(payer) {
  selectedPayer.value = payer
  pendingPayment.value = {
    billId: currentBill.value.id,
    recipientId: payer.id,
  }
  modal.value = 'confirm-payment'
}

function householdBillAmount(bill, household) {
  const unpaidPayments = bill.payments.filter((payment) => (
    payment.familyId === household.id && !payment.paid
  ))
  return bill.amount * unpaidPayments.length
}

function recordPayment(bill, recipientId) {
  const isPerIndividual = bill.unit === 'Per Individu'
  const payment = bill.payments.find((item) => (
    isPerIndividual ? item.residentId === recipientId : item.familyId === recipientId
  ))
  const recipient = (isPerIndividual ? residentSeeds : householdSeeds)
    .find((item) => item.id === recipientId)
  const household = householdSeeds.find((item) => item.id === payment?.familyId)
  if (!payment || payment.paid || !recipient || !household) return false

  payment.paid = true
  bill.paidCount = Math.min(bill.totalCount, bill.paidCount + 1)
  transactions.value.unshift({
    id: `MUT-${Date.now()}`,
    title: bill.name,
    kind: 'income',
    amount: bill.amount,
    note: isPerIndividual
      ? `${recipient.name} · ${recipient.id}`
      : `${household.name} · ${household.id}`,
    date: today,
    unit: bill.unit,
  })
  return true
}

function recordHouseholdPayment(bill, household) {
  if (bill.unit === 'Per KK') return recordPayment(bill, household.id)

  const unpaidPayments = bill.payments.filter((payment) => (
    payment.familyId === household.id && !payment.paid
  ))
  if (unpaidPayments.length === 0) return false

  unpaidPayments.forEach((payment) => {
    payment.paid = true
  })
  bill.paidCount = Math.min(bill.totalCount, bill.paidCount + unpaidPayments.length)
  transactions.value.unshift({
    id: `MUT-${Date.now()}`,
    title: bill.name,
    kind: 'income',
    amount: bill.amount * unpaidPayments.length,
    note: `${household.name} · ${household.id}`,
    date: today,
    unit: bill.unit,
  })
  return true
}

function confirmPayment() {
  if (!pendingPayment.value) return
  const bill = bills.value.find((item) => item.id === pendingPayment.value.billId)
  if (bill && recordPayment(bill, pendingPayment.value.recipientId)) {
    showActivityAlert(`${selectedPayer.value.name} sudah tercatat lunas.`)
  }
  closeModal()
}

function toggleFamilyBill(billId) {
  familyBillSelection.value = familyBillSelection.value.includes(billId)
    ? familyBillSelection.value.filter((id) => id !== billId)
    : [...familyBillSelection.value, billId]
}

function payFamilyBills() {
  const household = currentHousehold.value
  if (!household) return
  const count = familyBillSelection.value.reduce((total, billId) => {
    const bill = bills.value.find((item) => item.id === billId)
    return total + Number(bill ? recordHouseholdPayment(bill, household) : false)
  }, 0)
  showActivityAlert(`${count} tagihan ${household.name} sudah dicatat lunas.`)
  closePanel()
}

function submitInvoice() {
  const amount = parseAmount(invoice.amount)
  if (!invoice.name.trim() || !Number.isSafeInteger(amount) || amount <= 0 || !invoice.dueDate) {
    invoiceError.value = 'Lengkapi nama, nominal, dan jatuh tempo tagihan.'
    return
  }

  const isPerIndividual = invoice.unit === 'Per Individu'
  const targetResidents = isPerIndividual
    ? invoice.target === 'all'
      ? residentSeeds
      : residentSeeds.filter((resident) => invoice.selectedResidents.includes(resident.id))
    : []
  if (isPerIndividual && targetResidents.length === 0) {
    invoiceError.value = 'Pilih minimal satu warga untuk dibuatkan tagihan.'
    return
  }
  const payments = isPerIndividual
    ? targetResidents.map((resident) => ({
      residentId: resident.id,
      familyId: resident.familyId,
      paid: false,
    }))
    : householdSeeds.map((household) => ({ familyId: household.id, paid: false }))
  const billDetails = {
    name: invoice.name.trim(),
    amount,
    unit: invoice.unit,
    frequency: invoice.frequency,
    recurring: invoice.frequency !== 'Sekali Bayar',
    dueDate: invoice.dueDate,
    note: invoice.note.trim(),
    target: isPerIndividual ? invoice.target : 'all',
    totalCount: payments.length,
    paidCount: 0,
    payments,
  }

  if (routineReviewId.value) {
    const routine = masterRutin.value.find((item) => item.id === routineReviewId.value)
    if (!routine || routine.lastIssuedPeriod === routinePeriod(routine).key) {
      invoiceError.value = 'Jadwal periode ini sudah diterbitkan atau tidak lagi tersedia.'
      return
    }
    if (!publishRoutine(routine, { amount, dueDate: invoice.dueDate })) {
      invoiceError.value = 'Tagihan periode ini tidak dapat diterbitkan.'
      return
    }
    invoiceError.value = ''
    closePanel()
    return
  }

  if (editingBillId.value) {
    const bill = bills.value.find((item) => item.id === editingBillId.value)
    if (!bill) {
      invoiceError.value = 'Tagihan tidak ditemukan. Perubahan tidak disimpan.'
      return
    }
    if (bill.paidCount > 0 || bill.payments.some((payment) => payment.paid)) {
      invoiceError.value = 'Tagihan yang sudah memiliki pembayaran tidak dapat diubah.'
      return
    }
    Object.assign(bill, billDetails)
    showActivityAlert(`Tagihan ${bill.name} berhasil diperbarui.`)
  } else {
    const bill = {
      id: `TAG-${Date.now()}`,
      ...billDetails,
    }
    bills.value.unshift(bill)
    showActivityAlert(`Tagihan ${bill.name} berhasil diterbitkan.`)
  }

  invoiceError.value = ''
  pages.bills = 1
  activeTab.value = 'bills'
  closePanel()
}

function submitExpense() {
  const amount = parseAmount(expense.amount)
  if (!expense.title.trim() || !Number.isSafeInteger(amount) || amount <= 0) {
    expenseError.value = 'Isi keperluan dan nominal pengeluaran dengan benar.'
    return
  }
  expenseError.value = ''
  transactions.value.unshift({
    id: `MUT-${Date.now()}`,
    title: expense.title.trim(),
    kind: 'expense',
    amount,
    note: expense.note.trim() || 'Catatan belum ditambahkan',
    date: today,
    unit: 'Pengeluaran',
  })
  Object.assign(expense, { title: '', amount: '', note: '' })
  modal.value = ''
  activeTab.value = 'transactions'
  pages.transactions = 1
  showActivityAlert('Pengeluaran berhasil dicatat.', 'expense')
}

function formatBalance(amount) {
  return compactBalance.value
    ? `Rp ${new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(amount)}`
    : currency(amount)
}

function formatAmountInput(value) {
  const digits = String(value).replace(/\D/g, '')
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

function parseAmount(value) {
  return Number(String(value).replace(/\D/g, ''))
}

function updateAmountInput(event, form) {
  const input = event.target
  const caret = input.selectionStart ?? input.value.length
  const digitsBeforeCaret = input.value.slice(0, caret).replace(/\D/g, '').length
  const formattedValue = formatAmountInput(input.value)

  form.amount = formattedValue
  input.value = formattedValue

  let digitCount = 0
  let nextCaret = formattedValue.length
  for (let index = 0; index < formattedValue.length; index += 1) {
    if (/\d/.test(formattedValue[index])) digitCount += 1
    if (digitCount === digitsBeforeCaret) {
      nextCaret = index + 1
      break
    }
  }
  if (digitsBeforeCaret === 0) nextCaret = 0
  input.setSelectionRange(nextCaret, nextCaret)
}

onMounted(() => {
  isLoading.value = false
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('pointerdown', handleOutsideFabPointer)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('pointerdown', handleOutsideFabPointer)
  const appContent = document.querySelector('.app-content.iuran-content')
  if (appContent) appContent.style.overflowY = ''
})
</script>

<template>
  <div class="iuran-shell">
    <div class="rt-main">
      <section class="rt-card rt-cash-card" aria-label="Ringkasan kas RT">
        <div class="rt-cash-heading">
          <span>Sisa saldo kas RT 04</span>
          <button class="rt-compact-toggle" type="button" @click="compactBalance = !compactBalance">
            {{ compactBalance ? 'Angka penuh' : 'Ringkas' }}
          </button>
        </div>
        <strong class="rt-balance tabular-nums">{{ formatBalance(cashBalance) }}</strong>
        <div class="rt-stat-grid">
          <div class="rt-stat-box rt-stat-income">
            <span>Kas terkumpul</span>
            <strong class="tabular-nums">{{ currency(incomeTotal) }}</strong>
          </div>
          <div class="rt-stat-box rt-stat-unpaid">
            <span>Belum tertagih</span>
            <strong class="tabular-nums">{{ currency(unpaidTotal) }}</strong>
          </div>
        </div>
      </section>

      <section class="rt-reminder" aria-label="Jadwal iuran rutin">
        <template v-if="masterRutin.length === 0">
          <div>
            <strong>Belum ada jadwal iuran rutin</strong>
            <p>Gunakan tombol + untuk membuat jadwal iuran pertama.</p>
          </div>
        </template>
        <template v-else-if="routinesReady.length > 0 && activeRoutine && activeRoutinePeriod">
          <div class="rt-reminder-copy">
            <strong>{{ activeRoutine.name }} siap terbit</strong>
            <p>{{ activeRoutinePeriod.label }} · Tempo {{ dateLabel(activeRoutinePeriod.dueDate) }}</p>
            <p>{{ targetCount(activeRoutine.unit, activeRoutine.target, activeRoutine.selectedResidents) }} {{ activeRoutine.unit === 'Per KK' ? 'KK' : 'warga' }} · {{ currency(activeRoutine.amount * targetCount(activeRoutine.unit, activeRoutine.target, activeRoutine.selectedResidents)) }}</p>
          </div>
          <div v-if="routinesReady.length > 1" class="rt-routine-carousel">
            <button type="button" aria-label="Jadwal rutin sebelumnya" :disabled="activeRoutineIndex === 0" @click="activeRoutineIndex -= 1">
              <i class="bi bi-chevron-left" aria-hidden="true"></i>
            </button>
            <span>{{ activeRoutineIndex + 1 }}/{{ routinesReady.length }}</span>
            <button type="button" aria-label="Jadwal rutin berikutnya" :disabled="activeRoutineIndex >= routinesReady.length - 1" @click="activeRoutineIndex += 1">
              <i class="bi bi-chevron-right" aria-hidden="true"></i>
            </button>
          </div>
          <div class="rt-reminder-actions">
            <button class="rt-button rt-button-primary" type="button" @click="publishActiveRoutine">Terbitkan 1 Klik</button>
            <button class="rt-button rt-button-secondary" type="button" @click="openRoutineReview(activeRoutine)">Tinjau</button>
            <button class="rt-button rt-button-secondary" type="button" @click="openRoutineManager">Kelola Rutin</button>
          </div>
        </template>
        <template v-else>
          <div>
            <strong>Semua jadwal rutin periode ini sudah diterbitkan</strong>
            <p>{{ masterRutin.length }} jadwal rutin tersimpan.</p>
          </div>
          <button class="rt-button rt-button-secondary" type="button" @click="openRoutineManager">Kelola Rutin</button>
        </template>
      </section>

      <nav class="rt-segmented" aria-label="Bagian pengelolaan iuran">
        <button
          type="button"
          class="rt-seg-btn"
          :class="{ active: activeTab === 'bills' }"
          :aria-pressed="activeTab === 'bills'"
          @click="setTab('bills')"
        >Tagihan ({{ bills.length }})</button>
        <button
          type="button"
          class="rt-seg-btn"
          :class="{ active: activeTab === 'households' }"
          :aria-pressed="activeTab === 'households'"
          @click="setTab('households')"
        >Per Warga / KK</button>
        <button
          type="button"
          class="rt-seg-btn"
          :class="{ active: activeTab === 'transactions' }"
          :aria-pressed="activeTab === 'transactions'"
          @click="setTab('transactions')"
        >Mutasi Kas</button>
      </nav>

      <p v-if="isLoading" class="rt-empty" role="status">Menyiapkan data iuran...</p>

      <section v-else-if="activeTab === 'bills'" class="rt-list-section" aria-label="Daftar tagihan">
        <label class="rt-search">
          <span class="visually-hidden">Cari iuran, jatuh tempo, nominal, atau catatan</span>
          <i class="bi bi-search" aria-hidden="true"></i>
          <input v-model="billSearch" type="search" placeholder="Cari iuran, tempo, nominal, atau catatan" @input="pages.bills = 1" />
        </label>
        <div class="rt-ledger">
          <p v-if="billRows.length === 0" class="rt-empty">Tidak ada tagihan yang cocok dengan pencarian.</p>
          <button
            v-for="bill in visibleRows(billRows, pages.bills)"
            :key="bill.id"
            type="button"
            class="rt-ledger-row rt-bill-row"
            :aria-label="`Buka ${bill.name}, ${currency(bill.amount)}, ${billSettlement(bill).paidCount} dari ${billSettlement(bill).totalCount} ${bill.unit === 'Per KK' ? 'KK' : 'warga'} lunas`"
            @click="openBill(bill)"
          >
            <span class="rt-row-copy">
              <span class="rt-row-title">
                <strong>{{ bill.name }}</strong>
                <span class="rt-badge">{{ bill.unit }}</span>
                <span v-if="bill.recurring" class="rt-badge rt-badge-routine">Rutin</span>
              </span>
              <small>Tempo {{ dateLabel(bill.dueDate) }}<span v-if="bill.note"> · {{ bill.note }}</span></small>
            </span>
            <span class="rt-row-side">
              <strong class="tabular-nums">{{ currency(bill.amount) }}</strong>
              <small>{{ billSettlement(bill).paidCount }}/{{ billSettlement(bill).totalCount }} {{ bill.unit === 'Per KK' ? 'KK' : 'warga' }}</small>
              <span class="rt-progress" aria-hidden="true"><span :style="{ width: `${Math.min(100, billSettlement(bill).paidCount / billSettlement(bill).totalCount * 100)}%` }"></span></span>
            </span>
            <i class="bi bi-chevron-right rt-chevron" aria-hidden="true"></i>
          </button>
          <div class="rt-pagination">
            <div class="rt-page-actions">
              <button type="button" :disabled="pages.bills <= 1" aria-label="Halaman tagihan sebelumnya" @click="changePage('bills', -1, billRows)">
                <i class="bi bi-chevron-left" aria-hidden="true"></i>
              </button>
              <span>{{ billRows.length ? `${pages.bills} / ${pageCount(billRows)}` : '0' }}</span>
              <button type="button" :disabled="pages.bills >= pageCount(billRows)" aria-label="Halaman tagihan berikutnya" @click="changePage('bills', 1, billRows)">
                <i class="bi bi-chevron-right" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section v-else-if="activeTab === 'households'" class="rt-list-section" aria-label="Daftar warga dan keluarga">
        <label class="rt-search">
          <span class="visually-hidden">Cari nama, KK, tagihan, atau nominal tunggakan</span>
          <i class="bi bi-search" aria-hidden="true"></i>
          <input v-model="householdSearch" type="search" placeholder="Cari nama, KK, tagihan, atau nominal" @input="pages.households = 1" />
        </label>
        <div class="rt-chip-row" aria-label="Filter keluarga">
          <button
            v-for="filter in ['Semua', 'Ada Tunggakan', 'Lunas Semua']"
            :key="filter"
            type="button"
            class="rt-chip"
            :class="{ active: householdFilter === filter }"
            :aria-pressed="householdFilter === filter"
            @click="setHouseholdFilter(filter)"
          >{{ filter }}</button>
        </div>
        <div class="rt-ledger">
          <p v-if="filteredHouseholds.length === 0" class="rt-empty">Tidak ada keluarga yang cocok. Coba ubah pencarian atau filter.</p>
          <button
            v-for="household in visibleRows(filteredHouseholds, pages.households)"
            :key="household.id"
            type="button"
            class="rt-ledger-row rt-household-row"
            :aria-label="`Buka tagihan ${household.name}, ${household.unpaidBills.length} belum lunas`"
            @click="openHousehold(household)"
          >
            <span class="rt-row-copy">
              <span class="rt-row-title"><strong>{{ household.name }}</strong><span class="rt-badge">{{ household.id }}</span></span>
              <small>Blok {{ household.block }} · {{ household.members }} anggota keluarga</small>
            </span>
            <span class="rt-row-side">
              <strong class="tabular-nums">{{ currency(household.unpaidTotal) }}</strong>
              <span class="rt-status" :class="household.unpaidBills.length ? 'rt-status-pending' : 'rt-status-paid'">
                {{ household.unpaidBills.length ? `${household.unpaidBills.length} Belum` : 'Lunas Semua' }}
              </span>
            </span>
            <i class="bi bi-chevron-right rt-chevron" aria-hidden="true"></i>
          </button>
          <div class="rt-pagination">
            <div class="rt-page-actions">
              <button type="button" :disabled="pages.households <= 1" aria-label="Halaman keluarga sebelumnya" @click="changePage('households', -1, filteredHouseholds)">
                <i class="bi bi-chevron-left" aria-hidden="true"></i>
              </button>
              <span>{{ filteredHouseholds.length ? `${pages.households} / ${pageCount(filteredHouseholds)}` : '0' }}</span>
              <button type="button" :disabled="pages.households >= pageCount(filteredHouseholds)" aria-label="Halaman keluarga berikutnya" @click="changePage('households', 1, filteredHouseholds)">
                <i class="bi bi-chevron-right" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section v-else class="rt-list-section" aria-label="Mutasi kas">
        <label class="rt-search">
          <span class="visually-hidden">Cari transaksi, catatan, jenis, tanggal, atau nominal</span>
          <i class="bi bi-search" aria-hidden="true"></i>
          <input v-model="transactionSearch" type="search" placeholder="Cari transaksi, catatan, jenis, tanggal, atau nominal" @input="pages.transactions = 1" />
        </label>
        <div class="rt-chip-row" aria-label="Filter mutasi kas">
          <button
            v-for="filter in ['Semua', 'Uang Masuk', 'Pengeluaran']"
            :key="filter"
            type="button"
            class="rt-chip"
            :class="{ active: transactionFilter === filter }"
            :aria-pressed="transactionFilter === filter"
            @click="setTransactionFilter(filter)"
          >{{ filter }}</button>
        </div>
        <div class="rt-ledger">
          <p v-if="transactionRows.length === 0" class="rt-empty">
            {{ transactionSearch.trim() ? 'Tidak ada mutasi yang cocok dengan pencarian dan filter.' : transactionFilter !== 'Semua' ? 'Tidak ada mutasi yang cocok dengan filter.' : 'Belum ada mutasi. Catat pemasukan atau pengeluaran untuk memulai.' }}
          </p>
          <button
            v-for="item in visibleRows(transactionRows, pages.transactions)"
            :key="item.id"
            type="button"
            class="rt-ledger-row rt-transaction-row"
            :aria-label="`Rincian ${item.kind === 'income' ? 'uang masuk' : 'pengeluaran'} ${item.title}, ${currency(item.amount)}`"
            @click="openTransaction(item)"
          >
            <span class="rt-row-copy">
              <span class="rt-row-title"><strong>{{ item.title }}</strong><span class="rt-badge">{{ item.unit }}</span></span>
              <small>{{ dateLabel(item.date) }} · {{ item.note }}</small>
            </span>
            <span class="rt-row-side">
              <strong class="tabular-nums" :class="item.kind === 'income' ? 'rt-money-in' : 'rt-money-out'">
                {{ item.kind === 'income' ? '+' : '−' }}{{ currency(item.amount) }}
              </strong>
              <span class="rt-status" :class="item.kind === 'income' ? 'rt-status-paid' : 'rt-status-out'">
                {{ item.kind === 'income' ? 'Masuk' : 'Keluar' }}
              </span>
            </span>
            <i class="bi bi-chevron-right rt-chevron" aria-hidden="true"></i>
          </button>
          <div class="rt-pagination">
            <div class="rt-page-actions">
              <button type="button" :disabled="pages.transactions <= 1" aria-label="Halaman mutasi sebelumnya" @click="changePage('transactions', -1, transactionRows)">
                <i class="bi bi-chevron-left" aria-hidden="true"></i>
              </button>
              <span>{{ transactionRows.length ? `${pages.transactions} / ${pageCount(transactionRows)}` : '0' }}</span>
              <button type="button" :disabled="pages.transactions >= pageCount(transactionRows)" aria-label="Halaman mutasi berikutnya" @click="changePage('transactions', 1, transactionRows)">
                <i class="bi bi-chevron-right" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>

    <div class="rt-fab-wrap">
      <button class="rt-fab-btn" type="button" :aria-expanded="fabOpen" :aria-controls="fabOpen ? 'iuran-fab-actions' : undefined" :aria-label="fabOpen ? 'Tutup aksi iuran' : 'Buka aksi iuran'" @click="fabOpen = !fabOpen">
        <i class="bi" :class="fabOpen ? 'bi-x-lg' : 'bi-plus-lg'" aria-hidden="true"></i>
      </button>
      <div v-if="fabOpen" id="iuran-fab-actions" class="rt-fab-menu" role="group" aria-label="Aksi iuran">
        <button class="rt-fab-action" type="button" @click="openPanel('invoice')">
          <i class="bi bi-receipt" aria-hidden="true"></i><span>Buat Tagihan Iuran</span>
        </button>
        <button class="rt-fab-action" type="button" @click="openRoutineForm()">
          <i class="bi bi-calendar-plus" aria-hidden="true"></i><span>Buat Jadwal Iuran Rutin</span>
        </button>
        <button class="rt-fab-action" type="button" @click="expenseError = ''; fabOpen = false; modal = 'expense'">
          <i class="bi bi-cash-coin" aria-hidden="true"></i><span>Catat Pengeluaran Kas</span>
        </button>
      </div>
    </div>

    <div v-if="panel" class="rt-overlay rt-drawer-overlay" @click.self="closeOverlay">
      <section v-if="panel === 'bill' && currentBill" class="rt-sheet rt-bill-drawer" role="dialog" aria-modal="true" aria-labelledby="bill-sheet-title">
        <div class="rt-sheet-handle" aria-hidden="true"></div>
        <header class="rt-sheet-header">
          <div>
            <h2 id="bill-sheet-title">{{ currentBill.name }}</h2>
            <p>{{ currentBill.unit }} · Tempo {{ dateLabel(currentBill.dueDate) }}</p>
          </div>
          <button class="rt-icon-button" type="button" aria-label="Tutup rincian tagihan" @click="closePanel"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
        </header>
        <div class="rt-sheet-summary">
          <strong>{{ currency(currentBill.amount) }}</strong>
          <span>{{ currentBillSettlement.paidCount }}/{{ currentBillSettlement.totalCount }} {{ currentBill.unit === 'Per KK' ? 'KK' : 'warga' }} lunas</span>
          <p v-if="currentBill.note">{{ currentBill.note }}</p>
        </div>
        <section
          v-if="currentBillSettlement.isOverdue || currentBillSettlement.isFullyPaid"
          class="rt-settlement-summary"
          :class="currentBillSettlement.isFullyPaid ? 'rt-settlement-complete' : 'rt-settlement-overdue'"
          aria-label="Rekap pembayaran tagihan"
        >
          <div class="rt-settlement-heading">
            <strong>Rekap pembayaran</strong>
            <span class="rt-status" :class="currentBillSettlement.isFullyPaid ? 'rt-status-paid' : 'rt-status-pending'">
              {{ currentBillSettlement.isFullyPaid ? 'Lunas' : 'Jatuh tempo' }}
            </span>
          </div>
          <div class="rt-settlement-metrics">
            <div>
              <span>Target tagihan</span>
              <strong class="tabular-nums">{{ currency(currentBillSettlement.targetAmount) }}</strong>
            </div>
            <div>
              <span>Terkumpul</span>
              <strong class="tabular-nums">{{ currency(currentBillSettlement.collectedAmount) }}</strong>
            </div>
            <div class="rt-settlement-outstanding">
              <span>Belum terkumpul</span>
              <strong class="tabular-nums">{{ currency(currentBillSettlement.outstandingAmount) }}</strong>
            </div>
          </div>
        </section>
        <p v-if="billManagementError" class="rt-error" role="alert">{{ billManagementError }}</p>
        <label class="rt-search">
          <span class="visually-hidden">Cari warga atau nomor KK</span>
          <i class="bi bi-search" aria-hidden="true"></i>
          <input v-model="payerSearch" type="search" placeholder="Cari nama warga atau nomor KK" />
        </label>
        <div class="rt-chip-row">
          <button v-for="filter in ['Belum Bayar', 'Lunas', 'Semua']" :key="filter" type="button" class="rt-chip" :class="{ active: payerFilter === filter }" :aria-pressed="payerFilter === filter" @click="payerFilter = filter">{{ filter }}</button>
        </div>
        <div class="rt-payer-list">
          <article v-for="payer in billPayers" :key="payer.id" class="rt-payer-row">
            <span class="rt-payer-avatar" aria-hidden="true">{{ payer.name.charAt(0) }}</span>
            <span class="rt-payer-copy">
              <strong>{{ payer.name }}</strong>
              <small>{{ payer.id }} · Blok {{ payer.block }}</small>
            </span>
            <span v-if="payer.paid" class="rt-status rt-status-paid">Lunas</span>
            <button v-else class="rt-button rt-button-confirm" type="button" @click="selectPayer(payer)">Konfirmasi</button>
          </article>
          <p v-if="billPayers.length === 0" class="rt-empty">Tidak ada warga yang cocok dengan pencarian ini.</p>
        </div>
        <div class="rt-bill-actions">
          <button class="rt-button rt-button-secondary" type="button" :disabled="currentBillHasPayments" @click="editCurrentBill">Edit iuran</button>
          <button class="rt-button rt-button-danger" type="button" :disabled="currentBillHasPayments" @click="requestDeleteBill">Hapus iuran</button>
        </div>
      </section>

      <section v-else-if="panel === 'routines'" class="rt-sheet rt-routine-sheet" role="dialog" aria-modal="true" aria-labelledby="routine-manager-title">
        <div class="rt-sheet-handle" aria-hidden="true"></div>
        <header class="rt-sheet-header">
          <div>
            <h2 id="routine-manager-title">Kelola Jadwal Rutin</h2>
            <p>Perubahan jadwal hanya berlaku untuk periode berikutnya.</p>
          </div>
          <button class="rt-icon-button" type="button" aria-label="Tutup jadwal rutin" @click="closePanel"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
        </header>
        <button class="rt-button rt-button-primary" type="button" @click="openRoutineForm()">+ Buat Jadwal</button>
        <div v-if="masterRutin.length" class="rt-routine-list">
          <article v-for="routine in masterRutin" :key="routine.id" class="rt-routine-row">
            <div class="rt-routine-copy">
              <strong>{{ routine.name }}</strong>
              <small>{{ routine.frequency === 'Rutin Bulanan' ? `Bulanan, tanggal ${routine.dueDay}` : `Mingguan, ${['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][routine.dueDay]}` }} · {{ routine.unit }} · {{ currency(routine.amount) }}</small>
              <small>{{ targetCount(routine.unit, routine.target, routine.selectedResidents) }} penerima · {{ routine.note || 'Tanpa catatan' }}</small>
            </div>
            <div class="rt-routine-actions">
              <button class="rt-icon-button" type="button" :aria-label="`Edit jadwal ${routine.name}`" @click="openRoutineForm(routine)"><i class="bi bi-pencil" aria-hidden="true"></i></button>
              <button class="rt-icon-button rt-icon-danger" type="button" :aria-label="`Hapus jadwal ${routine.name}`" @click="requestDeleteRoutine(routine)"><i class="bi bi-trash" aria-hidden="true"></i></button>
            </div>
          </article>
        </div>
        <p v-else class="rt-empty">Belum ada jadwal rutin. Buat jadwal untuk menyiapkan penerbitan periode berikutnya.</p>
      </section>

      <form v-else-if="panel === 'routine-form'" class="rt-sheet rt-routine-sheet rt-form-sheet" role="dialog" aria-modal="true" aria-labelledby="routine-form-title" @submit.prevent="submitRoutineForm">
        <div class="rt-sheet-handle" aria-hidden="true"></div>
        <header class="rt-sheet-header">
          <div>
            <h2 id="routine-form-title">{{ editingRoutineId ? 'Edit Jadwal Rutin' : 'Buat Jadwal Rutin' }}</h2>
            <p>Aturan ini dipakai untuk periode berikutnya.</p>
          </div>
          <button class="rt-icon-button" type="button" aria-label="Tutup formulir jadwal" @click="closePanel"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
        </header>
        <p v-if="routineFormError" class="rt-error" role="alert">{{ routineFormError }}</p>
        <div class="rt-form-grid">
          <label class="rt-field rt-field-wide">Nama iuran
            <input v-model="routineForm.name" type="text" maxlength="70" required placeholder="Contoh: Iuran Kebersihan" />
          </label>
          <label class="rt-field">Nominal per penerima (Rp)
            <input :value="routineForm.amount" type="text" inputmode="numeric" pattern="[0-9.]*" required placeholder="15.000" @input="updateAmountInput($event, routineForm)" />
          </label>
          <label class="rt-field">Jadwal berulang
            <select v-model="routineForm.frequency" required @change="routineForm.dueDay = null">
              <option disabled value="">Pilih frekuensi</option>
              <option value="Rutin Bulanan">Bulanan</option>
              <option value="Rutin Mingguan">Mingguan</option>
            </select>
          </label>
          <label v-if="routineForm.frequency === 'Rutin Bulanan' || routineForm.frequency === 'Rutin Mingguan'" class="rt-field rt-field-wide">
            {{ routineForm.frequency === 'Rutin Bulanan' ? 'Tanggal jatuh tempo' : 'Hari jatuh tempo' }}
            <select v-if="routineForm.frequency === 'Rutin Bulanan'" v-model.number="routineForm.dueDay" required>
              <option :value="null" disabled>Pilih tanggal</option>
              <option v-for="day in 31" :key="day" :value="day">Tanggal {{ day }}</option>
            </select>
            <select v-else v-model.number="routineForm.dueDay" required>
              <option :value="null" disabled>Pilih hari</option>
              <option v-for="(day, index) in ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']" :key="day" :value="index">{{ day }}</option>
            </select>
          </label>
          <fieldset class="rt-field rt-field-wide rt-target-field">
            <legend>Target iuran</legend>
            <div class="rt-target-options">
              <button type="button" class="rt-target-card" :class="{ active: routineForm.unit === 'Per KK' }" :aria-pressed="routineForm.unit === 'Per KK'" @click="routineForm.unit = 'Per KK'; routineForm.target = 'all'; routineForm.selectedResidents = []">
                <strong>Per KK</strong><small>1 tagihan per keluarga</small>
              </button>
              <button type="button" class="rt-target-card" :class="{ active: routineForm.unit === 'Per Individu' }" :aria-pressed="routineForm.unit === 'Per Individu'" @click="routineForm.unit = 'Per Individu'">
                <strong>Per Individu</strong><small>Tagihan untuk warga</small>
              </button>
            </div>
          </fieldset>
          <fieldset v-if="routineForm.unit === 'Per Individu'" class="rt-field rt-field-wide rt-target-field">
            <legend>Penerima</legend>
            <div class="rt-target-options">
              <button type="button" class="rt-target-card" :class="{ active: routineForm.target === 'all' }" :aria-pressed="routineForm.target === 'all'" @click="routineForm.target = 'all'; routineForm.selectedResidents = []">
                <strong>Semua Individu</strong><small>{{ residentSeeds.length }} warga terdaftar</small>
              </button>
              <button type="button" class="rt-target-card" :class="{ active: routineForm.target === 'selected' }" :aria-pressed="routineForm.target === 'selected'" @click="routineForm.target = 'selected'">
                <strong>Individu Tertentu</strong><small>Pilih penerima</small>
              </button>
            </div>
            <div v-if="routineForm.target === 'selected'" class="rt-selected-residents">
              <p>{{ selectedRoutineResidents.length }} warga dipilih</p>
              <ul>
                <li v-for="resident in selectedRoutineResidents" :key="resident.id">{{ resident.name }} · {{ resident.block }}</li>
              </ul>
              <button class="rt-button rt-button-secondary" type="button" @click="openResidentPicker('routine')">+ Pilih Warga</button>
            </div>
          </fieldset>
          <div class="rt-target-total rt-field-wide">
            <span>Perkiraan total tagihan</span>
            <strong class="tabular-nums">{{ currency(routineTargetTotal) }}</strong>
          </div>
          <label class="rt-field rt-field-wide">Catatan (opsional)
            <textarea v-model="routineForm.note" rows="2" maxlength="160" placeholder="Detail tambahan iuran"></textarea>
          </label>
        </div>
        <button class="rt-button rt-button-primary rt-full-button" type="submit">{{ editingRoutineId ? 'Simpan Jadwal' : 'Buat Jadwal' }}</button>
      </form>

      <section v-else-if="panel === 'household' && currentHousehold" class="rt-sheet rt-family-drawer" role="dialog" aria-modal="true" aria-labelledby="household-sheet-title">
        <div class="rt-sheet-handle" aria-hidden="true"></div>
        <header class="rt-sheet-header">
          <div>
            <h2 id="household-sheet-title">{{ currentHousehold.name }}</h2>
            <p>{{ currentHousehold.id }} · Blok {{ currentHousehold.block }} · {{ currentHousehold.members }} anggota</p>
          </div>
          <button class="rt-icon-button" type="button" aria-label="Tutup rincian keluarga" @click="closePanel"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
        </header>
        <p v-if="selectedInvoiceBills.length === 0" class="rt-empty">Semua tagihan keluarga ini sudah lunas.</p>
        <div v-else class="rt-family-bills">
          <label v-for="bill in selectedInvoiceBills" :key="bill.id" class="rt-family-bill">
            <input type="checkbox" :checked="familyBillSelection.includes(bill.id)" @change="toggleFamilyBill(bill.id)" />
            <span><strong>{{ bill.name }}</strong><small>{{ bill.unit }} · Tempo {{ dateLabel(bill.dueDate) }}</small></span>
            <strong class="tabular-nums">{{ currency(householdBillAmount(bill, currentHousehold)) }}</strong>
          </label>
        </div>
        <button class="rt-button rt-button-primary rt-full-button" type="button" :disabled="familyBillSelection.length === 0" @click="payFamilyBills">
          Lunasi {{ familyBillSelection.length }} tagihan
        </button>
      </section>

      <form v-else-if="panel === 'invoice'" class="rt-sheet rt-form-sheet" role="dialog" aria-modal="true" aria-labelledby="invoice-sheet-title" @submit.prevent="submitInvoice">
        <div class="rt-sheet-handle" aria-hidden="true"></div>
        <header class="rt-sheet-header">
          <div>
            <h2 id="invoice-sheet-title">{{ routineReviewId ? 'Tinjau Iuran Rutin' : editingBillId ? 'Edit Tagihan Iuran' : 'Buat Tagihan Iuran' }}</h2>
            <p v-if="routineReviewId">Tinjau perubahan untuk periode ini saja. Jadwal rutin tetap.</p>
            <p v-else>{{ editingBillId ? 'Perubahan berlaku pada tagihan yang belum dibayar.' : 'Tagihan satu kali langsung masuk ke daftar.' }}</p>
          </div>
          <button class="rt-icon-button" type="button" aria-label="Tutup formulir tagihan" @click="closePanel"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
        </header>
        <p v-if="invoiceError" class="rt-error" role="alert">{{ invoiceError }}</p>
        <div class="rt-form-grid">
          <label class="rt-field rt-field-wide">Nama iuran
            <input v-model="invoice.name" type="text" maxlength="70" required placeholder="Contoh: Iuran Kebersihan" :readonly="Boolean(routineReviewId)" />
          </label>
          <label class="rt-field">Nominal (Rp)
            <input :value="invoice.amount" type="text" inputmode="numeric" pattern="[0-9.]*" required placeholder="15.000" @input="updateAmountInput($event, invoice)" />
          </label>
          <label class="rt-field">Jatuh tempo
            <input v-model="invoice.dueDate" type="date" required />
          </label>
          <fieldset v-if="!routineReviewId" class="rt-field rt-field-wide rt-target-field">
            <legend>Target iuran</legend>
            <div class="rt-target-options">
              <button type="button" class="rt-target-card" :class="{ active: invoice.unit === 'Per KK' }" :aria-pressed="invoice.unit === 'Per KK'" @click="invoice.unit = 'Per KK'; invoice.target = 'all'; invoice.selectedResidents = []">
                <strong>Per KK</strong><small>1 tagihan per keluarga</small>
              </button>
              <button type="button" class="rt-target-card" :class="{ active: invoice.unit === 'Per Individu' }" :aria-pressed="invoice.unit === 'Per Individu'" @click="invoice.unit = 'Per Individu'">
                <strong>Per Individu</strong><small>Tagihan untuk warga</small>
              </button>
            </div>
          </fieldset>
          <fieldset v-if="!routineReviewId && invoice.unit === 'Per Individu'" class="rt-field rt-field-wide rt-target-field">
            <legend>Penerima</legend>
            <div class="rt-target-options">
              <button type="button" class="rt-target-card" :class="{ active: invoice.target === 'all' }" :aria-pressed="invoice.target === 'all'" @click="invoice.target = 'all'; invoice.selectedResidents = []">
                <strong>Semua Individu</strong><small>{{ residentSeeds.length }} warga terdaftar</small>
              </button>
              <button type="button" class="rt-target-card" :class="{ active: invoice.target === 'selected' }" :aria-pressed="invoice.target === 'selected'" @click="invoice.target = 'selected'">
                <strong>Individu Tertentu</strong><small>Pilih penerima</small>
              </button>
            </div>
            <div v-if="invoice.target === 'selected'" class="rt-selected-residents">
              <p>{{ selectedInvoiceResidents.length }} warga dipilih</p>
              <ul>
                <li v-for="resident in selectedInvoiceResidents" :key="resident.id">{{ resident.name }} · {{ resident.block }}</li>
              </ul>
              <button class="rt-button rt-button-secondary" type="button" @click="openResidentPicker('invoice')">+ Pilih Warga</button>
            </div>
          </fieldset>
          <div v-if="!routineReviewId" class="rt-target-total rt-field-wide">
            <span>Perkiraan total tagihan</span>
            <strong class="tabular-nums">{{ currency(invoiceTargetTotal) }}</strong>
          </div>
          <label v-if="!routineReviewId" class="rt-field rt-field-wide">Catatan (opsional)
            <textarea v-model="invoice.note" rows="2" maxlength="160" placeholder="Detail tambahan iuran"></textarea>
          </label>
        </div>
        <button class="rt-button rt-button-primary rt-full-button" type="submit">{{ routineReviewId ? 'Terbitkan Periode Ini' : editingBillId ? 'Simpan Perubahan' : 'Buat Tagihan' }}</button>
      </form>

      <section v-else-if="panel === 'resident-picker'" class="rt-sheet rt-routine-sheet" role="dialog" aria-modal="true" aria-labelledby="resident-picker-title">
        <div class="rt-sheet-handle" aria-hidden="true"></div>
        <header class="rt-sheet-header">
          <div>
            <h2 id="resident-picker-title">Pilih Warga</h2>
            <p>{{ selectedPickerResidents.length }} warga dipilih</p>
          </div>
          <button class="rt-icon-button" type="button" aria-label="Tutup pilihan warga" @click="closeResidentPicker"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
        </header>
        <label class="rt-search">
          <span class="visually-hidden">Cari nama atau blok warga</span>
          <i class="bi bi-search" aria-hidden="true"></i>
          <input v-model="residentSearch" type="search" placeholder="Cari nama, nomor KK, atau blok" />
        </label>
        <div class="rt-picker-list">
          <label v-for="resident in pickerResidents" :key="resident.id" class="rt-recipient-option">
            <input
              type="checkbox"
              :checked="(residentPickerOwner === 'routine' ? routineForm.selectedResidents : invoice.selectedResidents).includes(resident.id)"
              @change="toggleSelectedResident(residentPickerOwner, resident.id)"
            />
            <span><strong>{{ resident.name }}</strong><small>{{ resident.id }} · Blok {{ resident.block }}</small></span>
          </label>
          <p v-if="pickerResidents.length === 0" class="rt-empty">Tidak ada warga yang cocok dengan pencarian.</p>
        </div>
        <div class="rt-picker-footer">
          <span>Total tagihan</span>
          <strong class="tabular-nums">{{ currency(pickerTargetTotal) }}</strong>
          <button class="rt-button rt-button-primary" type="button" @click="closeResidentPicker">Selesai</button>
        </div>
      </section>
    </div>

    <div v-if="modal" class="rt-overlay rt-modal-overlay" :class="{ 'rt-confirm-overlay': modal === 'confirm-payment' || modal === 'delete-bill' || modal === 'delete-routine', 'rt-expense-overlay': modal === 'expense', 'rt-detail-overlay': modal === 'transaction' }" @click.self="closeModal">
      <section v-if="modal === 'confirm-payment' && selectedPayer && currentBill" class="rt-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <h2 id="confirm-title">Konfirmasi pembayaran</h2>
        <p>{{ selectedPayer.name }} · {{ selectedPayer.id }} · {{ currentBill.name }}</p>
        <strong class="rt-dialog-amount tabular-nums">{{ currency(currentBill.amount) }}</strong>
        <div class="rt-dialog-actions">
          <button class="rt-button rt-button-secondary" type="button" @click="closeModal">Batal</button>
          <button class="rt-button rt-button-primary" type="button" @click="confirmPayment">Ya, Lunas</button>
        </div>
      </section>

      <section v-else-if="modal === 'delete-bill' && currentBill" class="rt-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-bill-title">
        <h2 id="delete-bill-title">Hapus iuran ini?</h2>
        <p><strong>{{ currentBill.name }}</strong> akan dihapus dari daftar tagihan aktif dan tanggungan warga. Tindakan ini tidak dapat dibatalkan.</p>
        <div class="rt-dialog-actions">
          <button class="rt-button rt-button-secondary" type="button" @click="closeModal">Batal</button>
          <button class="rt-button rt-button-danger" type="button" @click="deleteCurrentBill">Hapus iuran</button>
        </div>
      </section>

      <section v-else-if="modal === 'delete-routine' && selectedRoutine" class="rt-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-routine-title">
        <h2 id="delete-routine-title">Hapus jadwal rutin?</h2>
        <p><strong>{{ selectedRoutine.name }}</strong> tidak akan diterbitkan lagi. Tagihan yang sudah terbit tetap tersimpan.</p>
        <div class="rt-dialog-actions">
          <button class="rt-button rt-button-secondary" type="button" @click="closeModal">Batal</button>
          <button class="rt-button rt-button-danger" type="button" @click="deleteRoutine">Hapus jadwal</button>
        </div>
      </section>

      <form v-else-if="modal === 'expense'" class="rt-dialog" role="dialog" aria-modal="true" aria-labelledby="expense-title" tabindex="-1" @submit.prevent="submitExpense">
        <h2 id="expense-title">Catat Pengeluaran Kas</h2>
        <p v-if="expenseError" class="rt-error" role="alert">{{ expenseError }}</p>
        <label class="rt-field">Keperluan
          <input v-model="expense.title" type="text" maxlength="70" required placeholder="Contoh: Perbaikan lampu jalan" />
        </label>
        <label class="rt-field">Nominal (Rp)
          <input :value="expense.amount" type="text" inputmode="numeric" pattern="[0-9.]*" required placeholder="250.000" @input="updateAmountInput($event, expense)" />
        </label>
        <label class="rt-field">Catatan
          <textarea v-model="expense.note" rows="2" maxlength="160" placeholder="Tambahkan keterangan"></textarea>
        </label>
        <div class="rt-dialog-actions">
          <button class="rt-button rt-button-secondary" type="button" @click="closeModal">Batal</button>
          <button class="rt-button rt-button-primary" type="submit">Simpan Pengeluaran</button>
        </div>
      </form>

      <section v-else-if="modal === 'transaction' && currentTransaction" class="rt-sheet rt-detail-drawer" role="dialog" aria-modal="true" aria-labelledby="transaction-title">
        <div class="rt-sheet-handle" aria-hidden="true"></div>
        <header class="rt-sheet-header">
          <h2 id="transaction-title">Detail Mutasi Kas</h2>
          <button class="rt-icon-button" type="button" aria-label="Tutup detail mutasi" @click="closeModal"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
        </header>
        <div class="rt-detail-lines">
          <div><span>Transaksi</span><strong>{{ currentTransaction.title }}</strong></div>
          <div><span>Jenis</span><strong>{{ currentTransaction.kind === 'income' ? 'Uang Masuk' : 'Pengeluaran' }}</strong></div>
          <div><span>Nominal</span><strong class="tabular-nums">{{ currency(currentTransaction.amount) }}</strong></div>
          <div><span>Waktu</span><strong>{{ dateLabel(currentTransaction.date) }}</strong></div>
          <div><span>Catatan</span><strong>{{ currentTransaction.note }}</strong></div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.iuran-shell {
  --rt-maroon: #7f1d1d;
  --rt-maroon-dark: #631515;
  --rt-maroon-soft: #fef2f2;
  --rt-cream: #faf7f2;
  --rt-ink: #1c1917;
  --rt-muted: #57534e;
  --rt-border: #e7e5e4;
  --rt-line: #f5f5f4;
  width: 100%;
  min-height: 100%;
  overflow: visible;
  background: var(--rt-cream);
  color: var(--rt-ink);
  font-family: Inter, system-ui, -apple-system, sans-serif;
  font-size: 12px;
}

.iuran-shell *,
.iuran-shell *::before,
.iuran-shell *::after {
  box-sizing: border-box;
}

.rt-main {
  display: grid;
  gap: 12px;
  padding: 12px 12px 28px;
}

.rt-card {
  border: 1px solid rgb(231 229 228 / 90%);
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 1px 2px rgb(0 0 0 / 4%);
}

.rt-cash-card {
  display: grid;
  gap: 10px;
  padding: 12px;
}

.rt-cash-heading,
.rt-stat-box,
.rt-pagination,
.rt-row-title,
.rt-sheet-header,
.rt-dialog-actions,
.rt-page-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.rt-cash-heading {
  color: var(--rt-muted);
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.045em;
  text-transform: uppercase;
}

.rt-compact-toggle {
  min-height: 44px;
  padding: 4px 8px;
  border: 1px solid var(--rt-border);
  border-radius: 8px;
  background: #fff;
  color: var(--rt-maroon);
  font-size: 10px;
  font-weight: 700;
}

.rt-balance {
  font-size: clamp(20px, 6vw, 24px);
  font-weight: 800;
  line-height: 1.1;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

.rt-stat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.rt-stat-box {
  min-width: 0;
  min-height: 45px;
  align-items: flex-start;
  flex-direction: column;
  gap: 3px;
  padding: 7px 9px;
  border-radius: 12px;
  font-size: 10px;
}

.rt-stat-box strong {
  font-size: 12px;
  overflow-wrap: anywhere;
}

.rt-stat-income {
  background: #ecfdf3;
  color: #166534;
}

.rt-stat-unpaid {
  background: #fffbeb;
  color: #854d0e;
}

.rt-stat-expense {
  background: #fef2f2;
  color: #991b1b;
}

.rt-ledger-summary {
  display: grid;
  gap: 9px;
  padding: 12px;
}

.rt-ledger-balance {
  display: grid;
  gap: 3px;
}

.rt-ledger-balance span {
  color: var(--rt-muted);
  font-size: 10px;
  font-weight: 700;
}

.rt-ledger-balance strong {
  color: var(--rt-maroon);
  font-size: 18px;
  font-weight: 800;
}

.rt-reminder {
  display: grid;
  gap: 9px;
  padding: 12px;
  border: 1px solid #f3d9a8;
  border-radius: 14px;
  background: #fffbeb;
}

.rt-reminder strong {
  display: block;
  font-size: 12px;
  line-height: 1.4;
}

.rt-reminder p {
  margin: 3px 0 0;
  color: var(--rt-muted);
  font-size: 11px;
}

.rt-reminder-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.rt-reminder-actions .rt-button-primary {
  grid-column: 1 / -1;
}

.rt-routine-carousel {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--rt-muted);
  font-size: 11px;
  font-weight: 700;
}

.rt-routine-carousel button {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 1px solid var(--rt-border);
  border-radius: 10px;
  background: #fff;
  color: var(--rt-maroon);
}

.rt-routine-carousel button:disabled {
  cursor: not-allowed;
  color: #a8a29e;
}

.rt-routine-sheet {
  max-height: min(82dvh, 760px);
}

.rt-routine-list,
.rt-picker-list {
  min-height: 0;
  flex: 1 1 auto;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--rt-border);
  border-radius: 12px;
  background: #fff;
}

.rt-routine-list {
  display: grid;
  align-content: start;
  gap: 1px;
}

.rt-routine-row {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px;
  border-bottom: 1px solid var(--rt-line);
}

.rt-routine-row:last-child {
  border-bottom: 0;
}

.rt-routine-copy {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.rt-routine-copy strong {
  overflow-wrap: anywhere;
  font-size: 12px;
}

.rt-routine-copy small {
  color: var(--rt-muted);
  font-size: 10px;
  line-height: 1.4;
}

.rt-routine-actions {
  display: flex;
  flex: 0 0 auto;
  gap: 4px;
}

.rt-icon-danger {
  color: #991b1b;
}

.rt-target-field {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.rt-target-field legend {
  margin-bottom: 6px;
  padding: 0;
  color: var(--rt-ink);
  font-size: 11px;
  font-weight: 700;
}

.rt-target-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.rt-target-card {
  display: grid;
  min-width: 0;
  min-height: 58px;
  align-content: center;
  gap: 3px;
  padding: 8px;
  border: 1px solid var(--rt-border);
  border-radius: 10px;
  background: #fff;
  color: var(--rt-ink);
  text-align: left;
}

.rt-target-card.active {
  border-color: var(--rt-maroon);
  background: var(--rt-maroon-soft);
  box-shadow: inset 0 0 0 1px var(--rt-maroon);
}

.rt-target-card strong {
  font-size: 11px;
}

.rt-target-card small {
  color: var(--rt-muted);
  font-size: 9px;
  line-height: 1.3;
}

.rt-selected-residents {
  display: grid;
  gap: 6px;
  margin-top: 8px;
  padding: 9px;
  border: 1px solid var(--rt-line);
  border-radius: 10px;
  background: #fff;
}

.rt-selected-residents p {
  margin: 0;
  color: var(--rt-muted);
  font-size: 10px;
}

.rt-selected-residents ul {
  display: grid;
  max-height: 82px;
  gap: 3px;
  overflow-y: auto;
  margin: 0;
  padding-left: 16px;
  color: var(--rt-ink);
  font-size: 10px;
}

.rt-selected-residents .rt-button {
  justify-self: start;
}

.rt-target-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 10px;
  border: 1px solid #ead8d5;
  border-radius: 10px;
  background: #fff8f6;
  color: var(--rt-muted);
  font-size: 10px;
}

.rt-target-total strong {
  color: var(--rt-maroon);
  font-size: 12px;
}

.rt-picker-list {
  max-height: min(42vh, 340px);
  flex: 0 1 auto;
}

.rt-picker-list .rt-recipient-option > input {
  width: 18px;
  min-width: 18px;
  height: 18px;
  accent-color: var(--rt-maroon);
}

.rt-picker-footer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 7px 10px;
  padding-top: 2px;
  color: var(--rt-muted);
  font-size: 10px;
}

.rt-picker-footer strong {
  color: var(--rt-maroon);
  font-size: 13px;
}

.rt-picker-footer .rt-button {
  grid-column: 1 / -1;
}

.rt-button {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 12px;
  border: 1px solid transparent;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.25;
  text-align: center;
  transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
}

.rt-button:active,
.rt-seg-btn:active,
.rt-chip:active,
.rt-ledger-row:active,
.rt-page-actions button:active {
  transform: translateY(1px);
}

.rt-button-primary {
  background: var(--rt-maroon);
  color: #fff;
}

.rt-button-primary:hover {
  background: var(--rt-maroon-dark);
}

.rt-button-primary:disabled,
.rt-button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.rt-button-secondary {
  border-color: var(--rt-border);
  background: #fff;
  color: var(--rt-ink);
}

.rt-button-secondary:hover:not(:disabled),
.rt-compact-toggle:hover,
.rt-icon-button:hover {
  border-color: #a8a29e;
  background: #fafaf9;
}

.rt-button-danger {
  background: #991b1b;
  color: #fff;
}

.rt-button-danger:hover:not(:disabled) {
  background: #7f1d1d;
}

.rt-button-confirm {
  min-height: 44px;
  padding-inline: 9px;
  background: #15803d;
  color: #fff;
}

.rt-button-confirm:hover {
  background: #166534;
}

.rt-segmented {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  border: 1px solid rgb(231 229 228 / 90%);
  border-radius: 12px;
  background: #fff;
}

.rt-seg-btn {
  min-width: 0;
  min-height: 44px;
  padding: 6px 4px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--rt-muted);
  font-size: 11px;
  font-weight: 700;
  line-height: 1.2;
}

.rt-seg-btn.active {
  background: var(--rt-maroon);
  color: #fff;
}

.rt-seg-btn:hover:not(.active) {
  background: #f5f5f4;
  color: var(--rt-ink);
}

.rt-error,
.rt-empty {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 1.45;
}

.rt-error {
  background: #fef2f2;
  color: #991b1b;
}

.rt-empty {
  padding: 18px 12px;
  color: var(--rt-muted);
  text-align: center;
}

.rt-list-section {
  display: grid;
  min-width: 0;
  gap: 9px;
}

.rt-search {
  display: flex;
  min-height: 44px;
  align-items: center;
  gap: 8px;
  padding: 0 11px;
  border: 1px solid var(--rt-border);
  border-radius: 11px;
  background: #fff;
  color: var(--rt-muted);
}

.rt-search input {
  width: 100%;
  min-width: 0;
  min-height: 42px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--rt-ink);
  font-size: 12px;
}

.rt-search:focus-within {
  outline: 3px solid #7f1d1d;
  outline-offset: 2px;
}

.rt-chip-row {
  display: flex;
  min-width: 0;
  gap: 6px;
  overflow-x: auto;
  padding: 1px 0 3px;
  scrollbar-width: none;
}

.rt-chip-row::-webkit-scrollbar {
  display: none;
}

.rt-chip {
  min-height: 44px;
  flex: 0 0 auto;
  padding: 5px 11px;
  border: 1px solid var(--rt-border);
  border-radius: 999px;
  background: #fff;
  color: var(--rt-muted);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.rt-chip.active {
  border-color: var(--rt-maroon);
  background: var(--rt-maroon);
  color: #fff;
}

.rt-chip:hover:not(.active) {
  border-color: #a8a29e;
  background: #fafaf9;
}

.rt-ledger {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--rt-border);
  border-radius: 14px;
  background: #fff;
}

.rt-ledger-row {
  display: flex;
  width: 100%;
  height: 58px;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: 0;
  border-bottom: 1px solid var(--rt-line);
  background: #fff;
  color: var(--rt-ink);
  text-align: left;
}

.rt-ledger-row:last-of-type {
  border-bottom: 1px solid var(--rt-line);
}

.rt-ledger-row:hover {
  background: #fafaf9;
}

.rt-row-copy {
  display: grid;
  min-width: 0;
  flex: 1 1 auto;
  gap: 3px;
}

.rt-row-title {
  min-width: 0;
  justify-content: flex-start;
  gap: 5px;
  overflow: hidden;
  white-space: nowrap;
}

.rt-row-title strong {
  overflow: hidden;
  font-size: 11px;
  font-weight: 750;
  text-overflow: ellipsis;
}

.rt-badge {
  flex: 0 0 auto;
  padding: 3px 5px;
  border-radius: 5px;
  background: #f5f5f4;
  color: #44403c;
  font-size: 9px;
  font-weight: 700;
}

.rt-badge-routine {
  background: var(--rt-maroon-soft);
  color: var(--rt-maroon-dark);
}

.rt-row-copy > small {
  overflow: hidden;
  color: var(--rt-muted);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-row-side {
  display: flex;
  min-width: 69px;
  flex: 0 0 auto;
  align-items: flex-end;
  flex-direction: column;
  gap: 2px;
}

.rt-row-side > strong {
  max-width: 100%;
  overflow: hidden;
  font-size: 11px;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-row-side > small {
  color: var(--rt-muted);
  font-size: 9px;
}

.rt-progress {
  width: 44px;
  height: 5px;
  overflow: hidden;
  border-radius: 9px;
  background: #e7e5e4;
}

.rt-progress span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #15803d;
}

.rt-chevron {
  flex: 0 0 auto;
  color: #78716c;
  font-size: 10px;
}

.rt-status {
  display: inline-flex;
  min-height: 24px;
  align-items: center;
  padding: 3px 6px;
  border-radius: 6px;
  font-size: 9px;
  font-weight: 750;
  white-space: nowrap;
}

.rt-status-pending {
  background: #fef3c7;
  color: #854d0e;
}

.rt-status-paid {
  background: #dcfce7;
  color: #166534;
}

.rt-status-out {
  background: #fee2e2;
  color: #991b1b;
}

.rt-money-in {
  color: #166534;
}

.rt-money-out {
  color: #991b1b;
}

.rt-pagination {
  min-height: 52px;
  gap: 6px;
  padding: 5px 10px;
  border-top: 1px solid var(--rt-line);
  background: #fafaf9;
  color: var(--rt-muted);
  font-size: 10px;
  justify-content: center;
}

.rt-page-actions {
  min-width: 132px;
  justify-content: center;
  gap: 8px;
}

.rt-page-actions span {
  min-width: 34px;
  text-align: center;
  color: var(--rt-ink);
  font-size: 11px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}

.rt-page-actions button {
  min-height: 44px;
  width: 44px;
  padding: 0;
  justify-content: center;
  border: 1px solid var(--rt-border);
  border-radius: 9px;
  background: #fff;
  color: var(--rt-maroon);
  font-size: 16px;
  font-weight: 700;
}

.rt-page-actions button:hover:not(:disabled) {
  background: var(--rt-maroon-soft);
}

.rt-page-actions button:disabled {
  cursor: not-allowed;
  color: #a8a29e;
}

.rt-overlay {
  position: absolute;
  z-index: 30;
  inset: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 12px;
  background: rgb(28 25 23 / 58%);
}

.rt-overlay.rt-drawer-overlay {
  position: fixed;
  top: 0;
  right: auto;
  bottom: 68px;
  left: 50%;
  width: min(100vw, 412px);
  transform: translateX(-50%);
  align-items: flex-end;
  justify-content: center;
  padding: 0;
  background: rgb(28 25 23 / 32%);
}

.rt-sheet {
  display: flex;
  width: min(100%, 450px);
  max-height: min(82dvh, 760px);
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
  padding: 8px 12px max(14px, env(safe-area-inset-bottom));
  border-radius: 18px 18px 12px 12px;
  background: var(--rt-cream);
  box-shadow: 0 -8px 30px rgb(0 0 0 / 18%);
}

.rt-sheet.rt-bill-drawer {
  width: min(100%, 450px);
  height: min(82dvh, 760px);
  max-height: calc(100dvh - 68px);
  flex: 0 0 auto;
  border-top: 1px solid var(--rt-border);
  border-radius: 18px 18px 0 0;
  animation: rt-drawer-rise 160ms ease-out both;
}

.rt-sheet.rt-family-drawer {
  width: min(100%, 450px);
  height: auto;
  max-height: min(50dvh, 440px);
  flex: 0 0 auto;
  border-top: 1px solid var(--rt-border);
  border-radius: 18px 18px 0 0;
  animation: rt-drawer-rise 160ms ease-out both;
}

.rt-sheet.rt-detail-drawer {
  width: min(100%, 450px);
  height: auto;
  max-height: min(60dvh, 520px);
  flex: 0 0 auto;
  border-top: 1px solid var(--rt-border);
  border-radius: 18px 18px 0 0;
  animation: rt-drawer-rise 160ms ease-out both;
}

.rt-sheet > * {
  flex-shrink: 0;
}

.rt-payer-list,
.rt-form-grid,
.rt-family-bills {
  min-height: 0;
  flex: 1 1 auto;
}

.rt-sheet-handle {
  width: 36px;
  height: 4px;
  flex: 0 0 auto;
  align-self: center;
  border-radius: 4px;
  background: #d6d3d1;
}

.rt-sheet-header {
  min-width: 0;
  align-items: flex-start;
  gap: 8px;
}

.rt-sheet-header > div {
  min-width: 0;
}

.rt-sheet-header h2,
.rt-dialog h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 750;
  line-height: 1.3;
}

.rt-sheet-header p {
  margin: 3px 0 0;
  color: var(--rt-muted);
  font-size: 11px;
  line-height: 1.4;
}

.rt-icon-button {
  display: grid;
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid var(--rt-border);
  border-radius: 10px;
  background: #fff;
  color: var(--rt-ink);
}

.rt-icon-button:active,
.rt-compact-toggle:active,
.rt-fab-action:active,
.rt-family-bill:active {
  transform: translateY(1px);
}

.rt-sheet-summary {
  display: grid;
  gap: 3px;
  padding: 10px;
  border-radius: 11px;
  background: #fff;
}

.rt-sheet-summary strong {
  color: var(--rt-maroon);
  font-size: 18px;
}

.rt-sheet-summary span,
.rt-sheet-summary p {
  margin: 0;
  color: var(--rt-muted);
  font-size: 11px;
}

.rt-settlement-summary {
  display: grid;
  flex: 0 0 auto;
  gap: 6px;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: 11px;
}

.rt-settlement-overdue {
  border-color: #f3d9a8;
  background: #fffbeb;
}

.rt-settlement-complete {
  border-color: #bbf7d0;
  background: #f0fdf4;
}

.rt-settlement-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.rt-settlement-heading > strong {
  font-size: 12px;
}

.rt-settlement-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.rt-settlement-metrics > div {
  display: grid;
  min-width: 0;
  gap: 2px;
}

.rt-settlement-metrics span {
  color: var(--rt-muted);
  font-size: 10px;
}

.rt-settlement-metrics strong {
  overflow-wrap: anywhere;
  font-size: 12px;
  font-weight: 750;
}

.rt-settlement-outstanding {
  color: var(--rt-maroon);
}

.rt-bill-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.rt-payer-list {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--rt-border);
  border-radius: 12px;
  background: #fff;
}

.rt-payer-row {
  display: flex;
  min-height: 58px;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  border-bottom: 1px solid var(--rt-line);
}

.rt-payer-row:last-child {
  border-bottom: 0;
}

.rt-family-bill input {
  width: 18px;
  height: 18px;
  accent-color: var(--rt-maroon);
}

.rt-payer-avatar {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: var(--rt-maroon-soft);
  color: var(--rt-maroon);
  font-size: 12px;
  font-weight: 750;
}

.rt-payer-copy {
  display: grid;
  min-width: 0;
  flex: 1;
  gap: 2px;
}

.rt-payer-copy strong {
  overflow: hidden;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-payer-copy small {
  color: var(--rt-muted);
  font-size: 10px;
}

.rt-form-grid {
  display: grid;
  min-height: 0;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  overflow-y: auto;
  padding: 2px;
}

.rt-form-sheet {
  gap: 8px;
}

.rt-form-sheet .rt-form-grid {
  gap: 7px 8px;
}

.rt-field {
  display: grid;
  min-width: 0;
  gap: 5px;
  color: var(--rt-ink);
  font-size: 11px;
  font-weight: 700;
}

.rt-field-hint {
  margin: 0;
  color: var(--rt-muted);
  font-size: 10px;
  font-weight: 400;
  line-height: 1.4;
}

.rt-recipient-field {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.rt-recipient-field legend {
  padding: 0;
  font-size: 11px;
  font-weight: 700;
}

.rt-recipient-list {
  max-height: min(180px, 30vh);
  overflow-y: auto;
  border: 1px solid var(--rt-border);
  border-radius: 10px;
  background: #fff;
}

.rt-recipient-option {
  display: flex;
  min-height: 44px;
  align-items: center;
  gap: 9px;
  padding: 6px 9px;
  border-bottom: 1px solid var(--rt-line);
  font-weight: 400;
}

.rt-recipient-option:last-child {
  border-bottom: 0;
}

.rt-recipient-option:hover,
.rt-recipient-option:active {
  background: #fafaf9;
}

.rt-recipient-option:focus-within {
  outline: 2px solid var(--rt-maroon);
  outline-offset: -2px;
}

.rt-field .rt-recipient-option input {
  width: 18px;
  min-width: 18px;
  height: 18px;
  min-height: 18px;
  flex: 0 0 18px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  accent-color: var(--rt-maroon);
}

.rt-recipient-option span {
  display: grid;
  min-width: 0;
  gap: 2px;
}

.rt-recipient-option strong {
  overflow: hidden;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-recipient-option small {
  color: var(--rt-muted);
  font-size: 10px;
}

.rt-field-wide {
  grid-column: 1 / -1;
}

.rt-field input,
.rt-field select,
.rt-field textarea {
  width: 100%;
  min-width: 0;
  min-height: 44px;
  padding: 9px 10px;
  border: 1px solid var(--rt-border);
  border-radius: 9px;
  background: #fff;
  color: var(--rt-ink);
  font-size: 12px;
  font-weight: 400;
}

.rt-field textarea {
  min-height: 62px;
  resize: vertical;
}

.rt-full-button {
  width: 100%;
  flex: 0 0 auto;
}

.rt-family-bills {
  min-height: 0;
  overflow-y: auto;
  border: 1px solid var(--rt-border);
  border-radius: 12px;
  background: #fff;
}

.rt-family-bill {
  display: grid;
  min-height: 62px;
  grid-template-columns: 24px minmax(0, 1fr) auto;
  align-items: center;
  gap: 7px;
  padding: 7px 9px;
  border-bottom: 1px solid var(--rt-line);
}

.rt-family-bill:last-child {
  border-bottom: 0;
}

.rt-family-bill:hover {
  background: #fafaf9;
}

.rt-family-bill span {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.rt-family-bill span strong {
  overflow: hidden;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-family-bill small {
  color: var(--rt-muted);
  font-size: 10px;
}

.rt-family-bill > strong {
  font-size: 11px;
}

.rt-modal-overlay {
  z-index: 40;
  align-items: center;
}

.rt-modal-overlay.rt-confirm-overlay {
  position: fixed;
  top: 0;
  right: auto;
  bottom: 68px;
  left: 50%;
  width: min(100vw, 412px);
  transform: translateX(-50%);
}

.rt-modal-overlay.rt-expense-overlay {
  position: fixed;
  top: 0;
  right: auto;
  bottom: 68px;
  left: 50%;
  width: min(100vw, 412px);
  transform: translateX(-50%);
  align-items: center;
  padding: 12px;
}

.rt-expense-overlay .rt-dialog {
  max-height: calc(100% - 24px);
  overscroll-behavior: contain;
}

.rt-modal-overlay.rt-detail-overlay {
  position: fixed;
  top: 0;
  right: auto;
  bottom: 68px;
  left: 50%;
  width: min(100vw, 412px);
  transform: translateX(-50%);
  align-items: flex-end;
  padding: 0;
  background: rgb(28 25 23 / 32%);
}

.rt-dialog {
  display: grid;
  width: min(100%, 410px);
  max-height: calc(100dvh - 32px);
  gap: 12px;
  overflow-y: auto;
  padding: 16px;
  border: 1px solid var(--rt-border);
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 12px 32px rgb(0 0 0 / 20%);
}

.rt-dialog > p {
  margin: 0;
  color: var(--rt-muted);
  font-size: 12px;
}

.rt-dialog-amount {
  color: var(--rt-maroon);
  font-size: 20px;
}

.rt-dialog-actions {
  justify-content: flex-end;
  gap: 8px;
  margin-top: 2px;
}

.rt-detail-lines {
  display: grid;
  gap: 0;
}

.rt-detail-lines > div {
  display: flex;
  min-height: 38px;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid var(--rt-line);
  font-size: 11px;
}

.rt-detail-lines > div:last-child {
  align-items: flex-start;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  padding: 8px 0;
  border-bottom: 0;
}

.rt-detail-lines span {
  color: var(--rt-muted);
}

.rt-detail-lines strong {
  max-width: 65%;
  text-align: right;
  overflow-wrap: anywhere;
}

.rt-fab-wrap {
  position: fixed;
  z-index: 20;
  right: max(16px, calc((100vw - 412px) / 2 + 16px));
  bottom: calc(68px + env(safe-area-inset-bottom) + 12px);
  display: flex;
  flex-direction: column-reverse;
  align-items: flex-end;
  gap: 8px;
}

.rt-fab-btn {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border: 0;
  border-radius: 16px;
  background: var(--rt-maroon);
  box-shadow: 0 5px 14px rgb(127 29 29 / 25%);
  color: #fff;
  font-size: 18px;
}

.rt-fab-btn:hover {
  background: var(--rt-maroon-dark);
}

.rt-fab-btn:active {
  transform: translateY(1px);
}

.rt-fab-menu {
  display: grid;
  width: max-content;
  max-width: calc(100vw - 32px);
  gap: 6px;
}

.rt-fab-action {
  display: flex;
  min-height: 44px;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border: 1px solid var(--rt-border);
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 4px 12px rgb(0 0 0 / 10%);
  color: var(--rt-ink);
  font-size: 12px;
  font-weight: 700;
  text-align: left;
}

.rt-fab-action i {
  color: var(--rt-maroon);
  font-size: 15px;
}

.rt-fab-action:hover {
  border-color: #a8a29e;
  background: #fafaf9;
}

@keyframes rt-drawer-rise {
  from {
    opacity: 0.9;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (min-width: 600px) {
  .rt-main {
    gap: 14px;
    padding: 16px 18px 32px;
  }

  .rt-reminder {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
  }

  .rt-overlay {
    align-items: center;
  }

  .rt-sheet {
    max-height: min(84dvh, 760px);
    border-radius: 18px;
  }

  .rt-fab-wrap {
    bottom: calc(68px + env(safe-area-inset-bottom) + 16px);
  }
}

@media (max-width: 360px) {
  .rt-main {
    gap: 10px;
    padding-inline: 9px;
  }

  .rt-seg-btn {
    font-size: 10px;
  }

  .rt-ledger-row {
    gap: 5px;
    padding-inline: 7px;
  }

  .rt-row-side {
    min-width: 64px;
  }

  .rt-row-side > strong {
    font-size: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .iuran-shell *,
  .iuran-shell *::before,
  .iuran-shell *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }

  .rt-sheet.rt-bill-drawer {
    animation: none;
  }
}
</style>
