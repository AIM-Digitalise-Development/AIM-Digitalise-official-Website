import React, { useEffect, useState } from 'react'
import { getTrialBalance, formatMoney } from '../../../api/admin/journal'

const TYPE_BADGE = {
  asset: 'bg-blue-50 text-blue-700 border-blue-200',
  liability: 'bg-amber-50 text-amber-700 border-amber-200',
  equity: 'bg-purple-50 text-purple-700 border-purple-200',
  income: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  expense: 'bg-rose-50 text-rose-700 border-rose-200',
}

const TrialBalanceTab = () => {
  const [data, setData] = useState(null)
  const [fromDate, setFromDate] = useState('')
  const [asOfDate, setAsOfDate] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fmt = (val) => formatMoney(val, currency, true)
  const fmtZero = (val) => formatMoney(val, currency)

  const fetchTB = async () => {
    setLoading(true)
    setError('')
    try {
      const params = { currency }
      if (fromDate) params.from_date = fromDate
      if (asOfDate) params.as_of_date = asOfDate
      const res = await getTrialBalance(params)
      if (res.data?.success) {
        setData(res.data.data)
      } else {
        setError(res.data?.message || 'Failed to load Trial Balance.')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Trial Balance.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTB()
  }, [fromDate, asOfDate, currency])

  const rows = data?.rows || []
  const currencies = data?.currencies || ['INR']

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="pb-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-[#1e3e6b] text-white text-xs font-black flex items-center justify-center">
              TB
            </span>
            <span>Trial Balance</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Closing Debit &amp; Credit balances of all active account heads — verifies Total Debits = Total Credits.
          </p>
        </div>

        {data && (
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-black border ${
              data.is_balanced
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            {data.is_balanced
              ? '✓ Balanced (Total Debit = Total Credit)'
              : `⚠ Out of Balance by ${fmtZero(data.difference)}`}
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
            From Date (Optional)
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
            As of Date
          </label>
          <input
            type="date"
            value={asOfDate}
            onChange={(e) => setAsOfDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
            Currency
          </label>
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
      </div>

      {error && (
        <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#1e3e6b] text-white font-bold uppercase tracking-wider">
                <th className="px-4 py-3 border-r border-white/15 w-24">Code</th>
                <th className="px-4 py-3 border-r border-white/15">Account Head</th>
                <th className="px-4 py-3 border-r border-white/15 w-28">Type</th>
                <th className="px-4 py-3 border-r border-white/15 text-right w-40">Debit Balance</th>
                <th className="px-4 py-3 text-right w-40">Credit Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-400 font-semibold">
                    Loading trial balance...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-400 font-semibold">
                    No posted journal entries found.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.account_head_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-2.5 border-r border-slate-200/70 font-mono text-slate-500">
                      {r.code}
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200/70 font-bold text-slate-800">
                      {r.name}
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200/70">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                          TYPE_BADGE[r.type] || 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r.type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200/70 text-right font-bold text-slate-800">
                      {fmt(r.debit_balance)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-slate-800">
                      {fmt(r.credit_balance)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {data && rows.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100 border-t-2 border-slate-300 font-black text-slate-900">
                  <td colSpan={3} className="px-4 py-3 text-right uppercase tracking-wider">
                    Total
                  </td>
                  <td className="px-4 py-3 text-right border-l border-slate-200 text-[#1e3e6b]">
                    {fmtZero(data.total_debit)}
                  </td>
                  <td className="px-4 py-3 text-right border-l border-slate-200 text-emerald-700">
                    {fmtZero(data.total_credit)}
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

export default TrialBalanceTab

