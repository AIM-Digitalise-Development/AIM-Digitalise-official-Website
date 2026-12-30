import React, { useEffect, useState } from 'react'
import { getProfitAndLoss, formatMoney } from '../../../api/admin/journal'

const ProfitLossTab = () => {
  const [data, setData] = useState(null)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fmt = (val) => formatMoney(val, currency)

  const fetchPL = async () => {
    setLoading(true)
    setError('')
    try {
      const params = { currency }
      if (fromDate) params.from_date = fromDate
      if (toDate) params.to_date = toDate
      const res = await getProfitAndLoss(params)
      if (res.data?.success) {
        setData(res.data.data)
      } else {
        setError(res.data?.message || 'Failed to load Profit & Loss Account.')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Profit & Loss Account.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPL()
  }, [fromDate, toDate, currency])

  const incomes = data?.income_items || []
  const expenses = data?.expense_items || []
  const currencies = data?.currencies || ['INR']

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="pb-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-[#1e3e6b] text-white text-xs font-black flex items-center justify-center">
              P&amp;L
            </span>
            <span>Profit &amp; Loss Account (Income Statement)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Summarizes Income vs. Expenses from the Journal to compute Net Profit or Net Loss.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
            From Date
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
            To Date
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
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

      {/* KPI Summary */}
      {data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl border border-emerald-200/70 bg-emerald-50/50">
            <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider block">
              Total Income (Revenue)
            </span>
            <span className="text-2xl font-black text-emerald-700 mt-1 block">
              {fmt(data.total_income)}
            </span>
          </div>
          <div className="p-4 rounded-2xl border border-rose-200/70 bg-rose-50/50">
            <span className="text-[10px] font-black text-rose-700 uppercase tracking-wider block">
              Total Expenses
            </span>
            <span className="text-2xl font-black text-rose-700 mt-1 block">
              {fmt(data.total_expense)}
            </span>
          </div>
          <div
            className={`p-4 rounded-2xl border ${
              data.is_profit
                ? 'border-[#1e3e6b]/30 bg-[#1e3e6b]/5'
                : 'border-rose-300 bg-rose-50'
            }`}
          >
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
              {data.is_profit ? 'Net Profit' : 'Net Loss'} ({data.profit_margin_pct}% margin)
            </span>
            <span
              className={`text-2xl font-black mt-1 block ${
                data.is_profit ? 'text-[#1e3e6b]' : 'text-rose-700'
              }`}
            >
              {fmt(Math.abs(data.net_profit))}
            </span>
          </div>
        </div>
      )}

      {/* T-Account Style P&L */}
      {loading ? (
        <div className="py-12 text-center text-slate-400 text-xs font-semibold">
          Loading Profit &amp; Loss...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Expenses (Dr.) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-rose-700 text-white font-black text-xs uppercase tracking-wider flex justify-between">
              <span>Expenses (Dr.)</span>
              <span>Amount</span>
            </div>
            <div className="divide-y divide-slate-100 flex-1 text-xs">
              {expenses.length === 0 ? (
                <div className="px-5 py-8 text-center text-slate-400 font-semibold">
                  No expenses recorded for this period.
                </div>
              ) : (
                expenses.map((item) => (
                  <div key={item.account_head_id} className="px-5 py-3 flex justify-between items-center">
                    <div>
                      <span className="font-mono text-[11px] text-slate-400 mr-2">{item.code}</span>
                      <span className="font-bold text-slate-800">{item.name}</span>
                    </div>
                    <span className="font-bold text-slate-800">{fmt(item.amount)}</span>
                  </div>
                ))
              )}

              {data && data.is_profit && data.net_profit > 0 && (
                <div className="px-5 py-3 flex justify-between items-center bg-emerald-50/70 font-black text-emerald-800">
                  <span>To Net Profit (Transferred to Balance Sheet)</span>
                  <span>{fmt(data.net_profit)}</span>
                </div>
              )}
            </div>
            <div className="px-5 py-3 bg-slate-100 border-t-2 border-slate-300 flex justify-between font-black text-xs text-slate-900">
              <span>Total</span>
              <span>
                {fmt(
                  data
                    ? Math.max(data.total_income, data.total_expense)
                    : 0
                )}
              </span>
            </div>
          </div>

          {/* Right: Income (Cr.) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-emerald-700 text-white font-black text-xs uppercase tracking-wider flex justify-between">
              <span>Income / Revenue (Cr.)</span>
              <span>Amount</span>
            </div>
            <div className="divide-y divide-slate-100 flex-1 text-xs">
              {incomes.length === 0 ? (
                <div className="px-5 py-8 text-center text-slate-400 font-semibold">
                  No income recorded for this period.
                </div>
              ) : (
                incomes.map((item) => (
                  <div key={item.account_head_id} className="px-5 py-3 flex justify-between items-center">
                    <div>
                      <span className="font-mono text-[11px] text-slate-400 mr-2">{item.code}</span>
                      <span className="font-bold text-slate-800">{item.name}</span>
                    </div>
                    <span className="font-bold text-emerald-700">{fmt(item.amount)}</span>
                  </div>
                ))
              )}

              {data && !data.is_profit && data.net_profit < 0 && (
                <div className="px-5 py-3 flex justify-between items-center bg-rose-50 font-black text-rose-800">
                  <span>By Net Loss (Transferred to Balance Sheet)</span>
                  <span>{fmt(Math.abs(data.net_profit))}</span>
                </div>
              )}
            </div>
            <div className="px-5 py-3 bg-slate-100 border-t-2 border-slate-300 flex justify-between font-black text-xs text-slate-900">
              <span>Total</span>
              <span>
                {fmt(
                  data
                    ? Math.max(data.total_income, data.total_expense)
                    : 0
                )}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProfitLossTab

