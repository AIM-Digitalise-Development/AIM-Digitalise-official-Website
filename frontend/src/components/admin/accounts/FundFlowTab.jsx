import React, { useEffect, useState } from 'react'
import { getFundFlow, formatMoney } from '../../../api/admin/journal'

const FundFlowTab = () => {
  const [data, setData] = useState(null)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchData = async () => {
    setLoading(true)
    setError('')
    try {
      const params = { currency }
      if (fromDate) params.from_date = fromDate
      if (toDate) params.to_date = toDate
      const res = await getFundFlow(params)
      if (res.data?.success) {
        setData(res.data.data)
      } else {
        setError(res.data?.message || 'Failed to load Fund Flow Statement.')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Fund Flow Statement.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [fromDate, toDate, currency])

  const currencies = data?.currencies || ['INR']
  const wc = data?.working_capital

  return (
    <div className="space-y-5">
      <div className="pb-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-[#1e3e6b] text-white text-xs font-black flex items-center justify-center">
              FF
            </span>
            <span>Fund Flow Statement</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Explains the change in Working Capital (Current Assets − Current Liabilities) via Sources &amp; Application of Funds.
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
              ? '✓ Reconciled (Sources − Applications = Δ Working Capital)'
              : `⚠ Difference: ${formatMoney(data.difference, currency)}`}
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70">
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
      </div>

      {error && (
        <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* KPIs */}
      {wc && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
              Opening Working Capital
            </span>
            <span className="text-xl font-black text-slate-800 mt-1 block">
              {formatMoney(wc.opening_wc, currency)}
            </span>
          </div>
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
              Closing Working Capital
            </span>
            <span className="text-xl font-black text-slate-800 mt-1 block">
              {formatMoney(wc.closing_wc, currency)}
            </span>
          </div>
          <div className="p-4 rounded-2xl border border-[#1e3e6b]/30 bg-[#1e3e6b]/5">
            <span className="text-[10px] font-black text-[#1e3e6b] uppercase tracking-wider block">
              Net Change in Working Capital
            </span>
            <span className={`text-xl font-black mt-1 block ${wc.net_wc_change >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {wc.net_wc_change >= 0 ? '+' : ''}{formatMoney(wc.net_wc_change, currency)}
            </span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-slate-400 text-xs font-semibold">Loading Fund Flow...</div>
      ) : data && wc && (
        <div className="space-y-6">
          {/* Statement 1: Schedule of Changes in Working Capital */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3 bg-[#1e3e6b] text-white font-black text-xs uppercase tracking-wider">
              Part 1 — Schedule of Changes in Working Capital
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Particulars</th>
                    <th className="px-4 py-2.5 text-right">Opening</th>
                    <th className="px-4 py-2.5 text-right">Closing</th>
                    <th className="px-4 py-2.5 text-right text-emerald-700">Increase in WC</th>
                    <th className="px-4 py-2.5 text-right text-rose-700">Decrease in WC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="bg-slate-50/70 font-black text-[10px] uppercase text-slate-500">
                    <td colSpan={5} className="px-4 py-1.5">Current Assets (A)</td>
                  </tr>
                  {wc.current_assets.map((item) => (
                    <tr key={`ca-${item.account_head_id}`}>
                      <td className="px-4 py-2.5 font-bold text-slate-800">
                        <span className="font-mono text-[11px] text-slate-400 mr-2">{item.code}</span>
                        {item.name}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-600">{formatMoney(item.opening, currency)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-800">{formatMoney(item.closing, currency)}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-emerald-700">{formatMoney(item.increase_wc, currency, true)}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-rose-700">{formatMoney(item.decrease_wc, currency, true)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-black text-slate-800">
                    <td className="px-4 py-2">Total Current Assets (A)</td>
                    <td className="px-4 py-2 text-right">{formatMoney(wc.opening_current_assets, currency)}</td>
                    <td className="px-4 py-2 text-right">{formatMoney(wc.closing_current_assets, currency)}</td>
                    <td colSpan={2}></td>
                  </tr>

                  <tr className="bg-slate-50/70 font-black text-[10px] uppercase text-slate-500">
                    <td colSpan={5} className="px-4 py-1.5">Current Liabilities (B)</td>
                  </tr>
                  {wc.current_liabilities.map((item) => (
                    <tr key={`cl-${item.account_head_id}`}>
                      <td className="px-4 py-2.5 font-bold text-slate-800">
                        <span className="font-mono text-[11px] text-slate-400 mr-2">{item.code}</span>
                        {item.name}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-600">{formatMoney(item.opening, currency)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-800">{formatMoney(item.closing, currency)}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-emerald-700">{formatMoney(item.increase_wc, currency, true)}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-rose-700">{formatMoney(item.decrease_wc, currency, true)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-black text-slate-800">
                    <td className="px-4 py-2">Total Current Liabilities (B)</td>
                    <td className="px-4 py-2 text-right">{formatMoney(wc.opening_current_liabilities, currency)}</td>
                    <td className="px-4 py-2 text-right">{formatMoney(wc.closing_current_liabilities, currency)}</td>
                    <td colSpan={2}></td>
                  </tr>
                </tbody>
                <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-black text-slate-900">
                  <tr>
                    <td className="px-4 py-3">Working Capital (A − B)</td>
                    <td className="px-4 py-3 text-right">{formatMoney(wc.opening_wc, currency)}</td>
                    <td className="px-4 py-3 text-right">{formatMoney(wc.closing_wc, currency)}</td>
                    <td colSpan={2} className={`px-4 py-3 text-right ${wc.net_wc_change >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {wc.net_wc_change >= 0 ? 'Net Increase: ' : 'Net Decrease: '}
                      {formatMoney(Math.abs(wc.net_wc_change), currency)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Statement 2: Sources & Application of Funds */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="px-5 py-3 bg-emerald-700 text-white font-black text-xs uppercase tracking-wider flex justify-between">
                <span>Part 2 — Sources of Funds (Inflow)</span>
                <span>Amount</span>
              </div>
              <div className="divide-y divide-slate-100 flex-1 text-xs">
                {data.sources.length === 0 ? (
                  <div className="px-5 py-6 text-center text-slate-400 italic">No fund sources recorded.</div>
                ) : (
                  data.sources.map((s, idx) => (
                    <div key={idx} className="px-5 py-3 flex justify-between items-center">
                      <div>
                        <span className="font-mono text-[11px] text-slate-400 mr-2">{s.code}</span>
                        <span className="font-bold text-slate-800">{s.name}</span>
                      </div>
                      <span className="font-bold text-emerald-700">{formatMoney(s.amount, currency)}</span>
                    </div>
                  ))
                )}
              </div>
              <div className="px-5 py-3 bg-slate-100 border-t-2 border-slate-300 flex justify-between font-black text-xs text-slate-900">
                <span>Total Sources</span>
                <span className="text-emerald-700">{formatMoney(data.total_sources, currency)}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="px-5 py-3 bg-rose-700 text-white font-black text-xs uppercase tracking-wider flex justify-between">
                <span>Part 2 — Application of Funds (Outflow)</span>
                <span>Amount</span>
              </div>
              <div className="divide-y divide-slate-100 flex-1 text-xs">
                {data.applications.length === 0 ? (
                  <div className="px-5 py-6 text-center text-slate-400 italic">No fund applications recorded.</div>
                ) : (
                  data.applications.map((a, idx) => (
                    <div key={idx} className="px-5 py-3 flex justify-between items-center">
                      <div>
                        <span className="font-mono text-[11px] text-slate-400 mr-2">{a.code}</span>
                        <span className="font-bold text-slate-800">{a.name}</span>
                      </div>
                      <span className="font-bold text-rose-700">{formatMoney(a.amount, currency)}</span>
                    </div>
                  ))
                )}
              </div>
              <div className="px-5 py-3 bg-slate-100 border-t-2 border-slate-300 flex justify-between font-black text-xs text-slate-900">
                <span>Total Applications</span>
                <span className="text-rose-700">{formatMoney(data.total_applications, currency)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default FundFlowTab

