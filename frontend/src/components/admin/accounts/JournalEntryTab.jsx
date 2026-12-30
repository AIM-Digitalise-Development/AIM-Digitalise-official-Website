import React, { useEffect, useMemo, useState } from 'react'
import {
  getJournalEntries,
  createJournalEntry,
  recordGatewaySettlement,
  deleteJournalEntry,
  syncJournalEntries,
  getAccountHeads,
  createAccountHead,
} from '../../../api/admin/journal'

const SUB_TYPES_BY_TYPE = {
  asset: [
    { value: 'current_asset', label: 'Current Asset (Receivable/TDS/GST)' },
    { value: 'cash_bank', label: 'Cash or Bank Account' },
    { value: 'gateway_clearing', label: 'Gateway Clearing (Razorpay/Khalti)' },
    { value: 'fixed_asset', label: 'Fixed Asset (Investing)' },
  ],
  liability: [
    { value: 'current_liability', label: 'Current Liability (Payable/GST/TDS)' },
    { value: 'non_current_liability', label: 'Long-Term Loan (Financing)' },
  ],
  equity: [{ value: 'equity', label: 'Equity / Capital / Drawings' }],
  income: [{ value: 'income', label: 'Operating / Other Income' }],
  expense: [
    { value: 'expense', label: 'Operating Expense' },
    { value: 'non_cash_expense', label: 'Non-Cash Expense (Depreciation)' },
  ],
}

const CURRENCY_SYMBOL = {
  INR: '₹',
  NPR: 'रू ',
  BTN: 'Nu. ',
  USD: '$',
}

const formatAmount = (val, currency = 'INR') => {
  const num = Number(val || 0)
  if (num <= 0) return ''
  const sym = CURRENCY_SYMBOL[currency?.toUpperCase()] || '₹'
  return `${sym}${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

const SOURCE_LABELS = {
  manual: 'Manual',
  client_order: 'Product Registration',
  subscription_payment: 'Subscription',
  addon_payment: 'Add-on Service',
  customization_payment: 'Customization',
  customization_offline: 'Customization (Offline)',
  public_id_card_order: 'ID Card Order',
  partner_registration: 'Partner Fee',
  general_client_payment: 'General Quotation',
  purchase: 'Vendor Bill',
  purchase_payment: 'Vendor Payment',
}

const JournalEntryTab = () => {
  const [entries, setEntries] = useState([])
  const [summary, setSummary] = useState({ count: 0, total_debit: 0, total_credit: 0 })
  const [heads, setHeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  // Filters
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [sourceType, setSourceType] = useState('all')
  const [headFilter, setHeadFilter] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [currencies, setCurrencies] = useState(['INR'])

  // Gateway Settlement Modal
  const [showSettlementModal, setShowSettlementModal] = useState(false)
  const [settlementSaving, setSettlementSaving] = useState(false)
  const [settlementError, setSettlementError] = useState('')
  const [settlementForm, setSettlementForm] = useState({
    entry_date: new Date().toISOString().slice(0, 10),
    clearing_account_head_id: '',
    bank_account_head_id: '',
    gross_amount: '',
    gateway_fee: '',
    reference_no: '',
    currency: 'INR',
    narration: '',
  })

  // New Journal Entry Modal
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({
    entry_date: new Date().toISOString().slice(0, 10),
    narration: '',
    reference_no: '',
    currency: 'INR',
    lines: [
      { account_head_id: '', particulars: '', debit: '', credit: '' },
      { account_head_id: '', particulars: '', debit: '', credit: '' },
    ],
  })

  // Account Heads Modal
  const [showHeadsModal, setShowHeadsModal] = useState(false)
  const [newHead, setNewHead] = useState({ name: '', code: '', type: 'expense', sub_type: 'expense' })
  const [headSaving, setHeadSaving] = useState(false)
  const [headError, setHeadError] = useState('')

  const showToastMsg = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 4000)
  }

  const fetchHeads = async () => {
    try {
      const res = await getAccountHeads()
      if (res.data?.success) {
        setHeads(res.data.data || [])
      }
    } catch (err) {
      console.error('Failed to load account heads:', err)
    }
  }

  const fetchEntries = async () => {
    setLoading(true)
    setError('')
    try {
      const params = { currency }
      if (search.trim()) params.search = search.trim()
      if (fromDate) params.from_date = fromDate
      if (toDate) params.to_date = toDate
      if (sourceType && sourceType !== 'all') params.source_type = sourceType
      if (headFilter) params.account_head_id = headFilter

      const res = await getJournalEntries(params)
      if (res.data?.success) {
        setEntries(res.data.data || [])
        setSummary(res.data.summary || { count: 0, total_debit: 0, total_credit: 0 })
        if (Array.isArray(res.data.currencies) && res.data.currencies.length > 0) {
          setCurrencies(res.data.currencies)
        }
      } else {
        setError(res.data?.message || 'Failed to load journal entries.')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load journal entries.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchHeads()
  }, [])

  useEffect(() => {
    fetchEntries()
  }, [fromDate, toDate, sourceType, headFilter, currency])

  const handleSync = async () => {
    setSyncing(true)
    try {
      const res = await syncJournalEntries()
      showToastMsg(res.data?.message || 'Transactions synced.')
      await fetchEntries()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to sync transactions.')
    } finally {
      setSyncing(false)
    }
  }

  const formTotals = useMemo(() => {
    const dr = form.lines.reduce((sum, l) => sum + (parseFloat(l.debit) || 0), 0)
    const cr = form.lines.reduce((sum, l) => sum + (parseFloat(l.credit) || 0), 0)
    const diff = Math.abs(dr - cr)
    return {
      debit: Math.round(dr * 100) / 100,
      credit: Math.round(cr * 100) / 100,
      balanced: dr > 0 && diff <= 0.01,
      diff: Math.round(diff * 100) / 100,
    }
  }, [form.lines])

  const updateLine = (index, field, value) => {
    setForm((prev) => {
      const nextLines = [...prev.lines]
      const updated = { ...nextLines[index], [field]: value }
      if (field === 'account_head_id') {
        const matched = heads.find((h) => String(h.id) === String(value))
        if (matched && !updated.particulars) {
          updated.particulars = matched.name
        }
      }
      if (field === 'debit' && parseFloat(value) > 0) {
        updated.credit = ''
      }
      if (field === 'credit' && parseFloat(value) > 0) {
        updated.debit = ''
      }
      nextLines[index] = updated
      return { ...prev, lines: nextLines }
    })
  }

  const addLine = () => {
    setForm((prev) => ({
      ...prev,
      lines: [...prev.lines, { account_head_id: '', particulars: '', debit: '', credit: '' }],
    }))
  }

  const removeLine = (index) => {
    if (form.lines.length <= 2) return
    setForm((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index),
    }))
  }

  const handleSaveEntry = async (e) => {
    e.preventDefault()
    setFormError('')

    if (!formTotals.balanced) {
      setFormError(`Total Debit (${formTotals.debit.toFixed(2)}) must equal Total Credit (${formTotals.credit.toFixed(2)}).`)
      return
    }

    const validLines = form.lines
      .filter((l) => l.account_head_id && ((parseFloat(l.debit) || 0) > 0 || (parseFloat(l.credit) || 0) > 0))
      .map((l) => ({
        account_head_id: Number(l.account_head_id),
        particulars: l.particulars.trim() || undefined,
        debit: parseFloat(l.debit) || 0,
        credit: parseFloat(l.credit) || 0,
      }))

    if (validLines.length < 2) {
      setFormError('Please fill at least 2 valid lines (one Debit and one Credit).')
      return
    }

    setSaving(true)
    try {
      const res = await createJournalEntry({
        entry_date: form.entry_date,
        narration: form.narration.trim(),
        reference_no: form.reference_no.trim() || null,
        currency: form.currency,
        lines: validLines,
      })
      if (res.data?.success) {
        setShowModal(false)
        setForm({
          entry_date: new Date().toISOString().slice(0, 10),
          narration: '',
          reference_no: '',
          currency: 'INR',
          lines: [
            { account_head_id: '', particulars: '', debit: '', credit: '' },
            { account_head_id: '', particulars: '', debit: '', credit: '' },
          ],
        })
        showToastMsg('Journal entry recorded.')
        await fetchEntries()
      } else {
        setFormError(res.data?.message || 'Failed to save journal entry.')
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save journal entry.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteManual = async (id) => {
    if (!window.confirm('Delete this manual journal entry?')) return
    try {
      const res = await deleteJournalEntry(id)
      if (res.data?.success) {
        showToastMsg('Manual journal entry deleted.')
        await fetchEntries()
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete journal entry.')
    }
  }

  const handleCreateHead = async (e) => {
    e.preventDefault()
    setHeadError('')
    if (!newHead.name.trim()) {
      setHeadError('Account head name is required.')
      return
    }
    setHeadSaving(true)
    try {
      const res = await createAccountHead({
        name: newHead.name.trim(),
        code: newHead.code.trim() || undefined,
        type: newHead.type,
        sub_type: newHead.sub_type || undefined,
      })
      if (res.data?.success) {
        setNewHead({ name: '', code: '', type: 'expense', sub_type: 'expense' })
        await fetchHeads()
        showToastMsg('Account head added.')
      }
    } catch (err) {
      setHeadError(err.response?.data?.message || 'Failed to create account head.')
    } finally {
      setHeadSaving(false)
    }
  }

  const openSettlementModal = () => {
    const rzp = heads.find((h) => h.code === '1003') || heads.find((h) => h.sub_type === 'gateway_clearing')
    const bank = heads.find((h) => h.code === '1002') || heads.find((h) => h.sub_type === 'cash_bank' && h.code !== '1001')
    setSettlementError('')
    setSettlementForm({
      entry_date: new Date().toISOString().slice(0, 10),
      clearing_account_head_id: rzp ? String(rzp.id) : '',
      bank_account_head_id: bank ? String(bank.id) : '',
      gross_amount: '',
      gateway_fee: '',
      reference_no: '',
      currency: currency === 'ALL' ? 'INR' : currency,
      narration: '',
    })
    setShowSettlementModal(true)
  }

  const handleSaveSettlement = async (e) => {
    e.preventDefault()
    setSettlementError('')
    setSettlementSaving(true)
    try {
      const res = await recordGatewaySettlement({
        entry_date: settlementForm.entry_date,
        clearing_account_head_id: Number(settlementForm.clearing_account_head_id),
        bank_account_head_id: Number(settlementForm.bank_account_head_id),
        gross_amount: parseFloat(settlementForm.gross_amount) || 0,
        gateway_fee: parseFloat(settlementForm.gateway_fee) || 0,
        reference_no: settlementForm.reference_no.trim() || null,
        currency: settlementForm.currency,
        narration: settlementForm.narration.trim() || undefined,
      })
      if (res.data?.success) {
        setShowSettlementModal(false)
        showToastMsg('Gateway settlement transferred to Bank A/c.')
        await fetchEntries()
      }
    } catch (err) {
      setSettlementError(err.response?.data?.message || 'Failed to record gateway settlement.')
    } finally {
      setSettlementSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="pb-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-[#1e3e6b] text-white text-xs font-black flex items-center justify-center">
              J
            </span>
            <span>General Journal</span>
            <span className="text-xs font-semibold text-slate-400">({summary.count} entries)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Double-entry book of all automatic software transactions &amp; manual accounting entries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition cursor-pointer disabled:opacity-60"
          >
            {syncing ? 'Syncing...' : '↻ Sync Transactions'}
          </button>
          <button
            type="button"
            onClick={openSettlementModal}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition cursor-pointer"
          >
            ⇄ Gateway Settlement
          </button>
          <button
            type="button"
            onClick={() => setShowHeadsModal(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-[#1e3e6b] transition cursor-pointer"
          >
            Account Heads ({heads.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('')
              setShowModal(true)
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#1e3e6b] hover:bg-[#163055] text-white shadow-sm transition cursor-pointer"
          >
            + New Journal Entry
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70">
        <div className="lg:col-span-2 flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchEntries()}
            placeholder="Search narration, particulars, ref..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-[#1e3e6b]"
          />
          <button
            type="button"
            onClick={fetchEntries}
            className="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-700 cursor-pointer"
          >
            Go
          </button>
        </div>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-[#1e3e6b]"
          title="From Date"
        />

        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-[#1e3e6b]"
          title="To Date"
        />

        <select
          value={sourceType}
          onChange={(e) => setSourceType(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-[#1e3e6b]"
        >
          <option value="all">All Sources</option>
          <option value="auto">Auto (Software)</option>
          <option value="manual">Manual Only</option>
          <option value="client_order">Product Registration</option>
          <option value="subscription_payment">Subscriptions</option>
          <option value="addon_payment">Add-ons</option>
          <option value="customization_payment">Customizations</option>
          <option value="public_id_card_order">ID Card Orders</option>
          <option value="partner_registration">Partner Fees</option>
          <option value="general_client_payment">General Quotations</option>
          <option value="purchase">Vendor Bills</option>
          <option value="purchase_payment">Vendor Payments</option>
        </select>

        <select
          value={headFilter}
          onChange={(e) => setHeadFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-[#1e3e6b]"
        >
          <option value="">All Account Heads</option>
          {heads.map((h) => (
            <option key={h.id} value={h.id}>
              {h.code} - {h.name}
            </option>
          ))}
        </select>

        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#1e3e6b]"
          title="Currency"
        >
          {currencies.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
          <option value="ALL">All Currencies</option>
        </select>
      </div>

      {/* General Journal Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#1e3e6b] text-white font-bold uppercase tracking-wider">
                <th className="px-4 py-3 border-r border-white/15 w-28">Date</th>
                <th className="px-4 py-3 border-r border-white/15">Particulars</th>
                <th className="px-4 py-3 border-r border-white/15 w-56">Accounts Head</th>
                <th className="px-4 py-3 border-r border-white/15 text-right w-36">Debit (DR)</th>
                <th className="px-4 py-3 text-right w-36">Credit (CR)</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-400 font-semibold">
                    Loading journal entries...
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-400 font-semibold">
                    No journal entries found. Click <span className="text-[#1e3e6b] font-bold">↻ Sync Transactions</span> or <span className="text-[#1e3e6b] font-bold">+ New Journal Entry</span>.
                  </td>
                </tr>
              ) : (
                entries.map((entry, idx) => {
                  const isEven = idx % 2 === 0
                  const rowBg = isEven ? 'bg-emerald-50/40' : 'bg-white'
                  const lines = entry.lines || []

                  const openSettlementModal = () => {
    const rzp = heads.find((h) => h.code === '1003') || heads.find((h) => h.sub_type === 'gateway_clearing')
    const bank = heads.find((h) => h.code === '1002') || heads.find((h) => h.sub_type === 'cash_bank' && h.code !== '1001')
    setSettlementError('')
    setSettlementForm({
      entry_date: new Date().toISOString().slice(0, 10),
      clearing_account_head_id: rzp ? String(rzp.id) : '',
      bank_account_head_id: bank ? String(bank.id) : '',
      gross_amount: '',
      gateway_fee: '',
      reference_no: '',
      currency: currency === 'ALL' ? 'INR' : currency,
      narration: '',
    })
    setShowSettlementModal(true)
  }

  const handleSaveSettlement = async (e) => {
    e.preventDefault()
    setSettlementError('')
    setSettlementSaving(true)
    try {
      const res = await recordGatewaySettlement({
        entry_date: settlementForm.entry_date,
        clearing_account_head_id: Number(settlementForm.clearing_account_head_id),
        bank_account_head_id: Number(settlementForm.bank_account_head_id),
        gross_amount: parseFloat(settlementForm.gross_amount) || 0,
        gateway_fee: parseFloat(settlementForm.gateway_fee) || 0,
        reference_no: settlementForm.reference_no.trim() || null,
        currency: settlementForm.currency,
        narration: settlementForm.narration.trim() || undefined,
      })
      if (res.data?.success) {
        setShowSettlementModal(false)
        showToastMsg('Gateway settlement transferred to Bank A/c.')
        await fetchEntries()
      }
    } catch (err) {
      setSettlementError(err.response?.data?.message || 'Failed to record gateway settlement.')
    } finally {
      setSettlementSaving(false)
    }
  }

  return (
                    <React.Fragment key={entry.id}>
                      {lines.map((line, lIdx) => {
                        const isCredit = Number(line.credit) > 0 && Number(line.debit) === 0
                        const openSettlementModal = () => {
    const rzp = heads.find((h) => h.code === '1003') || heads.find((h) => h.sub_type === 'gateway_clearing')
    const bank = heads.find((h) => h.code === '1002') || heads.find((h) => h.sub_type === 'cash_bank' && h.code !== '1001')
    setSettlementError('')
    setSettlementForm({
      entry_date: new Date().toISOString().slice(0, 10),
      clearing_account_head_id: rzp ? String(rzp.id) : '',
      bank_account_head_id: bank ? String(bank.id) : '',
      gross_amount: '',
      gateway_fee: '',
      reference_no: '',
      currency: currency === 'ALL' ? 'INR' : currency,
      narration: '',
    })
    setShowSettlementModal(true)
  }

  const handleSaveSettlement = async (e) => {
    e.preventDefault()
    setSettlementError('')
    setSettlementSaving(true)
    try {
      const res = await recordGatewaySettlement({
        entry_date: settlementForm.entry_date,
        clearing_account_head_id: Number(settlementForm.clearing_account_head_id),
        bank_account_head_id: Number(settlementForm.bank_account_head_id),
        gross_amount: parseFloat(settlementForm.gross_amount) || 0,
        gateway_fee: parseFloat(settlementForm.gateway_fee) || 0,
        reference_no: settlementForm.reference_no.trim() || null,
        currency: settlementForm.currency,
        narration: settlementForm.narration.trim() || undefined,
      })
      if (res.data?.success) {
        setShowSettlementModal(false)
        showToastMsg('Gateway settlement transferred to Bank A/c.')
        await fetchEntries()
      }
    } catch (err) {
      setSettlementError(err.response?.data?.message || 'Failed to record gateway settlement.')
    } finally {
      setSettlementSaving(false)
    }
  }

  return (
                          <tr
                            key={line.id}
                            className={`${rowBg} border-b border-slate-200/70 hover:bg-slate-50/80 transition-colors`}
                          >
                            <td className="px-4 py-2.5 border-r border-slate-200/70 font-semibold text-slate-700 align-top">
                              {lIdx === 0 ? formatDate(entry.entry_date) : ''}
                            </td>
                            <td
                              className={`px-4 py-2.5 border-r border-slate-200/70 font-bold text-slate-800 ${
                                isCredit ? 'pl-12 text-slate-700' : ''
                              }`}
                            >
                              {isCredit && !line.particulars?.startsWith('To ')
                                ? `To ${line.particulars}`
                                : line.particulars}
                            </td>
                            <td className="px-4 py-2.5 border-r border-slate-200/70 text-slate-600 font-mono text-[11px]">
                              {line.account_head_code ? `${line.account_head_code} · ` : ''}
                              {line.account_head_name}
                            </td>
                            <td className="px-4 py-2.5 border-r border-slate-200/70 text-right font-bold text-slate-800">
                              {formatAmount(line.debit, entry.currency)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-bold text-slate-800">
                              {formatAmount(line.credit, entry.currency)}
                            </td>
                          </tr>
                        )
                      })}

                      {/* Narration / Explanation Row */}
                      <tr className={`${rowBg} border-b-2 border-slate-300`}>
                        <td className="px-4 py-2 border-r border-slate-200/70 text-[10px] font-mono text-slate-400">
                          {entry.entry_number}
                        </td>
                        <td colSpan={4} className="px-4 py-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="italic text-slate-600 font-medium">
                              ({entry.narration})
                              {entry.reference_no && (
                                <span className="not-italic ml-2 text-[10px] font-mono text-slate-400">
                                  Ref: {entry.reference_no}
                                </span>
                              )}
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                                  entry.source_type === 'manual'
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-blue-50 text-blue-700 border-blue-200'
                                }`}
                              >
                                {SOURCE_LABELS[entry.source_type] || entry.source_type}
                              </span>
                              {entry.source_type === 'manual' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteManual(entry.id)}
                                  className="text-[10px] font-bold text-red-500 hover:text-red-700 cursor-pointer"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    </React.Fragment>
                  )
                })
              )}
            </tbody>
            {entries.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100 border-t-2 border-slate-300 font-black text-slate-800">
                  <td colSpan={3} className="px-4 py-3 text-right uppercase tracking-wider text-xs">
                    Grand Total (All Displayed Entries)
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-700 border-l border-slate-200">
                    {formatAmount(summary.total_debit, currency === 'ALL' ? 'INR' : currency)}
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-700 border-l border-slate-200">
                    {formatAmount(summary.total_credit, currency === 'ALL' ? 'INR' : currency)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Modal: New Manual Journal Entry */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-lg font-black text-[#1e3e6b]">New Manual Journal Entry</h4>
                <p className="text-xs text-slate-500">
                  Record expenses, direct bank transfers, razorpay settlements, or adjustments.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveEntry} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.entry_date}
                    onChange={(e) => setForm({ ...form, entry_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Reference No. (UTR / Bill)
                  </label>
                  <input
                    type="text"
                    value={form.reference_no}
                    onChange={(e) => setForm({ ...form, reference_no: e.target.value })}
                    placeholder="e.g. UTR123456"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Currency
                  </label>
                  <select
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="NPR">NPR (रू)</option>
                    <option value="BTN">BTN (Nu.)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
              </div>

              {/* Lines */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-500 uppercase">
                    Debit &amp; Credit Lines *
                  </label>
                  <button
                    type="button"
                    onClick={addLine}
                    className="text-xs font-bold text-[#1e3e6b] hover:underline cursor-pointer"
                  >
                    + Add Line
                  </button>
                </div>

                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="px-3 py-2 text-left">Accounts Head</th>
                        <th className="px-3 py-2 text-left">Particulars</th>
                        <th className="px-3 py-2 text-right w-28">Debit</th>
                        <th className="px-3 py-2 text-right w-28">Credit</th>
                        <th className="px-2 py-2 w-8"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {form.lines.map((line, i) => (
                        <tr key={i}>
                          <td className="p-2">
                            <select
                              required
                              value={line.account_head_id}
                              onChange={(e) => updateLine(i, 'account_head_id', e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700"
                            >
                              <option value="">Select Account Head</option>
                              {heads.map((h) => (
                                <option key={h.id} value={h.id}>
                                  {h.code} - {h.name} ({h.type})
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={line.particulars}
                              onChange={(e) => updateLine(i, 'particulars', e.target.value)}
                              placeholder="Line particulars"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.debit}
                              onChange={(e) => updateLine(i, 'debit', e.target.value)}
                              placeholder="0.00"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-right font-bold text-slate-700"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.credit}
                              onChange={(e) => updateLine(i, 'credit', e.target.value)}
                              placeholder="0.00"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-right font-bold text-slate-700"
                            />
                          </td>
                          <td className="p-2 text-center">
                            {form.lines.length > 2 && (
                              <button
                                type="button"
                                onClick={() => removeLine(i)}
                                className="text-red-400 hover:text-red-600 font-bold cursor-pointer"
                              >
                                ✕
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 font-black text-xs">
                      <tr>
                        <td colSpan={2} className="px-3 py-2 text-right text-slate-500">
                          Totals:
                        </td>
                        <td className="px-3 py-2 text-right text-slate-800">
                          {formTotals.debit.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-800">
                          {formTotals.credit.toFixed(2)}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <div className="flex justify-end">
                  <span
                    className={`text-xs font-bold ${
                      formTotals.balanced ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {formTotals.balanced
                      ? '✓ Balanced (Debit = Credit)'
                      : `Unbalanced by ${formTotals.diff.toFixed(2)}`}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Narration / Explanation *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.narration}
                  onChange={(e) => setForm({ ...form, narration: e.target.value })}
                  placeholder="e.g. advertising expense paid in cash"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !formTotals.balanced}
                  className="px-5 py-2 rounded-xl bg-[#1e3e6b] text-white text-xs font-bold hover:bg-[#163055] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Journal Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Account Heads */}
      {showHeadsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-base font-black text-[#1e3e6b]">Chart of Accounts (Account Heads)</h4>
              <button
                type="button"
                onClick={() => setShowHeadsModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {headError && (
              <div className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                {headError}
              </div>
            )}

            <form onSubmit={handleCreateHead} className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  placeholder="Code (opt)"
                  value={newHead.code}
                  onChange={(e) => setNewHead({ ...newHead, code: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Account Head Name *"
                  value={newHead.name}
                  onChange={(e) => setNewHead({ ...newHead, name: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <select
                  value={newHead.type}
                  onChange={(e) => {
                    const nextType = e.target.value
                    const firstSub = SUB_TYPES_BY_TYPE[nextType]?.[0]?.value || nextType
                    setNewHead({ ...newHead, type: nextType, sub_type: firstSub })
                  }}
                  className="w-full px-2 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  <option value="expense">Expense</option>
                  <option value="asset">Asset</option>
                  <option value="liability">Liability</option>
                  <option value="income">Income</option>
                  <option value="equity">Equity</option>
                </select>
              </div>
              <div className="flex gap-2">
                <select
                  value={newHead.sub_type}
                  onChange={(e) => setNewHead({ ...newHead, sub_type: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  {(SUB_TYPES_BY_TYPE[newHead.type] || []).map((st) => (
                    <option key={st.value} value={st.value}>{st.label}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={headSaving}
                  className="px-4 py-2 rounded-xl bg-[#1e3e6b] text-white text-xs font-bold cursor-pointer"
                >
                  Add Head
                </button>
              </div>
            </form>

            <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-72 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="px-3 py-2 text-left">Code</th>
                    <th className="px-3 py-2 text-left">Account Head</th>
                    <th className="px-3 py-2 text-left">Type / Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {heads.map((h) => (
                    <tr key={h.id}>
                      <td className="px-3 py-2 font-mono text-slate-500">{h.code}</td>
                      <td className="px-3 py-2 font-bold text-slate-700">{h.name}</td>
                      <td className="px-3 py-2 uppercase text-[10px] font-bold text-slate-500">
                        {h.type} {h.sub_type ? `· ${h.sub_type.replace(/_/g, ' ')}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Gateway Settlement (Clearing -> Bank A/c minus fees) */}
      {showSettlementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-base font-black text-[#1e3e6b]">Record Gateway Settlement</h4>
                <p className="text-[11px] text-slate-500">
                  Move settled money from Razorpay/Khalti Clearing to Company Bank A/c.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSettlementModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>
            {settlementError && (
              <div className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                {settlementError}
              </div>
            )}
            <form onSubmit={handleSaveSettlement} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Settlement Date *</label>
                  <input type="date" required value={settlementForm.entry_date} onChange={(e) => setSettlementForm({ ...settlementForm, entry_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Currency</label>
                  <select value={settlementForm.currency} onChange={(e) => setSettlementForm({ ...settlementForm, currency: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                    <option value="INR">INR (₹)</option>
                    <option value="NPR">NPR (रू)</option>
                    <option value="BTN">BTN (Nu.)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">From Clearing Account *</label>
                <select required value={settlementForm.clearing_account_head_id} onChange={(e) => setSettlementForm({ ...settlementForm, clearing_account_head_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                  <option value="">Select Clearing Account</option>
                  {heads.filter((h) => h.sub_type === 'gateway_clearing').map((h) => (
                    <option key={h.id} value={h.id}>{h.code} - {h.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">To Bank Account *</label>
                <select required value={settlementForm.bank_account_head_id} onChange={(e) => setSettlementForm({ ...settlementForm, bank_account_head_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                  <option value="">Select Bank Account</option>
                  {heads.filter((h) => h.sub_type === 'cash_bank' && h.code !== '1001').map((h) => (
                    <option key={h.id} value={h.id}>{h.code} - {h.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Gross Settled *</label>
                  <input type="number" min="0.01" step="0.01" required placeholder="e.g. 50000" value={settlementForm.gross_amount} onChange={(e) => setSettlementForm({ ...settlementForm, gross_amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Gateway Fee (incl. GST)</label>
                  <input type="number" min="0" step="0.01" placeholder="e.g. 1180" value={settlementForm.gateway_fee} onChange={(e) => setSettlementForm({ ...settlementForm, gateway_fee: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>
              {Number(settlementForm.gross_amount) > 0 && (
                <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                  Net credited to Bank A/c: {(Math.max(0, (parseFloat(settlementForm.gross_amount) || 0) - (parseFloat(settlementForm.gateway_fee) || 0))).toFixed(2)}
                </div>
              )}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Settlement / UTR Ref</label>
                <input type="text" placeholder="e.g. setl_xxxxx" value={settlementForm.reference_no} onChange={(e) => setSettlementForm({ ...settlementForm, reference_no: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowSettlementModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" disabled={settlementSaving} className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">
                  {settlementSaving ? 'Saving...' : 'Post Settlement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default JournalEntryTab

