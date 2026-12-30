import client from '../client'

export const CURRENCY_SYMBOLS = {
  INR: '₹',
  NPR: 'रू ',
  BTN: 'Nu. ',
  USD: '$',
  ALL: '₹',
}

export const formatMoney = (val, currency = 'INR', hideZero = false) => {
  const num = Number(val || 0)
  if (hideZero && Math.abs(num) < 0.005) return ''
  const sym = CURRENCY_SYMBOLS[String(currency || 'INR').toUpperCase()] || '₹'
  const sign = num < 0 ? '-' : ''
  return `${sign}${sym}${Math.abs(num).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export const formatDisplayDate = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

// Journal & Account Heads
export const getJournalEntries = (params = {}) =>
  client.get('/admin/journal-entries', { params })

export const createJournalEntry = (data) =>
  client.post('/admin/journal-entries', data)

export const recordGatewaySettlement = (data) =>
  client.post('/admin/journal-entries/gateway-settlement', data)

export const deleteJournalEntry = (id) =>
  client.delete(`/admin/journal-entries/${id}`)

export const syncJournalEntries = () =>
  client.post('/admin/journal-entries/sync')

export const getAccountHeads = () =>
  client.get('/admin/account-heads')

export const createAccountHead = (data) =>
  client.post('/admin/account-heads', data)

// Core Accounting Statements
export const getGeneralLedger = (params = {}) =>
  client.get('/admin/accounting/ledger', { params })

export const getTrialBalance = (params = {}) =>
  client.get('/admin/accounting/trial-balance', { params })

export const getProfitAndLoss = (params = {}) =>
  client.get('/admin/accounting/profit-loss', { params })

export const getBalanceSheet = (params = {}) =>
  client.get('/admin/accounting/balance-sheet', { params })

// Cash Flow & Fund Flow
export const getCashFlow = (params = {}) =>
  client.get('/admin/accounting/cash-flow', { params })

export const getFundFlow = (params = {}) =>
  client.get('/admin/accounting/fund-flow', { params })

// Bank Reconciliation Statement (BRS)
export const getBrs = (params = {}) =>
  client.get('/admin/accounting/brs', { params })

export const createBankStatementEntry = (data) =>
  client.post('/admin/accounting/brs/statement', data)

export const importBankStatementCsv = (formData) =>
  client.post('/admin/accounting/brs/import-csv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })

export const deleteBankStatementEntry = (id) =>
  client.delete(`/admin/accounting/brs/statement/${id}`)

export const toggleIgnoreBankStatementEntry = (id) =>
  client.post(`/admin/accounting/brs/statement/${id}/ignore`)

export const matchBrsEntry = (data) =>
  client.post('/admin/accounting/brs/match', data)

export const unmatchBrsEntry = (statementId) =>
  client.post(`/admin/accounting/brs/unmatch/${statementId}`)

export const toggleLineReconciled = (data) =>
  client.post('/admin/accounting/brs/toggle-reconciled', data)

export const postBrsToJournal = (statementId, data) =>
  client.post(`/admin/accounting/brs/statement/${statementId}/post-journal`, data)
