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

