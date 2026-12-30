import React, { useEffect, useState } from 'react'
import { getBalanceSheet, formatMoney } from '../../../api/admin/journal'

const BalanceSheetTab = () => {
  const [data, setData] = useState(null)
  const [asOfDate, setAsOfDate] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fmt = (val) => formatMoney(val, currency)

  const fetchBS = async () => {
    setLoading(true)
    setError('')
    try {
      const params = { currency }
      if (asOfDate) params.as_of_date = asOfDate
      const res = await getBalanceSheet(params)
      if (res.data?.success) {
        setData(res.data.data)
      } else {
        setError(res.data?.message || 'Failed to load Balance Sheet.')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Balance Sheet.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBS()
  }, [asOfDate, currency])

  const assets = data?.assets || []
  const liabilities = data?.liabilities || []
  const equity = data?.equity || []
  const currencies = data?.currencies || ['INR']

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="pb-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-[#1e3e6b] text-white text-xs font-black flex items-center justify-center">
              BS
            </span>
            <span>Balance Sheet (Statement of Financial Position)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Live Assets = Liabilities + Equity (including Net Profit/Loss carried from Profit &amp; Loss).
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
              ? '✓ Balanced (Assets = Liabilities + Equity)'
              : `⚠ Difference: ${fmt(data.difference)}`}
          </span>
        )}
      </div>

      {/* Filter */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70">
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

      {loading ? (
        <div className="py-12 text-center text-slate-400 text-xs font-semibold">
          Loading Balance Sheet...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Liabilities & Equity */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-[#1e3e6b] text-white font-black text-xs uppercase tracking-wider flex justify-between">
              <span>Liabilities &amp; Equity</span>
              <span>Amount</span>
            </div>

            <div className="flex-1 text-xs divide-y divide-slate-100">
              <div className="px-5 py-2 bg-slate-50 font-black text-[10px] uppercase tracking-wider text-slate-500">
                Current &amp; Non-Current Liabilities
              </div>
              {liabilities.length === 0 ? (
                <div className="px-5 py-4 text-slate-400 italic">No liabilities recorded.</div>
              ) : (
                liabilities.map((item) => (
                  <div key={item.account_head_id} className="px-5 py-3 flex justify-between items-center">
                    <div>
                      <span className="font-mono text-[11px] text-slate-400 mr-2">{item.code}</span>
                      <span className="font-bold text-slate-800">{item.name}</span>
                    </div>
                    <span className="font-bold text-slate-800">{fmt(item.amount)}</span>
                  </div>
                ))
              )}

              <div className="px-5 py-2 bg-slate-50 font-black text-[10px] uppercase tracking-wider text-slate-500">
                Equity &amp; Retained Earnings
              </div>
              {equity.length === 0 ? (
                <div className="px-5 py-4 text-slate-400 italic">No equity entries recorded.</div>
              ) : (
                equity.map((item, idx) => (
                  <div
                    key={item.account_head_id || `eq-${idx}`}
                    className={`px-5 py-3 flex justify-between items-center ${
                      item.code === 'P&L' ? 'bg-emerald-50/50' : ''
                    }`}
                  >
                    <div>
                      <span className="font-mono text-[11px] text-slate-400 mr-2">{item.code}</span>
                      <span className="font-bold text-slate-800">{item.name}</span>
                    </div>
                    <span
                      className={`font-bold ${
                        item.amount >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {fmt(item.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-100 border-t-2 border-slate-300 flex justify-between font-black text-xs text-slate-900">
              <span>Total Liabilities &amp; Equity</span>
              <span className="text-[#1e3e6b]">{fmt(data?.total_liabilities_and_equity)}</span>
            </div>
          </div>

          {/* Right: Assets */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-emerald-700 text-white font-black text-xs uppercase tracking-wider flex justify-between">
              <span>Assets</span>
              <span>Amount</span>
            </div>

            <div className="flex-1 text-xs divide-y divide-slate-100">
              <div className="px-5 py-2 bg-slate-50 font-black text-[10px] uppercase tracking-wider text-slate-500">
                Cash, Bank, Clearing &amp; Receivables
              </div>
              {assets.length === 0 ? (
                <div className="px-5 py-6 text-slate-400 italic text-center">No assets recorded.</div>
              ) : (
                assets.map((item) => (
                  <div key={item.account_head_id} className="px-5 py-3 flex justify-between items-center">
                    <div>
                      <span className="font-mono text-[11px] text-slate-400 mr-2">{item.code}</span>
                      <span className="font-bold text-slate-800">{item.name}</span>
                    </div>
                    <span className="font-bold text-slate-800">{fmt(item.amount)}</span>
                  </div>
                ))
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-100 border-t-2 border-slate-300 flex justify-between font-black text-xs text-slate-900">
              <span>Total Assets</span>
              <span className="text-emerald-700">{fmt(data?.total_assets)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default BalanceSheetTab

