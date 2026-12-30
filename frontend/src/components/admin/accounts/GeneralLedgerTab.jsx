import React, { useEffect, useState } from 'react'
import { getGeneralLedger, formatMoney, formatDisplayDate } from '../../../api/admin/journal'

const GeneralLedgerTab = () => {
  const [data, setData] = useState(null)
  const [accountHeadId, setAccountHeadId] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fmt = (val) => formatMoney(val, currency)
  const formatDate = formatDisplayDate

  const fetchLedger = async () => {
    setLoading(true)
    setError('')
    try {
      const params = { currency }
      if (accountHeadId) params.account_head_id = accountHeadId
      if (fromDate) params.from_date = fromDate
      if (toDate) params.to_date = toDate
      const res = await getGeneralLedger(params)
      if (res.data?.success) {
        const d = res.data.data
        setData(d)
        if (!accountHeadId && d?.selected_head?.id) {
          setAccountHeadId(String(d.selected_head.id))
        }
      } else {
        setError(res.data?.message || 'Failed to load general ledger.')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load general ledger.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLedger()
  }, [accountHeadId, fromDate, toDate, currency])

  const heads = data?.account_heads || []
  const currencies = data?.currencies || ['INR']
  const selected = data?.selected_head
  const txns = data?.transactions || []

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="pb-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-[#1e3e6b] text-white text-xs font-black flex items-center justify-center">
              L
            </span>
            <span>General Ledger</span>
            {selected && (
              <span className="text-xs font-semibold text-slate-400">
                — {selected.code} · {selected.name} ({selected.type.toUpperCase()})
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Account-by-account chronological ledger with opening, running, and closing balances.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
            Account Head
          </label>
          <select
            value={accountHeadId}
            onChange={(e) => setAccountHeadId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#1e3e6b]"
          >
            {heads.map((h) => (
              <option key={h.id} value={h.id}>
                {h.code} - {h.name} ({h.type})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
            From Date
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-[#1e3e6b]"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
            To Date
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-[#1e3e6b]"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
            Currency
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#1e3e6b]"
          >
            {currencies.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
              Opening Balance
            </span>
            <span className="text-lg font-black text-slate-800 mt-1 block">
              {fmt(data.opening_balance)}{' '}
              <span className="text-xs font-bold text-slate-500">{data.opening_side}</span>
            </span>
          </div>
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
              Total Debit
            </span>
            <span className="text-lg font-black text-[#1e3e6b] mt-1 block">
              {fmt(data.total_debit)}
            </span>
          </div>
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
              Total Credit
            </span>
            <span className="text-lg font-black text-emerald-700 mt-1 block">
              {fmt(data.total_credit)}
            </span>
          </div>
          <div className="p-4 rounded-2xl border border-[#1e3e6b]/20 bg-[#1e3e6b]/5">
            <span className="text-[10px] font-black text-[#1e3e6b] uppercase tracking-wider block">
              Closing Balance
            </span>
            <span className="text-lg font-black text-[#1e3e6b] mt-1 block">
              {fmt(data.closing_balance)}{' '}
              <span className="text-xs font-bold">{data.closing_side}</span>
            </span>
          </div>
        </div>
      )}

      {/* Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#1e3e6b] text-white font-bold uppercase tracking-wider">
                <th className="px-4 py-3 border-r border-white/15 w-28">Date</th>
                <th className="px-4 py-3 border-r border-white/15 w-32">Journal #</th>
                <th className="px-4 py-3 border-r border-white/15">Particulars / Narration</th>
                <th className="px-4 py-3 border-r border-white/15 text-right w-32">Debit (DR)</th>
                <th className="px-4 py-3 border-r border-white/15 text-right w-32">Credit (CR)</th>
                <th className="px-4 py-3 text-right w-40">Running Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400 font-semibold">
                    Loading ledger...
                  </td>
                </tr>
              ) : (
                <>
                  {fromDate && (
                    <tr className="bg-slate-50 font-bold text-slate-600">
                      <td className="px-4 py-2.5 border-r border-slate-200/70">{formatDate(fromDate)}</td>
                      <td className="px-4 py-2.5 border-r border-slate-200/70 font-mono">—</td>
                      <td className="px-4 py-2.5 border-r border-slate-200/70 italic">Opening Balance b/f</td>
                      <td className="px-4 py-2.5 border-r border-slate-200/70 text-right">—</td>
                      <td className="px-4 py-2.5 border-r border-slate-200/70 text-right">—</td>
                      <td className="px-4 py-2.5 text-right font-black text-slate-800">
                        {fmt(data?.opening_balance)} {data?.opening_side}
                      </td>
                    </tr>
                  )}

                  {txns.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-slate-400 font-semibold">
                        No transactions found for this account head in the selected period.
                      </td>
                    </tr>
                  ) : (
                    txns.map((t) => (
                      <tr key={t.line_id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-2.5 border-r border-slate-200/70 font-semibold text-slate-700">
                          {formatDate(t.entry_date)}
                        </td>
                        <td className="px-4 py-2.5 border-r border-slate-200/70 font-mono text-[11px] text-slate-500">
                          {t.entry_number}
                        </td>
                        <td className="px-4 py-2.5 border-r border-slate-200/70">
                          <div className="font-bold text-slate-800">{t.particulars}</div>
                          {t.narration && (
                            <div className="text-[11px] italic text-slate-500">{t.narration}</div>
                          )}
                        </td>
                        <td className="px-4 py-2.5 border-r border-slate-200/70 text-right font-bold text-slate-800">
                          {t.debit > 0 ? fmt(t.debit) : ''}
                        </td>
                        <td className="px-4 py-2.5 border-r border-slate-200/70 text-right font-bold text-slate-800">
                          {t.credit > 0 ? fmt(t.credit) : ''}
                        </td>
                        <td className="px-4 py-2.5 text-right font-black text-[#1e3e6b]">
                          {fmt(t.balance)}{' '}
                          <span className="text-[10px] font-bold text-slate-500">{t.balance_side}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </>
              )}
            </tbody>
            {data && txns.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100 border-t-2 border-slate-300 font-black text-slate-800">
                  <td colSpan={3} className="px-4 py-3 text-right uppercase tracking-wider">
                    Period Totals &amp; Closing Balance
                  </td>
                  <td className="px-4 py-3 text-right border-l border-slate-200">
                    {fmt(data.total_debit)}
                  </td>
                  <td className="px-4 py-3 text-right border-l border-slate-200">
                    {fmt(data.total_credit)}
                  </td>
                  <td className="px-4 py-3 text-right border-l border-slate-200 text-[#1e3e6b]">
                    {fmt(data.closing_balance)} {data.closing_side}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  )
}

export default GeneralLedgerTab

