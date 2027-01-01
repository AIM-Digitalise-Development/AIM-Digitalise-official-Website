import React, { useState, useEffect } from 'react'
import { Helmet } from 'react-helmet-async'
import { useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  getPartnerClients as getAdminClients,
  getPartnerClientById as getAdminClientById,
  updatePartnerClientDelivery as updateClientDelivery,
  getPartnerClientOrdersTemp as getAdminClientOrdersTemp
} from '../../api/partner'
import { isSaasClient } from '../../utils/subscription'
import { getInvoiceLogoHtml } from '../../utils/invoiceLogo'

const PartnerSubscribedClients = () => {
  const [productFilter, setProductFilter] = useState('All')
  const [clientSearch, setClientSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(tabParam || 'client_list')

  useEffect(() => {
    if (tabParam && tabParam !== 'products') {
      setActiveTab(tabParam)
    } else if (tabParam === 'products') {
      setActiveTab('client_list')
    }
  }, [tabParam])

  const handleTabChange = (tabId) => {
    setActiveTab(tabId)
    setSearchParams({ tab: tabId })
  }

  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)
  const [selectedClientDetails, setSelectedClientDetails] = useState(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [loadingClientDetail, setLoadingClientDetail] = useState(false)
  const [dossierTab, setDossierTab] = useState('profile')

  const flashSuccess = (msg) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(null), 3500) }
  const flashError = (msg) => { setError(msg); setTimeout(() => setError(null), 4000) }

  const [summary, setSummary] = useState({
    total_clients: 0,
    active_subscriptions: 0,
    total_revenue: 0
  })

  const formatCurrency = (amount) => {
    if (amount === undefined || amount === null) return '—'
    const val = typeof amount === 'string' ? parseFloat(amount) : amount
    return `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
  }

  const handleFetchClientDetails = async (clientId) => {
    setLoadingClientDetail(true)
    setError(null)
    try {
      const res = await getAdminClientById(clientId)
      if (res.data?.success) {
        setSelectedClientDetails(res.data.data)
        setDossierTab('profile')
        setShowDetailsModal(true)
      } else {
        flashError(res.data?.message || 'Failed to fetch client details')
      }
    } catch (err) {
      flashError(err.message || 'Error fetching client details')
    } finally {
      setLoadingClientDetail(false)
    }
  }

  const handleUpdateDeliveryDays = async (clientId, days) => {
    try {
      const res = await updateClientDelivery(clientId, days)
      if (res.data?.success) {
        flashSuccess(`Delivery set to ${days} days`)
        fetchClients()
        // If this client is currently selected, update their details modal too
        if (selectedClientDetails && selectedClientDetails.id === clientId) {
          const detailsRes = await getAdminClientById(clientId)
          if (detailsRes.data?.success) {
            setSelectedClientDetails(detailsRes.data.data)
          }
        }
      } else {
        flashError(res.data?.message || 'Failed to update delivery')
      }
    } catch (err) {
      flashError(err.message)
    }
  }

  const handleDownloadInvoice = (payment, clientDetails) => {
    const today = new Date(payment.created_at || Date.now())
    const invoiceDate = today.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    const invoiceNumber = `INV-${today.getTime()}-${Math.floor(Math.random() * 1000)}`

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice #${invoiceNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; color: #1e293b; }
            .bill-container { max-width: 800px; margin: 0 auto; padding: 30px; background: white; border: 1px solid #e2e8f0; border-radius: 12px; }
            .bill-header { text-align: center; border-bottom: 2px solid #1e3c5e; padding-bottom: 20px; margin-bottom: 20px; }
            .bill-title { font-size: 24px; font-weight: bold; color: #1e3c5e; }
            .bill-subtitle { color: #64748b; font-size: 14px; margin-top: 4px; }
            .bill-info { display: flex; justify-content: space-between; margin-bottom: 20px; padding: 15px; background: #f8fafc; border-radius: 8px; font-size: 13px; }
            .bill-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            .bill-table th { background: #1e3c5e; color: white; padding: 12px; text-align: left; font-size: 13px; }
            .bill-table td { padding: 12px; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
            .bill-total { text-align: right; padding: 20px; background: #f8fafc; border-radius: 8px; margin-top: 20px; font-size: 14px; }
            .bill-footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 11px; }
          </style>
        </head>
        <body>
          <div class="bill-container">
            <div class="bill-header" style="display: flex; justify-content: space-between; align-items: center; text-align: left;">
              ${getInvoiceLogoHtml()}
              <div style="text-align: right;">
                <div class="bill-title">AIM Digitalise</div>
                <div class="bill-subtitle">Payment Receipt / Tax Invoice</div>
              </div>
            </div>
            <div class="bill-info">
              <div>
                <strong>Client:</strong> ${clientDetails.client_name || clientDetails.company_name}<br/>
                <strong>Client ID:</strong> ${clientDetails.client_id}<br/>
                <strong>School/Org:</strong> ${clientDetails.company_name}
              </div>
              <div>
                <strong>Invoice #:</strong> ${invoiceNumber}<br/>
                <strong>Payment ID:</strong> ${payment.razorpay_payment_id || 'simulated_pay'}<br/>
                <strong>Date:</strong> ${invoiceDate}
              </div>
            </div>
            <table class="bill-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Cycle</th>
                  <th style="text-align: right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>Subscription Service Fees</strong><br/>
                    <span style="font-size: 11px; color:#64748b;">Period: ${payment.period_start ? formatDate(payment.period_start) : '—'} to ${payment.period_end ? formatDate(payment.period_end) : '—'}</span>
                  </td>
                  <td style="text-transform: capitalize;">${payment.cycle}</td>
                  <td style="text-align: right;">₹ ${parseFloat(payment.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                </tr>
              </tbody>
            </table>
            <div class="bill-total">
              <strong>Total Paid (incl. GST):</strong> <span style="font-size: 18px; color: #2563eb; font-weight: bold; margin-left: 10px;">₹ ${parseFloat(payment.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div class="bill-footer">
              <p>This is a system generated transaction invoice copy served for verification.</p>
              <p>AIM Digitalise Private Limited • support@aimdigitalise.com</p>
            </div>
          </div>
        </body>
      </html>
    `

    const blob = new Blob([htmlContent], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Receipt_${payment.razorpay_payment_id || 'invoice'}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const fetchClients = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getAdminClients()
      if (res.data?.success) {
        const all = res.data.data.all_clients || []
        // Filter out nexgn (SaaS Based Clients)
        const filtered = all.filter(c => !isSaasClient(c))
        setClients(filtered)

        // Calculate summary metrics (subscribed clients only)
        const total = filtered.length
        const active = filtered.filter(c => c.is_active).length
        const revenue = filtered.reduce((acc, c) => acc + (Number(c.processing_fee) || 0), 0)

        setSummary({
          total_clients: total,
          active_subscriptions: active,
          total_revenue: revenue
        })
      } else {
        setError(res.data?.message || 'Failed to fetch clients list')
      }
    } catch (err) {
      setError(err.message || 'An error occurred while fetching clients')
    } finally {
      setLoading(false)
    }
  }

  // ── TEMPORARY OFFLINE ORDERS (NEPAL) ──────────────────────────────────────
  const [tempOrders, setTempOrders] = useState([])
  const [loadingTempOrders, setLoadingTempOrders] = useState(false)
  const fetchTempOrders = async () => {
    setLoadingTempOrders(true)
    try {
      const res = await getAdminClientOrdersTemp()
      if (res.data?.success) {
        setTempOrders(res.data.data || [])
      }
    } catch (err) {
      console.error('Error fetching temp orders:', err)
    } finally {
      setLoadingTempOrders(false)
    }
  }

  useEffect(() => {
    fetchClients()
    fetchTempOrders()
  }, [])

  useEffect(() => {
    if (activeTab === 'nepal_offline') {
      fetchTempOrders()
    }
  }, [activeTab])

  const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    try {
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return '—'
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    } catch (e) {
      return '—'
    }
  }

  const getEndDate = (dateStr) => {
    if (!dateStr) return '—'
    try {
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return '—'
      d.setFullYear(d.getFullYear() + 1)
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    } catch (e) {
      return '—'
    }
  }

  // Filter subscription rows
  const filteredSubs = clients.filter(sub => {
    const matchesProduct = productFilter === 'All' || sub.product_category === productFilter
    const matchesStatus = statusFilter === 'All' || (statusFilter === 'ACTIVE' ? sub.is_active : !sub.is_active)

    const name = sub.client_name || ''
    const comp = sub.company_name || sub.school_name || ''
    const contact = sub.contact_person || ''
    const phone = sub.contact_number || sub.phone || ''
    const email = sub.email || ''
    const cid = sub.client_id || String(sub.id || '')
    const prod = sub.product_name || ''
    const partner = sub.partner_name || sub.sold_by || sub.sold_by_name || ''
    const city = sub.city || sub.district || ''
    const state = sub.state || ''

    const searchLower = clientSearch.trim().toLowerCase()

    const matchesSearch =
      !searchLower ||
      name.toLowerCase().includes(searchLower) ||
      comp.toLowerCase().includes(searchLower) ||
      contact.toLowerCase().includes(searchLower) ||
      phone.toLowerCase().includes(searchLower) ||
      email.toLowerCase().includes(searchLower) ||
      cid.toLowerCase().includes(searchLower) ||
      prod.toLowerCase().includes(searchLower) ||
      partner.toLowerCase().includes(searchLower) ||
      city.toLowerCase().includes(searchLower) ||
      state.toLowerCase().includes(searchLower)

    return matchesProduct && matchesStatus && matchesSearch
  })

  const hasActiveFilters = Boolean(
    clientSearch.trim() ||
    (productFilter && productFilter !== 'All') ||
    (statusFilter && statusFilter !== 'All')
  )

  return (
    <>
      <Helmet>
        <title>Subscription Clients | Partner Portal</title>
      </Helmet>

      <div className="space-y-6 select-none text-gray-200 animate-fade-in">
        {/* Header Section */}
        <div className="relative flex flex-col md:flex-row md:items-center justify-between pb-3 gap-3 min-h-[48px]">
          {/* Left Title */}
          <h1 className="text-3xl font-black text-white tracking-tight">
            Subscription
          </h1>

          {/* Center Branding */}
          <div className="text-center md:absolute md:left-1/2 md:-translate-x-1/2 mt-1 md:mt-0">
            <h2 className="text-lg font-extrabold text-white">AIM Digitalise pvt. ltd.</h2>
            <p className="text-xs font-bold text-gray-400">Financial Year: 2026-2027</p>
          </div>

          {/* Right Side: Refresh button */}
          <div className="w-48 flex justify-end">
            {activeTab === 'client_list' && (
              <button
                onClick={fetchClients}
                disabled={loading}
                className="px-4 py-2 border border-white/10 hover:border-[#ef4444] hover:bg-[#ef4444]/5 hover:text-[#ef4444] bg-[#151722] rounded-xl text-xs font-bold transition-all disabled:opacity-50 cursor-pointer text-gray-300 shadow-sm"
              >
                {loading ? 'Refreshing...' : 'Refresh Clients'}
              </button>
            )}
            {activeTab === 'nepal_offline' && (
              <button
                onClick={fetchTempOrders}
                disabled={loadingTempOrders}
                className="px-4 py-2 border border-white/10 hover:border-amber-400/50 hover:text-amber-300 bg-[#151722] rounded-xl text-xs font-bold transition-all disabled:opacity-50 cursor-pointer text-gray-300 shadow-sm"
              >
                {loadingTempOrders ? 'Refreshing...' : 'Refresh Orders'}
              </button>
            )}
          </div>
        </div>

        {/* Content Card Panel */}
        <div className="bg-[#151722] rounded-3xl border border-white/10 shadow-md p-6">

          {/* Navigation Tabs Row */}
          <div className="flex border-b border-white/10 mb-6 gap-2">
            <button
              onClick={() => handleTabChange('client_list')}
              className={`px-5 py-2.5 rounded-t-lg text-sm font-bold transition-all cursor-pointer border-t-2 ${activeTab === 'client_list'
                ? 'bg-[#151722] border-[#ef4444] text-[#ef4444] -mb-[13px] z-10'
                : 'bg-[#1a1e2d] hover:bg-[#1e2337]/10 text-gray-400 border-transparent'
                }`}
            >
              Client List
            </button>
            <button
              onClick={() => handleTabChange('nepal_offline')}
              className={`px-5 py-2.5 rounded-t-lg text-sm font-bold transition-all cursor-pointer border-t-2 flex items-center gap-1.5 ${activeTab === 'nepal_offline'
                ? 'bg-[#151722] border-[#ef4444] text-[#ef4444] -mb-[13px] z-10'
                : 'bg-[#1a1e2d] hover:bg-[#1e2337]/10 text-gray-400 border-transparent'
                }`}
            >
              <span>Offline Requests (Nepal)</span>
              {tempOrders.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/100 text-white">
                  {tempOrders.length}
                </span>
              )}
            </button>
            <button
              onClick={() => handleTabChange('follow_up')}
              className={`px-5 py-2.5 rounded-t-lg text-sm font-bold transition-all cursor-pointer border-t-2 ${activeTab === 'follow_up'
                ? 'bg-[#151722] border-[#ef4444] text-[#ef4444] -mb-[13px] z-10'
                : 'bg-[#1a1e2d] hover:bg-[#1e2337]/10 text-gray-400 border-transparent'
                }`}
            >
              Follow Up
            </button>
            <button
              onClick={() => handleTabChange('customization')}
              className={`px-5 py-2.5 rounded-t-lg text-sm font-bold transition-all cursor-pointer border-t-2 ${activeTab === 'customization'
                ? 'bg-[#151722] border-[#ef4444] text-[#ef4444] -mb-[13px] z-10'
                : 'bg-[#1a1e2d] hover:bg-[#1e2337]/10 text-gray-400 border-transparent'
                }`}
            >
              Customization
            </button>
            <button
              onClick={() => handleTabChange('due_payment')}
              className={`px-5 py-2.5 rounded-t-lg text-sm font-bold transition-all cursor-pointer border-t-2 ${activeTab === 'due_payment'
                ? 'bg-[#151722] border-[#ef4444] text-[#ef4444] -mb-[13px] z-10'
                : 'bg-[#1a1e2d] hover:bg-[#1e2337]/10 text-gray-400 border-transparent'
                }`}
            >
              Due Payment
            </button>
            <button
              onClick={() => handleTabChange('payment_report')}
              className={`px-5 py-2.5 rounded-t-lg text-sm font-bold transition-all cursor-pointer border-t-2 ${activeTab === 'payment_report'
                ? 'bg-[#151722] border-[#ef4444] text-[#ef4444] -mb-[13px] z-10'
                : 'bg-[#1a1e2d] hover:bg-[#1e2337]/10 text-gray-400 border-transparent'
                }`}
            >
              Payment Report
            </button>
            <button
              onClick={() => handleTabChange('next_renewal')}
              className={`px-5 py-2.5 rounded-t-lg text-sm font-bold transition-all cursor-pointer border-t-2 ${activeTab === 'next_renewal'
                ? 'bg-[#151722] border-[#ef4444] text-[#ef4444] -mb-[13px] z-10'
                : 'bg-[#1a1e2d] hover:bg-[#1e2337]/10 text-gray-400 border-transparent'
                }`}
            >
              Next Renewal
            </button>
          </div>

          {/* Tab 1 Content: Client List Table */}
          {activeTab === 'client_list' && (
            <div className="space-y-6">
              {/* Error alert */}
              {error && (
                <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/100/10 text-red-400 text-sm flex items-center justify-between animate-fade-in">
                  <span>{error}</span>
                  <button onClick={fetchClients} className="text-xs font-bold underline hover:no-underline">Try Again</button>
                </div>
              )}

              {/* Stats Cards Section */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {/* Card 1: Total Client */}
                <div className="group bg-gradient-to-br from-white to-indigo-50/20 rounded-2xl p-5 border border-white/10 shadow-sm hover:shadow-md hover:border-indigo-500/30 transition-all duration-300 flex items-center justify-between overflow-hidden relative animate-slide-up [animation-delay:100ms]">
                  <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-indigo-500/100/5 rounded-full blur-xl group-hover:scale-125 transition-all duration-500"></div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block font-sans">
                        {hasActiveFilters ? 'Filtered Subscribed Clients' : 'Total Subscribed Clients'}
                      </span>
                      {hasActiveFilters && (
                        <span className="text-[9px] font-extrabold text-indigo-400 bg-indigo-500/10 border border-indigo-500/30 px-1.5 py-0.2 rounded-full">
                          Filtered
                        </span>
                      )}
                    </div>
                    <span className="text-3xl font-black text-gray-100 mt-1.5 block tracking-tight">
                      {loading ? (
                        <span className="inline-block animate-pulse">...</span>
                      ) : (
                        hasActiveFilters ? filteredSubs.length : summary.total_clients
                      )}
                    </span>
                    <span className="text-[10px] font-bold text-indigo-500 mt-1 block">
                      {hasActiveFilters ? `${filteredSubs.length} matching result${filteredSubs.length === 1 ? '' : 's'}` : 'Custom portfolios'}
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center text-xl font-bold border border-indigo-500/20 group-hover:scale-110 group-hover:bg-indigo-500/100/150 group-hover:text-white transition-all duration-300 shadow-sm">
                    👥
                  </div>
                </div>

                {/* Card 2: Active Subscriptions */}
                <div className="group bg-gradient-to-br from-white to-emerald-50/20 rounded-2xl p-5 border border-white/10 shadow-sm hover:shadow-md hover:border-emerald-500/30 transition-all duration-300 flex items-center justify-between overflow-hidden relative animate-slide-up [animation-delay:200ms]">
                  <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-emerald-500/100/5 rounded-full blur-xl group-hover:scale-125 transition-all duration-500"></div>
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block font-sans">
                      {hasActiveFilters ? 'Filtered Active' : 'Active Subscriptions'}
                    </span>
                    <span className="text-3xl font-black text-emerald-400 mt-1.5 block tracking-tight">
                      {loading ? (
                        <span className="inline-block animate-pulse">...</span>
                      ) : (
                        hasActiveFilters ? filteredSubs.filter(c => c.is_active).length : summary.active_subscriptions
                      )}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-400 mt-1 block">
                      {loading ? '...' : (
                        hasActiveFilters
                          ? `${filteredSubs.filter(c => c.is_active).length} of ${filteredSubs.length} active`
                          : `${((summary.active_subscriptions / (summary.total_clients || 1)) * 100).toFixed(0)}% retention rate`
                      )}
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-xl font-bold border border-emerald-500/20 group-hover:scale-110 group-hover:bg-emerald-500/100/150 group-hover:text-white transition-all duration-300 shadow-sm">
                    🛡️
                  </div>
                </div>

                {/* Card 3: Total Revenue */}
                <div className="group bg-gradient-to-br from-white to-amber-50/20 rounded-2xl p-5 border border-white/10 shadow-sm hover:shadow-md hover:border-amber-500/30 transition-all duration-300 flex items-center justify-between overflow-hidden relative animate-slide-up [animation-delay:300ms]">
                  <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-amber-500/100/5 rounded-full blur-xl group-hover:scale-125 transition-all duration-500"></div>
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block font-sans">
                      {hasActiveFilters ? 'Filtered Revenue' : 'Total Revenue'}
                    </span>
                    <span className="text-3xl font-black text-aim-gold mt-1.5 block tracking-tight">
                      {loading ? (
                        <span className="inline-block animate-pulse">...</span>
                      ) : (
                        `₹${(hasActiveFilters ? filteredSubs.reduce((acc, c) => acc + (Number(c.processing_fee) || 0), 0) : summary.total_revenue).toLocaleString('en-IN')}`
                      )}
                    </span>
                    <span className="text-[10px] font-bold text-aim-gold mt-1 block">Recurring fees collected</span>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-aim-gold flex items-center justify-center text-xl font-bold border border-amber-500/20 group-hover:scale-110 group-hover:bg-aim-gold group-hover:text-white transition-all duration-300 shadow-sm">
                    ₹
                  </div>
                </div>
              </div>

              {/* Filters Panel Card */}
              <div className="bg-[#1a1e2d] rounded-2xl p-5 border border-white/10 shadow-sm flex flex-col md:flex-row gap-5 items-end mb-6">
                {/* Product dropdown */}
                <div className="w-full md:flex-grow">
                  <label className="block text-[9.5px] font-black text-gray-400 uppercase tracking-widest mb-1.5 font-sans">Product Wise Search</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </span>
                    <select
                      value={productFilter}
                      onChange={(e) => setProductFilter(e.target.value)}
                      className="w-full bg-[#151722] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-200 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all font-semibold"
                    >
                      <option value="All">All Categories</option>
                      <option value="static">Static Websites</option>
                      <option value="dynamic">Dynamic Websites</option>
                      <option value="ecommerce">E-Commerce</option>
                      <option value="mobile">Mobile Apps</option>
                    </select>
                  </div>
                </div>

                {/* Client Search */}
                <div className="w-full md:flex-grow">
                  <label className="block text-[9.5px] font-black text-gray-400 uppercase tracking-widest mb-1.5 font-sans">Client Name / Search</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      placeholder="Type to search client..."
                      className="w-full bg-[#151722] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all font-sans"
                    />
                  </div>
                </div>

                {/* Status Dropdown */}
                <div className="w-full md:w-56 shrink-0">
                  <label className="block text-[9.5px] font-black text-gray-400 uppercase tracking-widest mb-1.5 font-sans">Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full bg-[#151722] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-gray-200 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all font-semibold"
                  >
                    <option value="All">All Statuses</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              {/* Table Subtitle Bar */}
              <div className="flex items-center justify-between pb-3 border-b border-white/5">
                <h3 className="text-base font-bold text-gray-100 flex items-center gap-2">
                  <svg className="w-5 h-5 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  <span>Subscription Client List</span>
                </h3>
                <button
                  type="button"
                  onClick={() => alert('Exporting subscriptions...')}
                  className="px-4 py-2 bg-[#2563eb] hover:bg-[#1d4ed8] text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Export List</span>
                </button>
              </div>

              {/* Data Table */}
              <div className="bg-[#151722] rounded-2xl border border-white/10 shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-white/10 bg-[#1a1e2d] text-gray-400 font-bold uppercase tracking-wider">
                        <th className="px-6 py-4">Client ID</th>
                        <th className="px-6 py-4">Client Details</th>
                        <th className="px-6 py-4">Product</th>
                        <th className="px-6 py-4">Partner</th>
                        <th className="px-6 py-4 text-right">Setup Fee</th>
                        <th className="px-6 py-4 text-center">Delivery Days</th>
                        <th className="px-6 py-4 text-center">Status</th>
                        <th className="px-6 py-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-gray-200">
                      {loading ? (
                        <tr>
                          <td colSpan="8" className="text-center py-10 font-bold">
                            <span className="inline-block animate-spin mr-2">🔄</span> Loading subscriptions...
                          </td>
                        </tr>
                      ) : filteredSubs.length > 0 ? (
                        filteredSubs.map((sub) => (
                          <tr key={sub.client_id} className="hover:bg-[#1e2337]/5 transition-colors">
                            <td className="px-6 py-4 font-mono font-bold text-gray-400">{sub.client_id}</td>
                            <td className="px-6 py-4">
                              <p className="font-bold text-gray-100 text-sm">{sub.company_name}</p>
                              <p className="text-[10px] text-gray-400 font-medium">{sub.client_name || '—'}</p>
                            </td>
                            <td className="px-6 py-4">
                              <span className="px-2.5 py-1 rounded bg-white/10 text-gray-200 font-bold text-[10px] uppercase">
                                {sub.product_name}
                              </span>
                            </td>
                            <td className="px-6 py-4 font-semibold text-gray-200">
                              {sub.partner_name || '—'}
                            </td>
                            <td className="px-6 py-4 text-right font-black text-gray-100 text-sm">
                              ₹{Number(sub.processing_fee || 0).toLocaleString('en-IN')}.00
                            </td>
                            <td className="px-6 py-4 text-center">
                              <input
                                type="number"
                                min="0"
                                defaultValue={sub.delivery_after != null ? sub.delivery_after : 0}
                                onBlur={(e) => {
                                  const val = parseInt(e.target.value, 10)
                                  if (!isNaN(val) && val !== sub.delivery_after) {
                                    handleUpdateDeliveryDays(sub.id, val)
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    const val = parseInt(e.target.value, 10)
                                    if (!isNaN(val) && val !== sub.delivery_after) {
                                      handleUpdateDeliveryDays(sub.id, val)
                                      e.target.blur()
                                    }
                                  }
                                }}
                                className="w-16 px-1.5 py-0.5 text-center font-bold border border-white/10 hover:border-white/15 rounded focus:outline-none focus:border-[#38b34a] text-[10px]"
                              />
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border tracking-wider ${sub.is_active
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                }`}>
                                {sub.is_active ? 'ACTIVE' : 'INACTIVE'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <button
                                type="button"
                                onClick={() => handleFetchClientDetails(sub.id)}
                                className="p-1.5 rounded-lg border border-white/10 hover:border-blue-400/50/50 hover:bg-blue-500/100/15 hover:text-blue-300 transition-all font-bold cursor-pointer flex items-center justify-center mx-auto"
                                title="View Details"
                              >
                                <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="9" className="text-center py-12 text-gray-400">
                            <span className="text-3xl block">📁</span>
                            <p className="font-bold mt-2">No subscriptions match search criteria</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ══ CLIENT DETAILS MODAL (SIDE DRAWER) ════════════════════════════════════ */}
          <AnimatePresence>
            {showDetailsModal && selectedClientDetails && (
              <div className="fixed inset-0 z-50 flex items-center justify-end">
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.4 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-[#0f1117]"
                  onClick={() => setShowDetailsModal(false)}
                />

                {/* Slide-over panel */}
                <motion.div
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'tween', duration: 0.3 }}
                  className="relative w-full max-w-xl h-full shadow-2xl flex flex-col justify-between overflow-hidden z-10 bg-[#151722] border-l border-white/10"
                >
                  {loadingClientDetail && (
                    <div className="absolute inset-0 bg-[#151722]/80 backdrop-blur-sm z-20 flex items-center justify-center font-bold text-gray-300 text-xs">
                      ⏳ Updating details...
                    </div>
                  )}

                  {/* Header */}
                  <div className="px-6 py-5 flex items-center justify-between bg-[#1a1e2d] border-b border-white/10">
                    <div>
                      <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">Client Details Dossier</span>
                      <h3 className="text-lg font-black text-white leading-tight">{selectedClientDetails.company_name || selectedClientDetails.school_name}</h3>
                      <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
                        <span className="text-[10px] text-blue-400 font-bold font-mono tracking-wider">{selectedClientDetails.client_id}</span>
                        <span className="text-gray-500">•</span>
                        <span className="text-[10px] text-gray-400 font-medium">Connected Person: <strong className="text-gray-200">{selectedClientDetails.client_name}</strong></span>
                        <span className="text-gray-500">•</span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black border uppercase ${
                          selectedClientDetails.is_active
                            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                        }`}>
                          {selectedClientDetails.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-gray-100 hover:bg-[#1e2337]/10 transition-all cursor-pointer ml-3 flex-shrink-0"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Dossier Tabs */}
                  <div className="grid grid-cols-2 gap-2 bg-[#1a1e2d] border-b border-white/10 px-6 py-3 z-10 shrink-0">
                    {[
                      { id: 'profile', label: 'Company Profile', icon: '🏢' },
                      { id: 'school', label: 'School Metrics', icon: '🏫' },
                      { id: 'product', label: 'Product & Logistics', icon: '📦' },
                      { id: 'ledger', label: 'Payments Ledger', icon: '💳' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setDossierTab(t.id)}
                        className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer border ${
                          dossierTab === t.id
                            ? 'bg-[#1e3e6b] text-white border-[#1e3e6b] shadow-sm'
                            : 'bg-[#151722] hover:bg-[#1e2337]/5 text-gray-400 border-white/10'
                        }`}
                      >
                        <span>{t.icon}</span>
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Scrollable body */}
                  <div className="flex-1 overflow-y-auto px-6 py-6 bg-[#151722]">
                    <AnimatePresence mode="wait">
                      {dossierTab === 'profile' && (
                        <motion.div
                          key="profile"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.15 }}
                          className="space-y-6"
                        >
                          {/* Profile Section */}
                          <div>
                            <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-3.5 block font-sans">Client / Company Profile</h4>
                            <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px]">
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Email Address</span>
                                <p className="text-gray-100 font-medium mt-1 select-text">{selectedClientDetails.email}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Phone Number</span>
                                <p className="text-gray-100 font-medium mt-1 select-text">{selectedClientDetails.contact_number || selectedClientDetails.phone || '—'}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Client / Company Name</span>
                                <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.company_name || '—'}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Connected Person</span>
                                <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.client_name || '—'}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">GSTIN</span>
                                <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.gstin || '—'}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Portal Password</span>
                                <p className="text-gray-100 font-medium mt-1 font-mono">{selectedClientDetails.default_password || '—'}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Registration Date</span>
                                <p className="text-gray-100 font-medium mt-1">{formatDate(selectedClientDetails.created_at)}</p>
                              </div>
                            </div>
                          </div>

                          {/* Associated Partner Section */}
                          {selectedClientDetails.partner && (
                            <>
                              <div className="border-t border-white/5" />
                              <div>
                                <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-3.5 block font-sans">Associated Marketing Partner</h4>
                                <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px]">
                                  <div>
                                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Partner ID</span>
                                    <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.partner.partner_id}</p>
                                  </div>
                                  <div>
                                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Partner Name</span>
                                    <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.partner.name}</p>
                                  </div>
                                  <div>
                                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Email Address</span>
                                    <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.partner.email}</p>
                                  </div>
                                  <div>
                                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Contact Number</span>
                                    <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.partner.contact}</p>
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                        </motion.div>
                      )}

                      {dossierTab === 'school' && (
                        <motion.div
                          key="school"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.15 }}
                          className="space-y-6"
                        >
                          {/* School Registry Section */}
                          <div>
                            <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-3.5 block font-sans">School Registration Metrics</h4>
                            <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px]">
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">School Name</span>
                                <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.school_name || '—'}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Short Name</span>
                                <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.school_short_name || '—'}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Academic Session</span>
                                <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.school_session || '—'}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Total Students</span>
                                <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.total_students != null ? selectedClientDetails.total_students : selectedClientDetails.student_count || '—'}</p>
                              </div>
                              <div className="col-span-2">
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Residence Address</span>
                                <p className="text-gray-100 font-medium mt-1 leading-relaxed">
                                  {selectedClientDetails.address
                                    ? `${selectedClientDetails.address}, ${selectedClientDetails.district || ''}, ${selectedClientDetails.state || ''} - ${selectedClientDetails.pin_code || ''}`
                                    : '—'}
                                </p>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {dossierTab === 'product' && (
                        <motion.div
                          key="product"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.15 }}
                          className="space-y-6"
                        >
                          {/* Product Pricing & Logistics Section */}
                          <div>
                            <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-3.5 block font-sans">Product & Logistics Information</h4>
                            <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px]">
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Product Category</span>
                                <p className="text-blue-400 font-bold mt-1 uppercase">{selectedClientDetails.product_category}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Product Name</span>
                                <p className="text-gray-100 font-medium mt-1">{selectedClientDetails.product_name}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Setup Processing Fee</span>
                                <p className="text-gray-100 font-medium mt-1">{formatCurrency(selectedClientDetails.processing_fee)}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Monthly Subscription</span>
                                <p className="text-gray-100 font-medium mt-1">{formatCurrency(selectedClientDetails.monthly_subscription)}/mo</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Delivery Limit Date</span>
                                <p className="text-gray-100 font-medium mt-1">{formatDate(selectedClientDetails.delivery_date || selectedClientDetails.valid_until)}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block font-sans">Delivery Offset Days</span>
                                <div className="flex items-center gap-1.5 mt-1 font-sans">
                                  <input
                                    type="number"
                                    min="0"
                                    defaultValue={selectedClientDetails.delivery_after != null ? selectedClientDetails.delivery_after : 0}
                                    onBlur={(e) => {
                                      const val = parseInt(e.target.value, 10)
                                      if (!isNaN(val) && val !== selectedClientDetails.delivery_after) {
                                        handleUpdateDeliveryDays(selectedClientDetails.id, val)
                                      }
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        const val = parseInt(e.target.value, 10)
                                        if (!isNaN(val) && val !== selectedClientDetails.delivery_after) {
                                          handleUpdateDeliveryDays(selectedClientDetails.id, val)
                                          e.target.blur()
                                        }
                                      }
                                    }}
                                    className="w-14 px-1.5 py-0.5 bg-[#1a1e2d] border border-white/10 text-gray-100 text-center font-bold rounded text-xs focus:outline-none focus:border-blue-500"
                                  />
                                  <span className="text-gray-400 text-[10px]">days</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="border-t border-white/5" />

                          {/* Customizations Section */}
                          <div>
                            <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-3.5 block font-sans">Customizations & Upgrades</h4>
                            {selectedClientDetails.customizations && selectedClientDetails.customizations.length > 0 ? (
                              <div className="space-y-3 font-sans">
                                {selectedClientDetails.customizations.map((cust, idx) => (
                                  <div key={idx} className="p-3 bg-[#1a1e2d] border border-white/10 rounded-xl space-y-2 text-[10px]">
                                    <div className="flex justify-between items-center border-b border-white/5 pb-1.5">
                                      <span className="font-bold text-gray-200">{cust.customization_text}</span>
                                      <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 font-bold border border-amber-500/30 uppercase text-[9px]">{cust.status}</span>
                                    </div>
                                    {cust.admin_notes && <p className="text-gray-400 italic">Notes: {cust.admin_notes}</p>}
                                    <div className="flex justify-between items-center text-gray-400">
                                      <span>Quote Cost: <strong className="text-gray-200">{cust.amount ? formatCurrency(cust.amount) : 'Not Quoted'}</strong></span>
                                      <span>Submitted: {new Date(cust.submitted_at).toLocaleDateString('en-IN')}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-gray-400 italic text-[11px] font-sans">No customization requests recorded.</p>
                            )}
                          </div>
                        </motion.div>
                      )}

                      {dossierTab === 'ledger' && (
                        <motion.div
                          key="ledger"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.15 }}
                          className="space-y-6"
                        >
                          {/* Subscription Payment ledger history */}
                          <div>
                            <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-3.5 block font-sans">Subscription Payments & Receipts Ledger</h4>
                            {selectedClientDetails.payments && selectedClientDetails.payments.length > 0 ? (
                              <div className="space-y-3 font-sans">
                                {selectedClientDetails.payments.map((p, index) => {
                                  const start = p.period_covered?.start_date_formatted || (p.period_start ? formatDate(p.period_start) : '—')
                                  const end = p.period_covered?.end_date_formatted || (p.period_end ? formatDate(p.period_end) : '—')
                                  const formattedTotal = p.amount_formatted || formatCurrency(p.amount)
                                  const formattedGst = p.gst_amount_formatted || formatCurrency(p.gst_amount)
                                  const formattedSubtotal = p.amount_before_gst_formatted || formatCurrency(p.amount_before_gst || p.amount)

                                  return (
                                    <div key={index} className="p-3.5 bg-[#1a1e2d] border border-white/10 rounded-xl space-y-2 text-[10px]">
                                      <div className="flex justify-between items-center border-b border-white/5 pb-1.5">
                                        <span className="font-bold text-gray-400">Payment ID: <span className="font-mono text-blue-400">{p.payment_id || p.razorpay_payment_id}</span></span>
                                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 font-black border border-emerald-500/30 uppercase text-[9px]">{p.payment_status || p.status || 'Paid'}</span>
                                      </div>
                                      <div className="grid grid-cols-2 gap-y-2 gap-x-1 text-gray-300">
                                        <p><strong className="text-gray-200">Cycle:</strong> <span className="capitalize">{p.cycle_label || p.cycle}</span> ({p.months_paid || p.cycle_months || '—'} mo)</p>
                                        <p><strong className="text-gray-200">Period:</strong> {start} → {end}</p>
                                        <p className="col-span-2"><strong className="text-gray-200">Breakdown:</strong> {formattedSubtotal} + GST ({p.gst_percentage || 18}%): {formattedGst}</p>
                                        <p className="text-emerald-300 font-bold col-span-2"><strong>Total Paid:</strong> {formattedTotal}</p>
                                      </div>
                                      <div className="flex justify-between items-center pt-1.5 border-t border-dashed border-white/10">
                                        <span className="text-gray-400">Date: {p.payment_date_formatted || formatDate(p.payment_date || p.created_at)}</span>
                                        <button
                                          onClick={() => handleDownloadInvoice(p, selectedClientDetails)}
                                          className="px-2.5 py-1 bg-[#151722] hover:bg-[#1e2337]/10 border border-white/10 text-gray-300 rounded font-bold cursor-pointer text-[9px] transition-all"
                                        >
                                          📥 Receipt
                                        </button>
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            ) : (
                              <p className="text-gray-400 italic text-[11px] font-sans">No payments logged yet.</p>
                            )}
                          </div>

                          <div className="border-t border-white/5" />

                          {/* Add-on Services Payment History */}
                          <div>
                            <h4 className="text-[10px] font-black text-violet-600 uppercase tracking-widest mb-3.5 block font-sans">Add-on Services Payment History</h4>
                            {selectedClientDetails.addon_payments && selectedClientDetails.addon_payments.length > 0 ? (
                              <div className="space-y-3 font-sans">
                                {selectedClientDetails.addon_payments.map((p, idx) => (
                                  <div key={idx} className="p-3.5 bg-[#1a1e2d] border border-white/10 rounded-xl space-y-2 text-[10px]">
                                    <div className="flex justify-between items-center border-b border-white/5 pb-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-black border border-violet-200 uppercase text-[9px]">{p.addon_type}</span>
                                        {p.recipient_type && (
                                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                                            p.recipient_type === 'teacher' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                                          }`}>{p.recipient_type === 'teacher' ? '👨‍🏫 Staff' : '👥 Students'}</span>
                                        )}
                                      </div>
                                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 font-black border border-emerald-500/30 uppercase text-[9px]">{p.payment_status || 'Paid'}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-y-2 gap-x-1 text-gray-300">
                                      <p><strong className="text-gray-200">Count:</strong> {p.recipient_type === 'teacher' ? (p.teacher_count || '—') : (p.student_count || '—')}</p>
                                      <p><strong className="text-gray-200">Period:</strong> {p.start_date_formatted || '—'} → {p.end_date_formatted || '—'}</p>
                                      <p><strong className="text-gray-200">Subtotal:</strong> {p.subtotal_formatted || '—'}</p>
                                      <p><strong className="text-gray-200">GST:</strong> +{p.gst_amount_formatted || '—'}</p>
                                      <p className="text-emerald-300 font-bold col-span-2"><strong>Total Paid:</strong> {p.amount_formatted || formatCurrency(p.amount)}</p>
                                    </div>
                                    <div className="pt-1 border-t border-dashed border-white/10 text-gray-400">
                                      Date: {p.payment_date_formatted || '—'} · ID: <span className="font-mono text-blue-400">{p.payment_id || '—'}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-gray-400 italic text-[11px] font-sans">No add-on service payments recorded.</p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Footer */}
                  <div className="px-6 py-4 flex justify-end bg-[#1a1e2d] border-t border-white/10">
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className="px-4 py-2 bg-[#151722] hover:bg-[#1e2337]/10 text-gray-200 text-xs font-bold rounded-xl border border-white/10 cursor-pointer transition-all"
                    >
                      Close Panel
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* ── TAB: NEPAL OFFLINE REQUESTS ──────────────────────────────────── */}
          {activeTab === 'nepal_offline' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-white/5 gap-3">
                <div>
                  <h3 className="text-base font-bold text-gray-100 flex items-center gap-2">
                    <span className="text-amber-400">🇳🇵</span> Offline Cash Verification Requests (Nepal)
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Orders submitted by your clients from Nepal awaiting Admin offline cash verification and activation (read-only view).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-xl">
                    Pending Verification: <strong>{tempOrders.length}</strong>
                  </span>
                </div>
              </div>

              {loadingTempOrders ? (
                <div className="text-center py-16 text-gray-400 font-bold">
                  <span className="inline-block animate-spin mr-2">🔄</span> Loading offline requests…
                </div>
              ) : tempOrders.length === 0 ? (
                <div className="text-center py-16 text-gray-400 bg-[#1a1e2d]/50 rounded-2xl border border-dashed border-white/10">
                  <span className="text-4xl block mb-2">🇳🇵</span>
                  <p className="font-bold text-gray-300">No Pending Offline Orders</p>
                  <p className="text-xs text-gray-400 mt-1">
                    When your clients in Nepal complete checkout with "Pay to Admin", their requests will appear here.
                  </p>
                </div>
              ) : (
                <div className="bg-[#151722] rounded-2xl border border-white/10 shadow-md overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/10 bg-[#1a1e2d]/80 text-gray-400 font-bold uppercase tracking-wider text-[10px]">
                          <th className="px-5 py-4">Submitted Date</th>
                          <th className="px-5 py-4">Client / Institution</th>
                          <th className="px-5 py-4">Contact &amp; Location</th>
                          <th className="px-5 py-4">Product / Package</th>
                          <th className="px-5 py-4">Relationship Mgr</th>
                          <th className="px-5 py-4 text-right">Amount to Collect (NPR)</th>
                          <th className="px-5 py-4 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-gray-200">
                        {tempOrders.map((order) => {
                          const dateStr = new Date(order.created_at).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                          return (
                            <tr key={order.id} className="hover:bg-amber-500/100/150/10 transition-colors">
                              <td className="px-5 py-4 font-mono text-gray-400 whitespace-nowrap">
                                <div>{dateStr}</div>
                                <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                  ⏳ Pending Cash
                                </span>
                              </td>
                              <td className="px-5 py-4 font-semibold text-gray-100">
                                <div className="text-sm font-extrabold text-white">{order.client_name}</div>
                                <div className="text-xs text-gray-300">{order.school_name || order.company_name || '—'}</div>
                                {order.vat_pan_number && (
                                  <div className="text-[10px] text-gray-400 mt-0.5 font-mono">
                                    PAN/VAT: {order.vat_pan_number}
                                  </div>
                                )}
                              </td>
                              <td className="px-5 py-4 text-gray-300">
                                <div>📞 {order.contact_number}</div>
                                <div className="text-gray-400">✉️ {order.email}</div>
                                <div className="text-[10px] text-gray-400 mt-1">
                                  📍 {[order.district, order.state, order.pin_code].filter(Boolean).join(', ')}
                                </div>
                              </td>
                              <td className="px-5 py-4 font-semibold text-gray-200">
                                <div>{order.product_name}</div>
                                <div className="text-[10px] text-gray-400 mt-0.5">
                                  Category: {order.product_category || 'SaaS'}
                                </div>
                                {order.total_students > 1 && (
                                  <div className="text-[10px] text-indigo-400 font-bold mt-0.5">
                                    Students: {order.total_students}
                                  </div>
                                )}
                              </td>
                              <td className="px-5 py-4 text-gray-400">
                                <span className="font-semibold text-gray-200">
                                  {order.partner?.partner_name || order.partner_id || '—'}
                                </span>
                                {order.partner?.contact_no && (
                                  <div className="text-[10px] text-gray-400">{order.partner.contact_no}</div>
                                )}
                              </td>
                              <td className="px-5 py-4 text-right">
                                <div className="text-base font-black text-amber-400">
                                  NPR {Number(order.processing_fee || order.paid_amount || 0).toLocaleString()}
                                </div>
                                <div className="text-[10px] text-gray-400">
                                  (incl. {order.tax_rate || 13}% {order.tax_name || 'VAT'})
                                </div>
                              </td>
                              <td className="px-5 py-4 text-center">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold text-[10px]">
                                  ⏳ Pending Admin Approval
                                </span>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'follow_up' && (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
              <span className="text-4xl">📞</span>
              <h4 className="text-base font-bold text-gray-100 font-sans">Follow Up Reminders</h4>
              <p className="text-xs text-gray-400 max-w-sm leading-relaxed font-sans">
                Active follow-up schedules, client feedback timelines, and partner support logs will appear here.
              </p>
            </div>
          )}

          {/* Inactive Tab Placeholders */}
          {activeTab !== 'client_list' && activeTab !== 'nepal_offline' && activeTab !== 'follow_up' && (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-3.5">
              <span className="text-4xl">📄</span>
              <h4 className="text-base font-bold text-gray-100 capitalize">{activeTab.replace('_', ' ')} Tab Content</h4>
              <p className="text-xs text-gray-400 font-medium max-w-sm leading-relaxed font-sans">
                Dynamic configuration, custom fields, billing details, and reports for this tab will be displayed here.
              </p>
            </div>
          )}

        </div>
      </div>

    </>
  )
}

export default PartnerSubscribedClients
