import React, { useEffect, useState } from 'react'
import {
  getBrs,
  createBankStatementEntry,
  importBankStatementCsv,
  deleteBankStatementEntry,
  toggleIgnoreBankStatementEntry,
  matchBrsEntry,
  unmatchBrsEntry,
  toggleLineReconciled,
  postBrsToJournal,
  formatMoney,
  formatDisplayDate,
} from '../../../api/admin/journal'

const BrsTab = () => {
  const [data, setData] = useState(null)
  const [bankId, setBankId] = useState('')
  const [asOfDate, setAsOfDate] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [manualStmtBal, setManualStmtBal] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  // Add manual bank statement row modal
  const [showAddModal, setShowAddModal] = useState(false)
  const [stmtForm, setStmtForm] = useState({
    txn_date: new Date().toISOString().slice(0, 10),
    description: '',
    reference_no: '',
    debit: '',
    credit: '',
    running_balance: '',
  })

  // Post to Journal modal (for unmatched bank rows like Bank Charges, Interest, direct NEFT)
  const [postRow, setPostRow] = useState(null)
  const [postHeadId, setPostHeadId] = useState('')
  const [postNarration, setPostNarration] = useState('')
  const [posting, setPosting] = useState(false)

  // CSV uploading
  const [uploading, setUploading] = useState(false)

  const notify = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 4000)
  }

  const fetchBrs = async () => {
    setLoading(true)
    setError('')
    try {
      const params = { currency }
      if (bankId) params.bank_account_head_id = bankId
      if (asOfDate) params.as_of_date = asOfDate
      if (manualStmtBal !== '') params.statement_balance = manualStmtBal

      const res = await getBrs(params)
      if (res.data?.success) {
        const d = res.data.data
        setData(d)
        if (!bankId && d?.selected_bank?.id) {
          setBankId(String(d.selected_bank.id))
        }
      } else {
        setError(res.data?.message || 'Failed to load BRS.')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load BRS.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBrs()
  }, [bankId, asOfDate, currency])

  const handleAddStmtRow = async (e) => {
    e.preventDefault()
    if (!bankId) return
    try {
      const res = await createBankStatementEntry({
        bank_account_head_id: Number(bankId),
        txn_date: stmtForm.txn_date,
        description: stmtForm.description.trim(),
        reference_no: stmtForm.reference_no.trim() || null,
        currency,
        debit: parseFloat(stmtForm.debit) || 0,
        credit: parseFloat(stmtForm.credit) || 0,
        running_balance: stmtForm.running_balance !== '' ? parseFloat(stmtForm.running_balance) : null,
      })
      if (res.data?.success) {
        setShowAddModal(false)
        setStmtForm({
          txn_date: new Date().toISOString().slice(0, 10),
          description: '',
          reference_no: '',
          debit: '',
          credit: '',
          running_balance: '',
        })
        notify('Bank statement row added.')
        fetchBrs()
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add bank statement row.')
    }
  }

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !bankId) return
    setUploading(true)
    setError('')
    try {
      const fd = new FormData()
      fd.append('bank_account_head_id', bankId)
      fd.append('currency', currency)
      fd.append('file', file)
      const res = await importBankStatementCsv(fd)
      notify(res.data?.message || 'CSV imported.')
      fetchBrs()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to import CSV.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleMatch = async (statementId, journalLineId) => {
    try {
      await matchBrsEntry({ statement_id: statementId, journal_line_id: journalLineId })
      notify('Matched & marked cleared.')
      fetchBrs()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to match entries.')
    }
  }

  const handleUnmatch = async (statementId) => {
    try {
      await unmatchBrsEntry(statementId)
      notify('Entry unmatched.')
      fetchBrs()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to unmatch.')
    }
  }

  const handleToggleCleared = async (lineId, isCleared) => {
    try {
      await toggleLineReconciled({
        journal_line_id: lineId,
        is_reconciled: isCleared,
        reconciled_date: asOfDate || new Date().toISOString().slice(0, 10),
      })
      notify(isCleared ? 'Marked cleared in bank.' : 'Marked uncleared.')
      fetchBrs()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update clearance status.')
    }
  }

  const handleDeleteStmt = async (id) => {
    if (!window.confirm('Delete this bank statement row?')) return
    try {
      await deleteBankStatementEntry(id)
      notify('Bank statement row deleted.')
      fetchBrs()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete row.')
    }
  }

  const handleIgnoreStmt = async (id) => {
    try {
      await toggleIgnoreBankStatementEntry(id)
      fetchBrs()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update row.')
    }
  }

  const handlePostToJournal = async (e) => {
    e.preventDefault()
    if (!postRow || !postHeadId) return
    setPosting(true)
    try {
      const res = await postBrsToJournal(postRow.id, {
        counter_account_head_id: Number(postHeadId),
        narration: postNarration.trim() || undefined,
      })
      if (res.data?.success) {
        setPostRow(null)
        setPostHeadId('')
        setPostNarration('')
        notify('Posted to Journal & marked reconciled!')
        fetchBrs()
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post to journal.')
    } finally {
      setPosting(false)
    }
  }

  const sum = data?.summary
  const currencies = data?.currencies || ['INR']
  const bankAccounts = data?.bank_accounts || []
  const counterHeads = data?.counter_heads || []
  const unmatched = data?.unmatched_statement_rows || []
  const matched = data?.matched_statement_rows || []
  const suggestions = data?.suggestions || {}
  const unclearedDeposits = data?.uncleared_deposits || []
  const unclearedPayments = data?.uncleared_payments || []
  const clearedLines = data?.cleared_lines || []

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="pb-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-[#1e3e6b] text-white text-xs font-black flex items-center justify-center">
              BRS
            </span>
            <span>Bank Reconciliation Statement (BRS)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Match your software bank ledger against your real bank statement and post missing charges/deposits straight to Journal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer">
            {uploading ? 'Importing...' : '↑ Import Bank CSV'}
            <input type="file" accept=".csv,.txt" onChange={handleCsvUpload} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#1e3e6b] hover:bg-[#163055] text-white cursor-pointer"
          >
            + Add Bank Row
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
          {toast}
        </div>
      )}
      {error && (
        <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Bank / Clearing Account</label>
          <select
            value={bankId}
            onChange={(e) => setBankId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            {bankAccounts.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} - {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">As of Date</label>
          <input
            type="date"
            value={asOfDate}
            onChange={(e) => setAsOfDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Currency</label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            {currencies.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Actual Bank Closing Bal.</label>
          <input
            type="number"
            step="0.01"
            placeholder="Auto from CSV/rows"
            value={manualStmtBal}
            onChange={(e) => setManualStmtBal(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          />
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={fetchBrs}
            className="w-full px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
          >
            Recalculate BRS
          </button>
        </div>
      </div>

      {/* Reconciliation Bridge Card */}
      {sum && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 bg-[#1e3e6b] text-white flex items-center justify-between">
            <span className="font-black text-xs uppercase tracking-wider">Reconciliation Summary</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                sum.is_reconciled ? 'bg-emerald-400/20 text-emerald-100' : 'bg-amber-400/25 text-amber-100'
              }`}
            >
              {sum.is_reconciled ? '✓ Fully Reconciled' : 'Pending Reconciliation'}
            </span>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="px-5 py-2.5 flex justify-between font-bold text-slate-800">
              <span>Balance as per Software Bank Book</span>
              <span>{formatMoney(sum.book_balance, currency)}</span>
            </div>
            <div className="px-5 py-2 flex justify-between text-emerald-700">
              <span>(+) Unpresented Payments (in software, not yet debited by bank)</span>
              <span className="font-bold">+{formatMoney(sum.uncleared_payments_total, currency)}</span>
            </div>
            <div className="px-5 py-2 flex justify-between text-rose-700">
              <span>(−) Uncleared Deposits (in software, not yet credited by bank)</span>
              <span className="font-bold">−{formatMoney(sum.uncleared_deposits_total, currency)}</span>
            </div>
            <div className="px-5 py-2 flex justify-between text-emerald-700">
              <span>(+) Unrecorded Bank Credits (on bank statement, not yet in software)</span>
              <span className="font-bold">+{formatMoney(sum.unmatched_bank_credits_total, currency)}</span>
            </div>
            <div className="px-5 py-2 flex justify-between text-rose-700">
              <span>(−) Unrecorded Bank Debits / Charges (on bank statement, not yet in software)</span>
              <span className="font-bold">−{formatMoney(sum.unmatched_bank_debits_total, currency)}</span>
            </div>
            <div className="px-5 py-2.5 bg-slate-50 flex justify-between font-black text-slate-900">
              <span>Expected Bank Balance</span>
              <span>{formatMoney(sum.expected_bank_balance, currency)}</span>
            </div>
            <div className="px-5 py-2.5 flex justify-between font-black text-[#1e3e6b]">
              <span>Actual Bank Statement Balance</span>
              <span>{formatMoney(sum.statement_balance, currency)}</span>
            </div>
            <div
              className={`px-5 py-3 flex justify-between font-black text-sm ${
                Math.abs(sum.unreconciled_difference) < 0.01 ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
              }`}
            >
              <span>Unreconciled Difference</span>
              <span>{formatMoney(sum.unreconciled_difference, currency)}</span>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center text-slate-400 text-xs font-semibold">Loading BRS data...</div>
      ) : (
        <div className="space-y-6">
          {/* Unmatched Bank Statement Rows */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3 bg-amber-50 border-b border-amber-200/70 flex items-center justify-between">
              <span className="text-xs font-black text-amber-800 uppercase tracking-wider">
                Unmatched Bank Statement Rows ({unmatched.length})
              </span>
              <span className="text-[11px] text-amber-700 font-semibold">
                Match to a software line or click &ldquo;Post to Journal&rdquo; for bank charges / direct deposits.
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Date</th>
                    <th className="px-4 py-2.5 text-left">Description / Ref</th>
                    <th className="px-4 py-2.5 text-right">Withdrawal (Dr)</th>
                    <th className="px-4 py-2.5 text-right">Deposit (Cr)</th>
                    <th className="px-4 py-2.5 text-left">Match / Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {unmatched.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-400 italic">
                        No unmatched bank statement rows. Upload a CSV or add rows manually above.
                      </td>
                    </tr>
                  ) : (
                    unmatched.map((row) => {
                      const sug = suggestions[row.id]
                      return (
                        <tr key={row.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-semibold text-slate-700 whitespace-nowrap">
                            {formatDisplayDate(row.txn_date)}
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-slate-800">{row.description}</div>
                            {row.reference_no && (
                              <div className="text-[10px] font-mono text-slate-400">Ref: {row.reference_no}</div>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right font-bold text-rose-700">
                            {formatMoney(row.debit, currency, true)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-bold text-emerald-700">
                            {formatMoney(row.credit, currency, true)}
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {sug && (
                                <button
                                  type="button"
                                  onClick={() => handleMatch(row.id, sug.journal_line_id)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 cursor-pointer"
                                  title={`Match with ${sug.entry_number} (${formatDisplayDate(sug.entry_date)})`}
                                >
                                  ✓ Match {sug.entry_number}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setPostRow(row)
                                  setPostNarration(row.description)
                                  const defaultHead = counterHeads.find((h) =>
                                    row.debit > 0 ? h.name === 'Bank Charges' : h.name === 'Bank Interest Income'
                                  )
                                  setPostHeadId(defaultHead ? String(defaultHead.id) : '')
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#1e3e6b] text-white text-[10px] font-bold hover:bg-[#163055] cursor-pointer"
                              >
                                Post to Journal
                              </button>
                              <button
                                type="button"
                                onClick={() => handleIgnoreStmt(row.id)}
                                className="px-2 py-1 rounded-lg border border-slate-200 text-slate-500 text-[10px] font-bold hover:bg-slate-100 cursor-pointer"
                              >
                                Ignore
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteStmt(row.id)}
                                className="px-2 py-1 rounded-lg text-rose-500 text-[10px] font-bold hover:bg-rose-50 cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Software Book Lines: Uncleared vs Cleared */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Uncleared Deposits */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 flex justify-between items-center">
                <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
                  Uncleared Deposits ({unclearedDeposits.length})
                </span>
                <span className="text-xs font-black text-emerald-700">
                  {formatMoney(sum?.uncleared_deposits_total, currency)}
                </span>
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto text-xs">
                {unclearedDeposits.length === 0 ? (
                  <div className="px-4 py-6 text-center text-slate-400 italic">All deposits cleared.</div>
                ) : (
                  unclearedDeposits.map((line) => (
                    <div key={line.line_id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-800">{formatDisplayDate(line.entry_date)} · {line.entry_number}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">{line.narration}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-black text-emerald-700">{formatMoney(line.debit, currency)}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleCleared(line.line_id, true)}
                          className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold hover:bg-emerald-100 cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Uncleared Payments */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 flex justify-between items-center">
                <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
                  Unpresented Payments ({unclearedPayments.length})
                </span>
                <span className="text-xs font-black text-rose-700">
                  {formatMoney(sum?.uncleared_payments_total, currency)}
                </span>
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto text-xs">
                {unclearedPayments.length === 0 ? (
                  <div className="px-4 py-6 text-center text-slate-400 italic">All payments cleared.</div>
                ) : (
                  unclearedPayments.map((line) => (
                    <div key={line.line_id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-800">{formatDisplayDate(line.entry_date)} · {line.entry_number}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">{line.narration}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-black text-rose-700">{formatMoney(line.credit, currency)}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleCleared(line.line_id, true)}
                          className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold hover:bg-emerald-100 cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Cleared / Matched History */}
          {(matched.length > 0 || clearedLines.length > 0) && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3 bg-emerald-50 border-b border-emerald-200/70 text-xs font-black text-emerald-800 uppercase tracking-wider">
                Cleared / Reconciled Items ({clearedLines.length})
              </div>
              <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto text-xs">
                {clearedLines.map((line) => {
                  const linkedStmt = matched.find((m) => Number(m.matched_journal_line_id) === Number(line.line_id))
                  return (
                    <div key={line.line_id} className="px-5 py-2 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-mono text-[11px] text-slate-400 mr-2">{line.entry_number}</span>
                        <span className="font-bold text-slate-700">{line.narration}</span>
                        <span className="ml-2 text-[10px] text-emerald-700 font-semibold">
                          Cleared {formatDisplayDate(line.reconciled_date)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-bold text-slate-800">
                          {line.debit > 0 ? `+${formatMoney(line.debit, currency)}` : `-${formatMoney(line.credit, currency)}`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            linkedStmt ? handleUnmatch(linkedStmt.id) : handleToggleCleared(line.line_id, false)
                          }
                          className="text-[10px] font-bold text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          Undo
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Bank Statement Row Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-base font-black text-[#1e3e6b]">Add Bank Statement Row</h4>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer">✕</button>
            </div>
            <form onSubmit={handleAddStmtRow} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Date *</label>
                <input type="date" required value={stmtForm.txn_date} onChange={(e) => setStmtForm({ ...stmtForm, txn_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Description *</label>
                <input type="text" required placeholder="e.g. SMS Alert Charges / NEFT Deposit" value={stmtForm.description} onChange={(e) => setStmtForm({ ...stmtForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Reference / UTR</label>
                <input type="text" placeholder="Optional" value={stmtForm.reference_no} onChange={(e) => setStmtForm({ ...stmtForm, reference_no: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-rose-600 uppercase mb-1">Withdrawal (Dr)</label>
                  <input type="number" min="0" step="0.01" placeholder="0.00" value={stmtForm.debit} onChange={(e) => setStmtForm({ ...stmtForm, debit: e.target.value, credit: e.target.value ? '' : stmtForm.credit })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-emerald-600 uppercase mb-1">Deposit (Cr)</label>
                  <input type="number" min="0" step="0.01" placeholder="0.00" value={stmtForm.credit} onChange={(e) => setStmtForm({ ...stmtForm, credit: e.target.value, debit: e.target.value ? '' : stmtForm.debit })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Running Balance (Optional)</label>
                <input type="number" step="0.01" placeholder="Bank balance after this txn" value={stmtForm.running_balance} onChange={(e) => setStmtForm({ ...stmtForm, running_balance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#1e3e6b] text-white font-bold cursor-pointer">Add Row</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Post Unmatched Bank Row to Journal Modal */}
      {postRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-base font-black text-[#1e3e6b]">Post Bank Item to Journal</h4>
              <button type="button" onClick={() => setPostRow(null)} className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer">✕</button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="font-bold text-slate-800">{postRow.description}</div>
              <div className="flex justify-between text-slate-500">
                <span>{formatDisplayDate(postRow.txn_date)}</span>
                <span className={`font-black ${postRow.credit > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {postRow.credit > 0
                    ? `Deposit: +${formatMoney(postRow.credit, currency)}`
                    : `Withdrawal: -${formatMoney(postRow.debit, currency)}`}
                </span>
              </div>
            </div>
            <form onSubmit={handlePostToJournal} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  {postRow.credit > 0 ? 'Income / Source Account (Credit) *' : 'Expense / Party Account (Debit) *'}
                </label>
                <select
                  required
                  value={postHeadId}
                  onChange={(e) => setPostHeadId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                >
                  <option value="">Select Account Head</option>
                  {counterHeads.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.code} - {h.name} ({h.type})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Narration</label>
                <input
                  type="text"
                  value={postNarration}
                  onChange={(e) => setPostNarration(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPostRow(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" disabled={posting} className="px-5 py-2 rounded-xl bg-[#1e3e6b] text-white font-bold cursor-pointer">
                  {posting ? 'Posting...' : 'Post & Reconcile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default BrsTab

