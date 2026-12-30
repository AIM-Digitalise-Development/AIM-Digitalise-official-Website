import React, { useEffect, useState } from 'react'
import { getCashFlow, formatMoney } from '../../../api/admin/journal'

const SectionBlock = ({ title, subtitle, section, colorClass, currency }) => {
  const items = section?.items || []
  const total = section?.total || 0

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className={`px-5 py-3 text-white flex items-center justify-between ${colorClass}`}>
        <div>
          <span className="font-black text-xs uppercase tracking-wider">{title}</span>
          {subtitle && <span className="block text-[10px] opacity-85">{subtitle}</span>}
        </div>
        <span className="font-black text-sm">{formatMoney(total, currency)}</span>
      </div>

      <div className="divide-y divide-slate-100 text-xs">
        {items.length === 0 ? (
          <div className="px-5 py-6 text-center text-slate-400 italic">
            No cash movement in this activity for the selected period.
          </div>
        ) : (
          items.map((item, idx) => (
            <div key={item.account_head_id || idx} className="px-5 py-2.5 flex items-center justify-between gap-4 hover:bg-slate-50/60">
              <div>
                <span className="font-mono text-[11px] text-slate-400 mr-2">{item.code}</span>
                <span className="font-bold text-slate-800">{item.name}</span>
              </div>
              <div className="flex items-center gap-6 text-right font-semibold">
                <span className="w-28 text-emerald-700">
                  {item.inflow > 0 ? `+${formatMoney(item.inflow, currency)}` : '—'}
                </span>
                <span className="w-28 text-rose-700">
                  {item.outflow > 0 ? `-${formatMoney(item.outflow, currency)}` : '—'}
                </span>
                <span className={`w-32 font-black ${item.net >= 0 ? 'text-slate-800' : 'text-rose-700'}`}>
                  {formatMoney(item.net, currency)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs font-black text-slate-800">
        <span>Net Cash from {title}</span>
        <span className={total >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
          {formatMoney(total, currency)}
        </span>
      </div>
    </div>
  )
}

const CashFlowTab = () => {
  const [data, setData] = useState(null)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [includeClearing, setIncludeClearing] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchData = async () => {
    setLoading(true)
    setError('')
    try {
      const params = { currency, include_clearing: includeClearing }
      if (fromDate) params.from_date = fromDate
      if (toDate) params.to_date = toDate
      const res = await getCashFlow(params)
      if (res.data?.success) {
        setData(res.data.data)
      } else {
        setError(res.data?.message || 'Failed to load Cash Flow Statement.')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Cash Flow Statement.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [fromDate, toDate, currency, includeClearing])

  const currencies = data?.currencies || ['INR']

  return (
    <div className="space-y-5">
      <div className="pb-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-[#1e3e6b] text-white text-xs font-black flex items-center justify-center">
              CF
            </span>
            <span>Cash Flow Statement (Direct Method)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Tracks actual Cash &amp; Bank inflows/outflows across Operating, Investing, and Financing activities.
          </p>
        </div>

        {data && (
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-black border ${
              data.is_reconciled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            {data.is_reconciled
              ? '✓ Reconciled with Balance Sheet Cash'
              : `⚠ Difference: ${formatMoney(data.difference, currency)}`}
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">From Date</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">To Date</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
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
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer pt-4">
          <input
            type="checkbox"
            checked={includeClearing}
            onChange={(e) => setIncludeClearing(e.target.checked)}
            className="rounded border-slate-300 text-[#1e3e6b]"
          />
          <span>Include Gateway Clearing as Cash</span>
        </label>
      </div>

      {error && (
        <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      {data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
              Opening Cash &amp; Equivalents
            </span>
            <span className="text-xl font-black text-slate-800 mt-1 block">
              {formatMoney(data.opening_cash, currency)}
            </span>
          </div>
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
              Net Cash Flow (Op + Inv + Fin)
            </span>
            <span className={`text-xl font-black mt-1 block ${data.net_cash_flow >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {data.net_cash_flow >= 0 ? '+' : ''}{formatMoney(data.net_cash_flow, currency)}
            </span>
          </div>
          <div className="p-4 rounded-2xl border border-[#1e3e6b]/30 bg-[#1e3e6b]/5">
            <span className="text-[10px] font-black text-[#1e3e6b] uppercase tracking-wider block">
              Closing Cash &amp; Equivalents
            </span>
            <span className="text-xl font-black text-[#1e3e6b] mt-1 block">
              {formatMoney(data.closing_cash, currency)}
            </span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-slate-400 text-xs font-semibold">Loading Cash Flow...</div>
      ) : data && (
        <div className="space-y-4">
          {/* Column legend */}
          <div className="px-5 flex justify-end gap-6 text-[10px] font-black uppercase tracking-wider text-slate-400">
            <span className="w-28 text-right">Inflow (+)</span>
            <span className="w-28 text-right">Outflow (-)</span>
            <span className="w-32 text-right">Net</span>
          </div>

          <SectionBlock
            title="Operating Activities"
            subtitle="Receipts from customers, GST collected, vendor & expense payments, TDS"
            section={data.operating}
            colorClass="bg-[#1e3e6b]"
            currency={currency}
          />
          <SectionBlock
            title="Investing Activities"
            subtitle="Purchase or sale of fixed assets (computers, equipment, property)"
            section={data.investing}
            colorClass="bg-indigo-700"
            currency={currency}
          />
          <SectionBlock
            title="Financing Activities"
            subtitle="Owner's capital, drawings, and bank loans"
            section={data.financing}
            colorClass="bg-emerald-700"
            currency={currency}
          />

          {/* Breakdown of Cash & Equivalents */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs font-black text-slate-700 uppercase tracking-wider">
              <span>Cash &amp; Cash Equivalents Breakdown</span>
              {data.internal_transfers_excluded > 0 && (
                <span className="text-[10px] font-bold text-slate-500 normal-case">
                  {data.internal_transfers_excluded} internal transfer(s) excluded to prevent double counting
                </span>
              )}
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold">
                <tr>
                  <th className="px-5 py-2.5 text-left">Account Head</th>
                  <th className="px-5 py-2.5 text-right">Opening</th>
                  <th className="px-5 py-2.5 text-right">Net Change</th>
                  <th className="px-5 py-2.5 text-right">Closing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.cash_accounts || []).map((c) => (
                  <tr key={c.account_head_id}>
                    <td className="px-5 py-2.5 font-bold text-slate-800">
                      <span className="font-mono text-[11px] text-slate-400 mr-2">{c.code}</span>
                      {c.name}
                    </td>
                    <td className="px-5 py-2.5 text-right text-slate-600">{formatMoney(c.opening, currency)}</td>
                    <td className={`px-5 py-2.5 text-right font-bold ${c.change >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {formatMoney(c.change, currency)}
                    </td>
                    <td className="px-5 py-2.5 text-right font-black text-slate-900">{formatMoney(c.closing, currency)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-black">
                <tr>
                  <td className="px-5 py-2.5">Total Cash &amp; Equivalents</td>
                  <td className="px-5 py-2.5 text-right">{formatMoney(data.opening_cash, currency)}</td>
                  <td className={`px-5 py-2.5 text-right ${data.net_cash_flow >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {formatMoney(data.net_cash_flow, currency)}
                  </td>
                  <td className="px-5 py-2.5 text-right text-[#1e3e6b]">{formatMoney(data.ledger_closing_cash, currency)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default CashFlowTab

