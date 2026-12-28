import client from '../client'

export const getJournalEntries = (params = {}) =>
  client.get('/admin/journal-entries', { params })

export const createJournalEntry = (data) =>
  client.post('/admin/journal-entries', data)

export const deleteJournalEntry = (id) =>
  client.delete(`/admin/journal-entries/${id}`)

export const syncJournalEntries = () =>
  client.post('/admin/journal-entries/sync')

export const getAccountHeads = () =>
  client.get('/admin/account-heads')

export const createAccountHead = (data) =>
  client.post('/admin/account-heads', data)

export const getGeneralLedger = (params = {}) =>
  client.get('/admin/accounting/ledger', { params })

export const getTrialBalance = (params = {}) =>
  client.get('/admin/accounting/trial-balance', { params })

export const getProfitAndLoss = (params = {}) =>
  client.get('/admin/accounting/profit-loss', { params })

export const getBalanceSheet = (params = {}) =>
  client.get('/admin/accounting/balance-sheet', { params })

