import React, { useState, useEffect, useRef } from 'react'
import { Helmet } from 'react-helmet-async'
import { motion, AnimatePresence } from 'framer-motion'
import * as XLSX from 'xlsx'
import {
  getAdminClients,
  updateClientDelivery,
  getAdminSubscriptions,
  activateSubscription,
  deactivateSubscription,
  getAdminCustomizationRequests,
  setCustomizationAmount,
  updateCustomizationStatus,
  getAdminClientById,
  getAdminDuePayments,
  recordAdminOfflinePayment,
  getAdminClientOrdersTemp,
  approveAdminClientOrderTemp,
  rejectAdminClientOrderTemp,
  intakeAdminOfflineClient,
  syncInstituteProDemoZip,
  importClientSchoolDb,
} from '../../api/admin/partners'
import { purchaseApi } from '../../api'
import { isSaasClient } from '../../utils/subscription'
import { getInvoiceLogoHtml } from '../../utils/invoiceLogo'
import { useShortNameAvailability } from '../../hooks/useShortNameAvailability'
import ShortNameStatus from '../../components/common/ShortNameStatus'

const countryFlags = {
  IN: '🇮🇳',
  NP: '🇳🇵',
  BT: '🇧🇹',
}

// ─── Shared style helpers ─────────────────────────────────────────────────────
const inputCls = 'w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all bg-white disabled:bg-slate-50 disabled:text-slate-400'

// ─── Main Component ───────────────────────────────────────────────────────────
const AdminSaasClients = () => {
  // ── Flash ─────────────────────────────────────────────────────────────────
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)
  const flashSuccess = (msg) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(null), 3500) }
  const flashError = (msg) => { setError(msg); setTimeout(() => setError(null), 4000) }

  const getStatusBadgeClass = (status) => {
    const normalized = status ? status.toLowerCase() : '';
    if (normalized === 'active') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    } else if (normalized === 'inactive') {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    } else if (normalized === 'delivered') {
      return 'bg-blue-50 text-blue-700 border-blue-200';
    } else if (normalized === 'not delivered') {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-slate-50 text-slate-600 border-slate-200';
  }

  // ── Active Tab ─────────────────────────────────────────────────────────────
  const [activePageTab, setActivePageTab] = useState('show_clients')

  // ── CLIENTS ────────────────────────────────────────────────────────────────
  const [clients, setClients] = useState([])
  const [summary, setSummary] = useState(null)
  const [clientsLoading, setClientsLoading] = useState(true)
  const [clientSearch, setClientSearch] = useState('')
  const [productFilter, setProductFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedClientDetails, setSelectedClientDetails] = useState(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [dossierTab, setDossierTab] = useState('profile')

  const [copiedClientId, setCopiedClientId] = useState(false)

  const [liveStudentCount, setLiveStudentCount] = useState(null)

  const [fetchingStudentCount, setFetchingStudentCount] = useState(false)
  const [syncingDemoZip, setSyncingDemoZip] = useState(false)
  const [importingDbClientId, setImportingDbClientId] = useState(null)

  const handleSyncDemoZip = async () => {
    setSyncingDemoZip(true)
    try {
      const res = await syncInstituteProDemoZip()
      flashSuccess(res.data?.message || 'demo.zip synced successfully.')
    } catch (err) {
      flashError(err?.response?.data?.message || err.message || 'Failed to sync demo.zip')
    } finally {
      setSyncingDemoZip(false)
    }
  }

  const handleImportClientDb = async (client) => {
    setImportingDbClientId(client.id)
    try {
      const res = await importClientSchoolDb(client.id)
      flashSuccess(res.data?.message || `Database imported for ${client.school_short_name}`)
    } catch (err) {
      flashError(err?.response?.data?.message || err.message || 'Failed to import DB')
    } finally {
      setImportingDbClientId(null)
    }
  }

  // ── Exact Invoice Modal & Generator (verbatim match with Client Portal Products.jsx) ──
  const [exactInvoiceModal, setExactInvoiceModal] = useState({ show: false, data: null })
  const exactInvoiceRef = useRef(null)

  const INVOICE_CSS = `
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; padding: 20px; color: #1e293b; margin: 0; }
    .bill-container { max-width: 850px; margin: 0 auto; padding: 40px; background: white; border: 1px solid #e2e8f0; border-radius: 4px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .bill-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    .logo-circle { width: 85px; height: 85px; background: #c25e17; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 38px; font-weight: 800; }
    .company-info { text-align: right; font-size: 13px; color: #64748b; line-height: 1.5; }
    .company-info h2 { font-size: 22px; font-weight: 700; color: #c25e17; margin: 0 0 6px 0; }
    
    .invoice-divider-container { display: flex; align-items: center; margin: 24px 0; }
    .invoice-divider-line { flex: 1; height: 1px; background: #e2e8f0; }
    .invoice-divider-text { padding: 0 16px; font-size: 18px; font-weight: 700; color: #c25e17; letter-spacing: 0.05em; text-transform: uppercase; }

    .invoice-grid-section { display: flex; justify-content: space-between; margin-bottom: 30px; gap: 30px; }
    .invoice-left-side { width: 55%; display: flex; flex-direction: column; gap: 20px; }
    .invoice-right-side { width: 40%; }
    
    .address-block h4 { font-size: 14px; font-weight: 700; color: #64748b; margin: 0 0 6px 0; text-transform: uppercase; }
    .address-block p { font-size: 13px; color: #334155; margin: 0; line-height: 1.5; }
    .address-block .client-highlight-name { font-size: 16px; font-weight: 700; color: #c25e17; margin-bottom: 4px; }
    
    .meta-table { width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; font-size: 13px; }
    .meta-table td { padding: 8px 12px; border: 1px solid #e2e8f0; }
    .meta-table td.meta-label { background: #c25e17; color: white; font-weight: 600; width: 45%; }
    .meta-table td.meta-value { background: white; color: #475569; }

    .bill-table { width: 100%; border-collapse: collapse; margin: 24px 0; font-size: 13px; }
    .bill-table th { background: #c25e17; color: white; padding: 12px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; border: 1px solid #c25e17; }
    .bill-table th:first-child { text-align: center; width: 5%; }
    .bill-table th:nth-child(2) { text-align: left; width: 50%; }
    .bill-table th:nth-child(3), .bill-table th:nth-child(4), .bill-table th:nth-child(5) { text-align: right; width: 15%; }
    
    .bill-table td { padding: 16px 12px; border: 1px solid #e2e8f0; color: #334155; vertical-align: top; }
    .bill-table td.cell-center { text-align: center; }
    .bill-table td.cell-right { text-align: right; }
    .bill-table tr:nth-child(even) td { background-color: #fafafa; }
    
    .item-title { font-weight: 700; color: #0f172a; margin-bottom: 4px; }
    .item-desc { font-size: 12px; color: #64748b; line-height: 1.4; }

    .invoice-bottom-section { display: flex; justify-content: space-between; align-items: flex-start; margin-top: 20px; gap: 30px; }
    .terms-section { width: 50%; font-size: 12px; line-height: 1.6; }
    .terms-section h5 { font-size: 13px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0; }
    .terms-section p { color: #64748b; margin: 0 0 8px 0; }
    .thanks-msg { font-size: 13px; font-style: italic; color: #475569; margin-bottom: 20px; }

    .summary-section { width: 45%; }
    .summary-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 13px; }
    .summary-table td { padding: 6px 12px; text-align: right; color: #475569; }
    .summary-table td:last-child { width: 40%; font-weight: 600; color: #0f172a; }
    .summary-table tr.total-row td { font-size: 16px; font-weight: 800; color: #0f172a; border-top: 1px solid #e2e8f0; padding-top: 12px; }
    
    .balance-due-bar { background: #c25e17; color: white; display: flex; justify-content: space-between; padding: 12px 16px; font-size: 15px; font-weight: 700; border-radius: 2px; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 700; text-transform: uppercase; }

    @media print {
      body { background: white; padding: 0; }
      .bill-container { border: none; box-shadow: none; padding: 20px; max-width: 100%; }
    }
  `

  const buildExactInvoiceData = (payment, clientDetails) => {
    const p = payment || {}
    const c = clientDetails || p.client || {}

    const clientName = c.client_name || c.name || c.company_name || '—'
    const clientId = c.client_id || c.client_display_id || p.client_display_id || '—'
    const schoolName = c.school_name || c.company_name || '—'
    const address = c.address || c.registered_address || 'GD-3/1431,Rajdanga main road, Narkelbagan, East Kasba kasba'

    const payDate = p.payment_date || p.created_at || Date.now()
    const today = new Date(payDate)
    const invoiceDate = !isNaN(today.getTime())
      ? today.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
      : new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

    const invoiceNumber = p.invoice_id || p.payment_id || p.razorpay_payment_id || p.invoice_number || p.invoiceNo || 'INV-001'

    const rawCycle = (p.cycle || 'annual').toLowerCase()
    const totalAmount = Number(p.amount || 0)
    const subTotal = p.amount_before_gst ? Number(p.amount_before_gst) : (p.subtotal ? Number(p.subtotal) : Math.round((totalAmount / 1.18) * 100) / 100)
    const gstAmount = p.gst_amount ? Number(p.gst_amount) : Math.round((totalAmount - subTotal) * 100) / 100

    const periodStart = p.period_covered?.start_date_formatted || (p.period_start ? formatDate(p.period_start) : '—')
    const periodEnd = p.period_covered?.end_date_formatted || (p.period_end ? formatDate(p.period_end) : '—')

    const isAddon = Boolean(p.isAddon || p.addon_type)

    return {
      clientName,
      clientId,
      schoolName,
      address,
      invoiceNumber,
      invoiceDate,
      cycle: rawCycle,
      totalAmount,
      subTotal,
      gstAmount,
      periodStart,
      periodEnd,
      isAddon,
      addonType: p.addon_type,
      studentCount: p.student_count || p.teacher_count || 1,
    }
  }

  const getExactInvoiceHtml = (data) => {
    if (!data) return ''

    const isAddon = data.isAddon

    let lineItemsHtml = ''
    if (isAddon) {
      const count = data.studentCount || 1
      lineItemsHtml = `
        <tr>
          <td class="cell-center">1</td>
          <td>
            <div class="item-title">🔌 Add-on: ${data.addonType || 'Add-on Service'}</div>
            <div class="item-desc">
              Additional module activation.<br/>
              Billing Period: ${data.periodStart || '—'} to ${data.periodEnd || '—'}
            </div>
          </td>
          <td class="cell-right">${parseFloat(count).toFixed(2)}</td>
          <td class="cell-right">₹${(data.subTotal / count).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="cell-right" style="font-weight: bold;">₹${data.subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
      `
    } else {
      lineItemsHtml = `
        <tr>
          <td class="cell-center">1</td>
          <td>
            <div class="item-title">📆 Subscription Fee</div>
            <div class="item-desc">
              Academic portal system subscription.<br/>
              Billing Period: ${data.periodStart || '—'} to ${data.periodEnd || '—'} (Cycle: ${data.cycle})
            </div>
          </td>
          <td class="cell-right">1.00</td>
          <td class="cell-right">₹${data.subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="cell-right" style="font-weight: bold;">₹${data.subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
      `
    }

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Subscription Invoice ${data.invoiceNumber}</title>
          <style>${INVOICE_CSS}</style>
        </head>
        <body>
          <div class="bill-container">
            <div class="bill-header">
              ${getInvoiceLogoHtml()}
              <div class="company-info">
                <h2>AIM Digitalise</h2>
                #139, 3rd Floor, Rajdanga Main Road,<br/>
                Kolkata, West Bengal - 700107<br/>
                GSTIN: 19ABCCA9672L1Z0<br/>
                Email: support@aimdigitalise.com
              </div>
            </div>
            
            <div class="invoice-divider-container">
              <div class="invoice-divider-line"></div>
              <div class="invoice-divider-text">PROFORMA INVOICE</div>
              <div class="invoice-divider-line"></div>
            </div>
            
            <div class="invoice-grid-section">
              <div class="invoice-left-side">
                <div class="address-block">
                  <h4>BILL TO</h4>
                  <div class="client-highlight-name">${data.clientName}</div>
                  <p>
                    <strong>ID:</strong> ${data.clientId}<br/>
                    <strong>School:</strong> ${data.schoolName}<br/>
                    Registered Address: ${data.address}
                  </p>
                </div>
                <div class="address-block">
                  <h4>SHIP TO</h4>
                  <div class="client-highlight-name">${data.schoolName}</div>
                  <p>
                    ${data.address}
                  </p>
                </div>
              </div>
              
              <div class="invoice-right-side">
                <table class="meta-table">
                  <tr>
                    <td class="meta-label">Invoice#</td>
                    <td class="meta-value" style="font-family: monospace; font-weight: bold; color: #c25e17;">${data.invoiceNumber}</td>
                  </tr>
                  <tr>
                    <td class="meta-label">Invoice Date</td>
                    <td class="meta-value">${data.invoiceDate}</td>
                  </tr>
                  <tr>
                    <td class="meta-label">Terms</td>
                    <td class="meta-value">Due on Receipt</td>
                  </tr>
                  <tr>
                    <td class="meta-label">Due Date</td>
                    <td class="meta-value">${data.invoiceDate}</td>
                  </tr>
                </table>
              </div>
            </div>

            <table class="bill-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>ITEM & DESCRIPTION</th>
                  <th style="text-align: right;">QTY</th>
                  <th style="text-align: right;">RATE</th>
                  <th style="text-align: right;">AMOUNT</th>
                </tr>
              </thead>
              <tbody>
                ${lineItemsHtml}
              </tbody>
            </table>

            <div class="invoice-bottom-section">
              <div class="terms-section">
                <div class="thanks-msg">Thanks for your business.</div>
                <h5>Terms & Conditions</h5>
                <p>All payments must be made in full before the activation of any services.</p>
                <p style="font-size: 10px; color: #cbd5e1; margin-top: 8px;">This is a computer generated invoice and does not require a physical signature.</p>
              </div>
              
              <div class="summary-section">
                <table class="summary-table">
                  <tr>
                    <td>Sub Total</td>
                    <td>₹${data.subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                  <tr>
                    <td>GST Tax (18%)</td>
                    <td>₹${data.gstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                  <tr class="total-row">
                    <td>Total</td>
                    <td>₹${data.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                </table>
                
                <div class="balance-due-bar">
                  <span>Balance Due</span>
                  <span>₹0.00</span>
                </div>
              </div>
            </div>
          </div>
        </body>
      </html>
    `
  }

  const openExactInvoice = (payment, clientDetails) => {
    const data = buildExactInvoiceData(payment, clientDetails)
    setExactInvoiceModal({ show: true, data })
  }

  const downloadExactInvoice = (invoiceData) => {
    const fullHtml = getExactInvoiceHtml(invoiceData)
    const blob = new Blob([fullHtml], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Invoice_${invoiceData.invoiceNumber || 'bill'}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const printExactInvoice = (invoiceData) => {
    const html = getExactInvoiceHtml(invoiceData)
    const printWindow = window.open('', '_blank', 'width=900,height=800')
    if (printWindow) {
      printWindow.document.open()
      printWindow.document.write(html)
      printWindow.document.close()
      printWindow.focus()
      setTimeout(() => {
        printWindow.print()
      }, 500)
    }
  }

  // Alias for backward compatibility
  const handleDownloadInvoice = (payment, clientDetails) => {
    openExactInvoice(payment, clientDetails)
  }

  const triggerMockReminder = (client) => {
    alert(`✉️ Payment reminder sent successfully to ${client.client_name} (${client.email}) for ₹${Number(client.total_due_amount || 2500).toLocaleString()}.`)
  }

  const [loadingClientDetail, setLoadingClientDetail] = useState(false)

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
          // Temporarily set details from local updates, or refetch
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

  const formatCurrency = (amount) => {
    if (amount === undefined || amount === null) return '—'
    const val = typeof amount === 'string' ? parseFloat(amount) : amount
    return `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
  }

  const fetchClients = async () => {
    setClientsLoading(true); setError(null)
    try {
      const res = await getAdminClients()
      if (res.data?.success) {
        const all = Array.isArray(res.data.data?.all_clients) ? res.data.data.all_clients : []
        const filtered = all.filter(c => isSaasClient(c) && c.activated_at != null)
        setClients(filtered)
        setSummary({
          total_clients: filtered.length,
          active_clients: filtered.filter(c => c.is_active).length,
          total_revenue: filtered.reduce((acc, c) => acc + (Number(c.processing_fee) || 0), 0),
        })
      } else { setError(res.data?.message || 'Failed to fetch clients') }
    } catch (err) { setError(err.message) }
    finally { setClientsLoading(false) }
  }


  useEffect(() => { fetchClients() }, [])

  const filteredClients = clients.filter(c => {
    const matchesProduct = productFilter === 'All' || c.product_category === productFilter
    const itemStatus = c.status || (c.is_active ? 'Active' : 'Inactive');
    const matchesStatus = statusFilter === 'All' ||
      itemStatus.toLowerCase() === statusFilter.toLowerCase();

    const q = clientSearch.trim().toLowerCase()
    const name = c.client_name || ''
    const comp = c.company_name || c.school_name || ''
    const contact = c.contact_person || ''
    const phone = c.contact_number || c.phone || ''
    const email = c.email || ''
    const cid = String(c.client_id || c.id || '')
    const prod = c.product_name || ''
    const partner = c.partner_name || c.sold_by || c.sold_by_name || ''
    const city = c.city || c.district || ''
    const state = c.state || ''

    const matchesSearch =
      !q ||
      name.toLowerCase().includes(q) ||
      comp.toLowerCase().includes(q) ||
      contact.toLowerCase().includes(q) ||
      phone.toLowerCase().includes(q) ||
      email.toLowerCase().includes(q) ||
      cid.toLowerCase().includes(q) ||
      prod.toLowerCase().includes(q) ||
      partner.toLowerCase().includes(q) ||
      city.toLowerCase().includes(q) ||
      state.toLowerCase().includes(q)

    return matchesProduct && matchesStatus && matchesSearch
  })

  const hasActiveFilters = Boolean(
    clientSearch.trim() ||
    (productFilter && productFilter !== 'All') ||
    (statusFilter && statusFilter !== 'All')
  )

  // ── RENEWAL & CYCLE PRICING CALCULATOR ──────────────────────────────
  const [renewalSelectedCycles, setRenewalSelectedCycles] = useState({})
  const [renewalSearch, setRenewalSearch] = useState('')
  const [renewalHealthFilter, setRenewalHealthFilter] = useState('All')

  const RENEWAL_CYCLE_OPTIONS = [
    { value: 'monthly', label: 'Monthly (1 Month)' },
    { value: 'quarterly', label: 'Quarterly (3 Months)' },
    { value: 'half_yearly', label: 'Half-yearly (6 Months)' },
    { value: 'annual', label: 'Annually (12 Months)' },
  ]

  const getAgeBadgeInfo = (client) => {
    let days = client.age_days_left
    let label = client.age

    // Fallback calculation if age/age_days_left is not populated
    if (days === undefined || days === null) {
      const dateStr = client.period_end || client.valid_until || client.next_payment_date
      if (dateStr) {
        const diff = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24))
        days = diff
      } else {
        days = null
      }
    }

    if (days !== null && days !== undefined) {
      if (days < 0) {
        label = `${days} days` // Signed negative count: e.g. -5 days, -30 days
      } else if (days === 0) {
        label = 'Due today'
      } else {
        label = `${days} days left`
      }
    } else {
      label = 'Not set'
    }

    // Color Highlight Rules:
    // Subscription ends within 30 days or is overdue (days <= 30) -> RED
    // Rest of them (days > 30) -> NORMAL (Green)
    let badgeClass = 'bg-slate-50 text-slate-600 border-slate-200'
    let healthStatus = 'not_set'

    if (days !== null && days !== undefined) {
      if (days <= 30) {
        badgeClass = 'bg-rose-50 text-rose-700 border-rose-200 font-black'
        healthStatus = 'expiring'
      } else {
        badgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold'
        healthStatus = 'normal'
      }
    }

    return { label, days, badgeClass, healthStatus }
  }

  const normalizeCycleKey = (raw) => {
    if (!raw) return 'monthly'
    const c = String(raw).toLowerCase().trim()
    if (c === 'yearly' || c === 'year' || c === 'annually' || c === 'annual') return 'annual'
    if (c === 'half_yearly' || c === 'half-yearly' || c === 'half_year' || c === 'semi_annual' || c === 'biannual') return 'half_yearly'
    if (c === 'quarterly' || c === 'quarter') return 'quarterly'
    if (c === 'monthly' || c === 'month') return 'monthly'
    return 'monthly'
  }

  const getClientCycleData = (client, selectedCycleKey) => {
    const cycleKey = normalizeCycleKey(selectedCycleKey || client.default_next_cycle || 'monthly')

    // If API provided subscription_cycle_amounts dictionary:
    if (client.subscription_cycle_amounts && client.subscription_cycle_amounts[cycleKey]) {
      return client.subscription_cycle_amounts[cycleKey]
    }

    // Dynamic pricing fallback calculator
    const monthlyBase = Number(client.monthly_subscription || client.default_next_amount || 2500)
    const cycleMonthsMap = { monthly: 1, quarterly: 3, half_yearly: 6, annual: 12 }
    const cycleDiscounts = { monthly: 0, quarterly: 10, half_yearly: 15, annual: 20 }

    const months = cycleMonthsMap[cycleKey] || 1
    const discountPct = cycleDiscounts[cycleKey] || 0
    const baseTotal = monthlyBase * months
    const discountedTotal = baseTotal * (1 - discountPct / 100)
    const gstAmount = discountedTotal * 0.18
    const totalAmount = discountedTotal + gstAmount

    return {
      cycle: cycleKey,
      cycle_months: months,
      discount_percentage: discountPct,
      base_total: baseTotal,
      discounted_total: discountedTotal,
      gst_amount: gstAmount,
      total_amount: totalAmount,
      formatted_total: `₹ ${totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    }
  }

  // Helper: Only clients who have already paid at least 1st subscription payment belong in Next Renewal tab
  const isEligibleForRenewal = (client) => {
    return Boolean(
      client.has_sub_payment === true ||
      (client.latest_payment && (Number(client.latest_payment.amount) > 0 || client.latest_payment.payment_status === 'paid'))
    )
  }

  const renewalStats = clients.reduce((acc, c) => {
    if (!isEligibleForRenewal(c)) return acc

    acc.total += 1
    const ageInfo = getAgeBadgeInfo(c)
    if (ageInfo.healthStatus === 'expiring') acc.expiring += 1
    else if (ageInfo.healthStatus === 'normal') acc.normal += 1

    const cycle = normalizeCycleKey(renewalSelectedCycles[c.id] || c.default_next_cycle || 'monthly')
    const cData = getClientCycleData(c, cycle)
    acc.projected_revenue += Number(cData.total_amount || c.default_next_amount || 0)
    return acc
  }, { total: 0, expiring: 0, normal: 0, projected_revenue: 0 })

  // Filter and sort clients: Lowest remaining days at the top (-30, -6, 2, 30, 90, 365)
  const filteredRenewalClients = clients
    .filter(c => {
      // 1. Only show clients who have already paid their subscription
      if (!isEligibleForRenewal(c)) return false

      const ageInfo = getAgeBadgeInfo(c)
      const matchesHealth = renewalHealthFilter === 'All' ||
        (renewalHealthFilter === 'expiring' && ageInfo.healthStatus === 'expiring') ||
        (renewalHealthFilter === 'normal' && ageInfo.healthStatus === 'normal')

      const q = renewalSearch.toLowerCase().trim()
      const matchesSearch = !q ||
        (c.client_name || '').toLowerCase().includes(q) ||
        (c.company_name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.client_id || '').toString().toLowerCase().includes(q) ||
        (c.product_name || '').toLowerCase().includes(q)

      return matchesHealth && matchesSearch
    })
    .sort((a, b) => {
      const aInfo = getAgeBadgeInfo(a)
      const bInfo = getAgeBadgeInfo(b)
      const aDays = (aInfo.days !== null && aInfo.days !== undefined) ? aInfo.days : 999999
      const bDays = (bInfo.days !== null && bInfo.days !== undefined) ? bInfo.days : 999999
      return aDays - bDays
    })

  // ── LIVE STUDENT COUNT ─────────────────────────────────────────────
  const fetchLiveStudentCount = async (clientId) => {
    setLiveStudentCount(null)
    setFetchingStudentCount(true)
    try {
      const res = await getAdminClientById(clientId)
      if (res.data?.success) {
        const d = res.data.data
        setSelectedClientDetails(d)
        setLiveStudentCount(d.live_upload_student_count != null ? d.live_upload_student_count : null)
      }
    } catch (_) {
      setLiveStudentCount(null)
    } finally {
      setFetchingStudentCount(false)
    }
  }

  // ── DELIVERY MODAL ─────────────────────────────────────────────────────────
  const [deliveryModal, setDeliveryModal] = useState(false)
  const [deliveryClient, setDeliveryClient] = useState(null)
  const [deliveryDays, setDeliveryDays] = useState('')
  const [deliverySaving, setDeliverySaving] = useState(false)

  const openDeliveryModal = (client) => {
    setDeliveryClient(client)
    setDeliveryDays(client.delivery_after != null ? String(client.delivery_after) : '')
    setDeliveryModal(true)
  }
  const saveDelivery = async () => {
    const days = parseInt(deliveryDays, 10)
    if (isNaN(days) || days < 0) { flashError('Enter a valid number (0 or more)'); return }
    setDeliverySaving(true)
    try {
      const res = await updateClientDelivery(deliveryClient.id, days)
      if (res.data?.success) { flashSuccess(`Delivery set to ${days} days`); setDeliveryModal(false); fetchClients() }
      else flashError(res.data?.message || 'Failed to update delivery')
    } catch (err) { flashError(err.message) }
    finally { setDeliverySaving(false) }
  }

  // ── TEMPORARY OFFLINE ORDERS (NEPAL) ──────────────────────────────────────
  const [tempOrders, setTempOrders] = useState([])
  const [loadingTempOrders, setLoadingTempOrders] = useState(false)
  const [approvingOrderId, setApprovingOrderId] = useState(null)
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [selectedTempOrder, setSelectedTempOrder] = useState(null)
  const [modalDeliveryDays, setModalDeliveryDays] = useState(7)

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

  const handleApproveTempOrder = async () => {
    if (!selectedTempOrder) return
    setApprovingOrderId(selectedTempOrder.id)
    try {
      const res = await approveAdminClientOrderTemp(selectedTempOrder.id, { delivery_after: modalDeliveryDays })
      if (res.data?.success) {
        flashSuccess(`Order for "${selectedTempOrder.client_name}" approved! Generated Client ID: ${res.data.data?.client_id}`)
        fetchTempOrders()
        fetchClients()
        setShowApproveModal(false)
        setSelectedTempOrder(null)
      } else {
        flashError(res.data?.message || 'Failed to approve order')
      }
    } catch (err) {
      flashError(err.response?.data?.message || err.message)
    } finally {
      setApprovingOrderId(null)
    }
  }

  const handleRejectTempOrder = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete/reject this offline request from "${name}"?`)) return
    try {
      const res = await rejectAdminClientOrderTemp(id)
      if (res.data?.success) {
        flashSuccess('Temporary order removed successfully.')
        fetchTempOrders()
      } else {
        flashError(res.data?.message || 'Failed to remove order')
      }
    } catch (err) {
      flashError(err.message)
    }
  }

  useEffect(() => {
    fetchTempOrders()
  }, [])

  // ── INTAKE CLIENT (DIRECT / OFFLINE) ────────────────────────────────────────
  const [showIntakeModal, setShowIntakeModal] = useState(false)
  const [intakeSubmitting, setIntakeSubmitting] = useState(false)
  const [intakeSuccessResult, setIntakeSuccessResult] = useState(null)
  const [rmPartners, setRmPartners] = useState([])

  useEffect(() => {
    purchaseApi.fetchPartners()
      .then(result => {
        const list = Array.isArray(result) ? result : (result?.data || [])
        if (list.length > 0) setRmPartners(list)
      })
      .catch(err => console.error('Could not load partners for intake dropdown:', err))
  }, [])

  const initialIntakeState = {
    client_name: '',
    contact_number: '',
    email: '',
    school_name: '',
    company_name: '',
    school_short_name: '',
    school_session: '2026-27',
    total_students: '200',
    institution_type: 'Higher Secondary School',
    established_year: '',
    website: '',
    country_code: 'IN',
    district: '',
    state: 'West Bengal',
    pin_code: '',
    address: '',
    gstin: '',
    vat_pan_number: '',
    product_id: 15,
    processing_fee: 1180,
    monthly_subscription: 10,
    partner_id: '',
    payment_gateway: 'offline_cash',
    payment_id: 'cash',
    delivery_after: 7,
    activated_at: new Date().toISOString().split('T')[0],
    custom_password: '12345',
    send_welcome_email: true,
  }

  const [intakeForm, setIntakeForm] = useState(initialIntakeState)
  const intakeShortNameStatus = useShortNameAvailability(intakeForm.school_short_name)

  const handleCountryChangeInIntake = (code) => {
    if (code === 'NP') {
      setIntakeForm(prev => ({
        ...prev,
        country_code: 'NP',
        processing_fee: 2034,
        monthly_subscription: 20,
        state: prev.state === 'West Bengal' ? 'Bagmati' : prev.state,
      }))
    } else {
      setIntakeForm(prev => ({
        ...prev,
        country_code: 'IN',
        processing_fee: 1180,
        monthly_subscription: 10,
        state: prev.state === 'Bagmati' ? 'West Bengal' : prev.state,
      }))
    }
  }

  const handleSubmitIntake = async (e) => {
    e.preventDefault()
    if (!intakeForm.client_name || !intakeForm.contact_number || !intakeForm.email) {
      flashError('Client name, contact number, and email are required.')
      return
    }
    if (!intakeForm.school_name && !intakeForm.company_name) {
      flashError('Please enter the school or company name.')
      return
    }
    if (!intakeForm.partner_id) {
      flashError('Please select a Relationship Manager / Partner.')
      return
    }

    setIntakeSubmitting(true)
    try {
      const res = await intakeAdminOfflineClient(intakeForm)
      if (res.data?.success) {
        setIntakeSuccessResult(res.data.data)
        flashSuccess(`Client successfully onboarded! Invoice: ${res.data.data?.invoice_id}`)
        fetchClients()
      } else {
        flashError(res.data?.message || 'Failed to intake client.')
      }
    } catch (err) {
      flashError(err.response?.data?.message || err.message || 'Failed to submit intake form.')
    } finally {
      setIntakeSubmitting(false)
    }
  }

  useEffect(() => {
    if (activePageTab === 'subscriptions') fetchSubscriptions()
    if (activePageTab === 'customization') fetchCustomizationRequestsData(customizationFilters)
    if (activePageTab === 'due_payment') fetchDuePayments()
    if (activePageTab === 'nepal_offline') fetchTempOrders()
  }, [activePageTab])

  // ── CUSTOMIZATION ──────────────────────────────────────────────────────────
  const [customizationRequests, setCustomizationRequests] = useState([])
  const [loadingCustomization, setLoadingCustomization] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [showAmountModal, setShowAmountModal] = useState(false)
  const [amountForm, setAmountForm] = useState({ amount: '', admin_notes: '' })
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [statusForm, setStatusForm] = useState({ status: '', admin_notes: '' })
  const [customizationFilters, setCustomizationFilters] = useState({ status: '', search: '' })
  const [customizationStats, setCustomizationStats] = useState({
    total: 0,
    pending: 0,
    amount_set: 0,
    approved: 0,
    rejected: 0
  })

  const fetchCustomizationRequestsData = async (filters = {}) => {
    setLoadingCustomization(true)
    try {
      const res = await getAdminCustomizationRequests(filters)
      if (res.data?.success) {
        let requests = []
        if (Array.isArray(res.data.data?.requests)) {
          requests = res.data.data.requests
        } else if (Array.isArray(res.data.data)) {
          requests = res.data.data
        }
        setCustomizationRequests(requests)
        setCustomizationStats({
          total: requests.length,
          pending: requests.filter(r => r.status === 'pending').length,
          amount_set: requests.filter(r => r.status === 'amount_set').length,
          approved: requests.filter(r => r.status === 'approved').length,
          rejected: requests.filter(r => r.status === 'rejected').length
        })
      } else {
        flashError(res.data?.message || 'Failed to fetch customization requests')
      }
    } catch (err) {
      console.error(err)
      flashError('Failed to fetch customization requests: ' + err.message)
    } finally {
      setLoadingCustomization(false)
    }
  }

  const handleSetAmount = async (e) => {
    e.preventDefault()
    setLoadingCustomization(true)
    try {
      const res = await setCustomizationAmount(
        selectedRequest.id,
        parseFloat(amountForm.amount),
        amountForm.admin_notes
      )
      if (res.data?.success) {
        flashSuccess(`Amount ₹${amountForm.amount} set successfully!`)
        setShowAmountModal(false)
        setAmountForm({ amount: '', admin_notes: '' })
        fetchCustomizationRequestsData(customizationFilters)
        setSelectedRequest(null)
      } else {
        flashError(res.data?.message || 'Failed to set amount')
      }
    } catch (err) {
      flashError('Failed to set amount: ' + err.message)
    } finally {
      setLoadingCustomization(false)
    }
  }

  const handleUpdateStatus = async (e) => {
    e.preventDefault()
    setLoadingCustomization(true)
    try {
      const res = await updateCustomizationStatus(
        selectedRequest.id,
        statusForm.status,
        statusForm.admin_notes
      )
      if (res.data?.success) {
        flashSuccess(`Status updated to ${statusForm.status}!`)
        setShowStatusModal(false)
        setStatusForm({ status: '', admin_notes: '' })
        fetchCustomizationRequestsData(customizationFilters)
        setSelectedRequest(null)
      } else {
        flashError(res.data?.message || 'Failed to update status')
      }
    } catch (err) {
      flashError('Failed to update status: ' + err.message)
    } finally {
      setLoadingCustomization(false)
    }
  }

  const parseCustomizationText = (text) => {
    if (!text) return { title: 'Custom Upgrade', description: '' }
    const match = text.match(/^\[(.*?)\]\s*(?:\(Target Rollout:\s*(.*?)\))?\s*\n*([\s\S]*)$/)
    if (match) {
      return {
        title: match[1],
        rollout: match[2] || '',
        description: match[3].trim()
      }
    }
    return { title: 'Custom Upgrade', description: text }
  }

  const getStatusBadge = (status) => {
    const badges = {
      'pending': { color: 'text-amber-600 bg-amber-50 border-amber-100', text: 'Pending' },
      'amount_set': { color: 'text-blue-600 bg-blue-50 border-blue-100', text: 'Amount Set' },
      'approved': { color: 'text-emerald-600 bg-emerald-50 border-emerald-100', text: 'Approved' },
      'rejected': { color: 'text-rose-600 bg-rose-50 border-rose-100', text: 'Rejected' }
    }
    return badges[status?.toLowerCase()] || { color: 'text-amber-600 bg-amber-50 border-amber-100', text: status || 'Pending' }
  }

  const formatAmount = (amount) => {
    if (!amount) return '—'
    return `₹ ${parseFloat(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const truncateText = (text, maxLength = 100) => {
    if (!text) return ''
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + '...'
  }

  // ── SUBSCRIPTIONS ──────────────────────────────────────────────────────────
  const [subscriptions, setSubscriptions] = useState([])
  const [subscriptionsLoading, setSubscriptionsLoading] = useState(false)
  const [subSearch, setSubSearch] = useState('')
  const [togglingSubId, setTogglingSubId] = useState(null)

  const fetchSubscriptions = async () => {
    setSubscriptionsLoading(true)
    try {
      const res = await getAdminSubscriptions()
      if (res.data?.success) setSubscriptions(Array.isArray(res.data.data) ? res.data.data : [])
      else flashError(res.data?.message || 'Failed to fetch subscriptions')
    } catch (err) { flashError(err.message) }
    finally { setSubscriptionsLoading(false) }
  }

  const toggleSubscription = async (sub) => {
    setTogglingSubId(sub.id)
    try {
      const res = sub.is_active ? await deactivateSubscription(sub.id) : await activateSubscription(sub.id)
      if (res.data?.success) { flashSuccess(`Subscription ${sub.is_active ? 'deactivated' : 'activated'}`); fetchSubscriptions() }
      else flashError(res.data?.message || 'Failed')
    } catch (err) { flashError(err.message) }
    finally { setTogglingSubId(null) }
  }

  const filteredSubs = subscriptions.filter(s => {
    const q = subSearch.toLowerCase()
    return (s.client_name || '').toLowerCase().includes(q) || (s.product_name || '').toLowerCase().includes(q) || (s.billing_cycle || '').toLowerCase().includes(q)
  })

  // ── DUE PAYMENTS ───────────────────────────────────────────────────────────
  const [duePaymentsClients, setDuePaymentsClients] = useState([])
  const [duePaymentsSummary, setDuePaymentsSummary] = useState(null)
  const [loadingDuePayments, setLoadingDuePayments] = useState(false)
  const [dueSearchQuery, setDueSearchQuery] = useState('')
  const [dueStatusFilter, setDueStatusFilter] = useState('all') // 'all' | 'due' | 'paid'
  const [selectedDueClientModal, setSelectedDueClientModal] = useState(null)
  const [copiedDueClientId, setCopiedDueClientId] = useState(false)

  const fetchDuePayments = async () => {
    setLoadingDuePayments(true)
    try {
      const res = await getAdminDuePayments()
      if (res.data?.success && res.data.data) {
        setDuePaymentsClients(res.data.data.clients || [])
        setDuePaymentsSummary(res.data.data.summary || null)
      } else if (res.data?.success && res.data.clients) {
        setDuePaymentsClients(res.data.clients || [])
        setDuePaymentsSummary(res.data.summary || null)
      } else {
        flashError(res.data?.message || 'Failed to fetch due payments')
      }
    } catch (err) {
      flashError(err.message || 'Error fetching due payments')
    } finally {
      setLoadingDuePayments(false)
    }
  }

  const getFilteredDuePaymentsClients = () => {
    const q = dueSearchQuery.toLowerCase().trim()
    return duePaymentsClients
      .filter(c => {
        const matchesSearch = !q ||
          (c.client_name || '').toLowerCase().includes(q) ||
          (c.client_id || '').toString().toLowerCase().includes(q) ||
          (c.school_name || '').toLowerCase().includes(q) ||
          (c.company_name || '').toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q) ||
          (c.state || '').toLowerCase().includes(q)

        const matchesFilter = dueStatusFilter === 'all' ||
          (dueStatusFilter === 'due' && c.due_stamp === 'DUE') ||
          (dueStatusFilter === 'paid' && c.due_stamp === 'PAID') ||
          (dueStatusFilter === 'first_sub' && c.due_reasons?.some(r => r.key === 'first_subscription_unpaid')) ||
          (dueStatusFilter === 'renewal' && c.due_reasons?.some(r => r.key === 'subscription_renewal_due')) ||
          (dueStatusFilter === 'addons' && c.due_reasons?.some(r => r.key === 'extra_students' || r.key?.includes('addon') || r.key === 'customization'))

        return matchesSearch && matchesFilter
      })
      .sort((a, b) => (Number(b.due_days_count) || 0) - (Number(a.due_days_count) || 0))
  }

  const handleExportDuePaymentsExcel = () => {
    const rows = getFilteredDuePaymentsClients()
    if (!rows.length) {
      flashError('No due payment records to export.')
      return
    }

    const listData = rows.map((c, idx) => ({
      'S.No.': idx + 1,
      'Client ID': c.client_id || '',
      'Company / School Name': c.company_name || c.school_name || c.client_name || '',
      'School Name': c.school_name || '',
      'Contact Person': c.client_name || '',
      'Phone Number': c.contact_number || '',
      'Email': c.email || '',
      'Country': c.country_code || 'IN',
      'District': c.district || '',
      'State': c.state || '',
      'Product / Plan': c.product_name || 'Standard Plan',
      'Delivery Status': c.delivery_status_label || (c.delivery_date ? formatDate(c.delivery_date) : 'Pending Delivery'),
      'Validity / Status': c.age_formatted || 'Active',
      'Period End Date': c.period_end ? formatDate(c.period_end) : '',
      'Overdue Days': Number(c.due_days_count || 0),
      'Due Stamp': c.due_stamp || '',
      'Due Reasons': (c.due_reasons || []).map(r => r.label || r).join('; '),
      'Last Payment Amount (INR)': c.last_subscription_payment?.has_sub_payment ? Number(c.last_subscription_payment.amount || 0) : 0,
      'Last Payment Date': c.last_subscription_payment?.payment_date || 'N/A',
      'Billing Cycle': c.subscription_due?.next_cycle
        ? `${c.subscription_due.next_cycle} (Due)`
        : (c.last_subscription_payment?.cycle || 'Annual'),
      'Subscription Due (INR)': Number(c.subscription_due?.amount || 0),
      'Carryover Days': Number(c.subscription_due?.carryover_days || 0),
      'Live Students': Number(c.extra_students_due?.live_student_count || 0),
      'Paid Students Limit': Number(c.extra_students_due?.paid_student_count || 0),
      'Unpaid Extra Students': Number(c.extra_students_due?.extra_student_count || 0),
      'Extra Students Due (INR)': Number(c.extra_students_due?.amount || 0),
      'Cart Addons Count': Number(c.addons_cart_due?.item_count || 0),
      'Cart Addons Due (INR)': Number(c.addons_cart_due?.amount || 0),
      'Cart Addons Details': (c.addons_cart_due?.items || [])
        .map(item => `${item.addon_type} (${item.recipient_type || 'All'}): ₹${parseFloat(item.amount || 0).toFixed(2)}`)
        .join(' | '),
      'Customization Requests Count': Number(c.customization_due?.item_count || 0),
      'Customization Due (INR)': Number(c.customization_due?.amount || 0),
      'Customization Details': (c.customization_due?.items || [])
        .map(item => `${item.text} [${item.status || 'Pending'}]: ₹${parseFloat(item.total_amount_with_gst || 0).toFixed(2)}`)
        .join(' | '),
      'Total Due Amount (INR)': Number(c.total_due_amount || 0),
    }))

    const itemBreakdownData = []
    rows.forEach((c) => {
      const clientLabel = c.company_name || c.school_name || c.client_name || ''
      ;(c.addons_cart_due?.items || []).forEach((item) => {
        itemBreakdownData.push({
          'Client ID': c.client_id || '',
          'Company / School Name': clientLabel,
          'Contact Person': c.client_name || '',
          'Category': 'Cart Addon',
          'Item / Scope': item.addon_type || '',
          'Recipient / Status': item.recipient_type || 'All',
          'Base / Subtotal (INR)': Number(item.subtotal || 0),
          'GST (INR)': Number(item.gst_amount || 0),
          'Total Amount (INR)': Number(item.amount || 0),
        })
      })
      ;(c.customization_due?.items || []).forEach((item) => {
        const base = Number(item.base_amount || 0)
        const total = Number(item.total_amount_with_gst || 0)
        itemBreakdownData.push({
          'Client ID': c.client_id || '',
          'Company / School Name': clientLabel,
          'Contact Person': c.client_name || '',
          'Category': 'Customization',
          'Item / Scope': item.text || '',
          'Recipient / Status': item.status || 'Pending',
          'Base / Subtotal (INR)': base,
          'GST (INR)': Math.max(0, Math.round((total - base) * 100) / 100),
          'Total Amount (INR)': total,
        })
      })
    })

    const summaryData = [
      { Metric: 'Exported At', Value: new Date().toLocaleString() },
      { Metric: 'Active Filter', Value: dueStatusFilter },
      { Metric: 'Search Query', Value: dueSearchQuery || 'None' },
      { Metric: 'Exported Clients Count', Value: rows.length },
      { Metric: 'Total SaaS Clients', Value: duePaymentsSummary?.total_clients ?? duePaymentsClients.length },
      { Metric: 'Clients With Dues', Value: duePaymentsSummary?.due_clients_count ?? rows.filter(r => r.due_stamp === 'DUE').length },
      { Metric: 'Fully Paid Clients', Value: duePaymentsSummary?.paid_clients_count ?? rows.filter(r => r.due_stamp === 'PAID').length },
      { Metric: 'Total Dues Amount (INR)', Value: Number(duePaymentsSummary?.total_dues_amount ?? rows.reduce((sum, r) => sum + Number(r.total_due_amount || 0), 0)) },
      { Metric: 'Subscription Dues Breakdown (INR)', Value: Number(duePaymentsSummary?.breakdown?.subscription_dues || 0) },
      { Metric: 'Extra Students Dues Breakdown (INR)', Value: Number(duePaymentsSummary?.breakdown?.extra_students_dues || 0) },
      { Metric: 'Cart Addons Dues Breakdown (INR)', Value: Number(duePaymentsSummary?.breakdown?.addons_dues || 0) },
      { Metric: 'Customization Dues Breakdown (INR)', Value: Number(duePaymentsSummary?.breakdown?.customization_dues || 0) },
    ]

    const wb = XLSX.utils.book_new()

    const wsList = XLSX.utils.json_to_sheet(listData)
    wsList['!cols'] = [
      { wch: 6 }, { wch: 16 }, { wch: 30 }, { wch: 26 }, { wch: 22 }, { wch: 16 }, { wch: 28 },
      { wch: 10 }, { wch: 16 }, { wch: 16 }, { wch: 22 }, { wch: 20 }, { wch: 18 }, { wch: 15 },
      { wch: 13 }, { wch: 10 }, { wch: 34 }, { wch: 20 }, { wch: 16 }, { wch: 16 }, { wch: 18 },
      { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 18 }, { wch: 20 }, { wch: 16 }, { wch: 18 },
      { wch: 40 }, { wch: 22 }, { wch: 20 }, { wch: 40 }, { wch: 20 },
    ]
    XLSX.utils.book_append_sheet(wb, wsList, 'Due Payments List')

    if (itemBreakdownData.length > 0) {
      const wsItems = XLSX.utils.json_to_sheet(itemBreakdownData)
      wsItems['!cols'] = [
        { wch: 16 }, { wch: 30 }, { wch: 22 }, { wch: 16 }, { wch: 42 }, { wch: 18 },
        { wch: 18 }, { wch: 14 }, { wch: 18 },
      ]
      XLSX.utils.book_append_sheet(wb, wsItems, 'Addons & Customizations')
    }

    const wsSummary = XLSX.utils.json_to_sheet(summaryData)
    wsSummary['!cols'] = [{ wch: 36 }, { wch: 28 }]
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary')

    const dateStr = new Date().toISOString().split('T')[0]
    XLSX.writeFile(wb, `due-payments-report-${dateStr}.xlsx`)
    flashSuccess(`Exported ${rows.length} due payment record(s) to Excel.`)
  }

  // ── OFFLINE / MANUAL PAYMENT RECORDING ──────────────────────────────────────
  const [offlinePaymentModalClient, setOfflinePaymentModalClient] = useState(null)
  const [offlinePaymentForm, setOfflinePaymentForm] = useState({
    payment_mode: 'cash',
    reference_no: '',
    payment_date: new Date().toISOString().split('T')[0],
    notes: '',
    pay_subscription: true,
    subscription_cycle: 'annual',
    sub_amount: 0,
    pay_extra_students: true,
    extra_students_due: 0,
    pay_addons: true,
    addons_due: 0,
    pay_customizations: true,
    customization_due: 0,
    total_paid: 0,
  })
  const [submittingOfflinePayment, setSubmittingOfflinePayment] = useState(false)

  const openRecordPaymentModal = (client) => {
    const hasSubDue = Boolean(client.subscription_due?.is_due)
    const subAmt = Number(client.subscription_due?.amount || 0)
    const defaultCycle = client.subscription_due?.cycle || 'annual'

    const hasExtraDue = Boolean(client.extra_students_due?.is_due)
    const extraAmt = Number(client.extra_students_due?.amount || 0)

    const hasAddonDue = Boolean(client.addons_cart_due?.is_due)
    const addonAmt = Number(client.addons_cart_due?.amount || 0)

    const hasCustDue = Boolean(client.customization_due?.is_due)
    const custAmt = Number(client.customization_due?.amount || 0)

    const total = (hasSubDue ? subAmt : 0) + (hasExtraDue ? extraAmt : 0) + (hasAddonDue ? addonAmt : 0) + (hasCustDue ? custAmt : 0)

    setOfflinePaymentForm({
      payment_mode: 'cash',
      reference_no: '',
      payment_date: new Date().toISOString().split('T')[0],
      notes: '',
      pay_subscription: hasSubDue,
      subscription_cycle: defaultCycle,
      sub_amount: subAmt,
      pay_extra_students: hasExtraDue,
      extra_students_due: extraAmt,
      pay_addons: hasAddonDue,
      addons_due: addonAmt,
      pay_customizations: hasCustDue,
      customization_due: custAmt,
      total_paid: total > 0 ? total : Number(client.total_due_amount || 0),
    })
    setOfflinePaymentModalClient(client)
  }

  const handleToggleOfflineDueItem = (field, checked) => {
    setOfflinePaymentForm(prev => {
      const updated = { ...prev, [field]: checked }
      let total = 0
      if (updated.pay_subscription) total += Number(updated.sub_amount || 0)
      if (updated.pay_extra_students) total += Number(updated.extra_students_due || 0)
      if (updated.pay_addons) total += Number(updated.addons_due || 0)
      if (updated.pay_customizations) total += Number(updated.customization_due || 0)
      updated.total_paid = Math.round(total * 100) / 100
      return updated
    })
  }

  const handleRecordOfflinePaymentSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault()
    if (!offlinePaymentModalClient) return
    const amt = Number(offlinePaymentForm.total_paid)
    if (isNaN(amt) || amt <= 0) {
      flashError('Please enter a valid payment amount greater than zero.')
      return
    }

    setSubmittingOfflinePayment(true)
    try {
      const payload = {
        client_id: offlinePaymentModalClient.id,
        payment_mode: offlinePaymentForm.payment_mode,
        amount_paid: amt,
        payment_date: offlinePaymentForm.payment_date,
        reference_no: offlinePaymentForm.reference_no,
        notes: offlinePaymentForm.notes,
        pay_subscription: offlinePaymentForm.pay_subscription,
        subscription_cycle: offlinePaymentForm.subscription_cycle,
        sub_amount: offlinePaymentForm.sub_amount,
        pay_extra_students: offlinePaymentForm.pay_extra_students,
        extra_students_due: offlinePaymentForm.extra_students_due,
        pay_addons: offlinePaymentForm.pay_addons,
        addons_due: offlinePaymentForm.addons_due,
        pay_customizations: offlinePaymentForm.pay_customizations,
        customization_due: offlinePaymentForm.customization_due,
      }
      const res = await recordAdminOfflinePayment(payload)
      if (res.data?.success) {
        const clientRef = offlinePaymentModalClient
        flashSuccess(res.data.message || 'Payment recorded successfully!')
        setOfflinePaymentModalClient(null)
        if (selectedDueClientModal) setSelectedDueClientModal(null)
        // Refresh both Due Payments & Renewal Clients
        fetchDuePayments()
        fetchClients()

        // Open the exact invoice modal immediately for this recorded offline payment
        const offlineData = res.data.data || {}
        const recordedPayment = {
          id: 'offline_' + Date.now(),
          invoice_id: offlineData.invoice_id,
          payment_id: offlineData.reference_no,
          amount: offlineData.amount_paid || amt,
          payment_date: offlineData.payment_date || offlinePaymentForm.payment_date,
          cycle: offlineData.cycle || offlinePaymentForm.subscription_cycle || 'annual',
          period_start: offlineData.period_start,
          period_end: offlineData.period_end,
          student_count: offlineData.student_count || clientRef.total_students || clientRef.live_student_count,
          payment_mode: offlineData.payment_mode || offlinePaymentForm.payment_mode,
          payment_status: 'paid',
          notes: offlineData.notes || offlinePaymentForm.notes,
          actions_done: offlineData.actions_done,
        }
        const clientInfo = offlineData.client || clientRef
        openExactInvoice(recordedPayment, clientInfo)
      } else {
        flashError(res.data?.message || 'Failed to record offline payment')
      }
    } catch (err) {
      flashError(err.response?.data?.message || err.message || 'Error recording offline payment')
    } finally {
      setSubmittingOfflinePayment(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <>
      <Helmet><title>SaaS Based Clients | Admin Panel</title></Helmet>

      {/* ══ DELIVERY MODAL ══════════════════════════════════════════════════════ */}
      {deliveryModal && deliveryClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 border border-slate-200/80">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-black text-slate-800 flex items-center gap-2"><span className="text-purple-500">🚚</span> Edit Delivery After</h3>
              <button onClick={() => setDeliveryModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 text-xl cursor-pointer">×</button>
            </div>
            <div className="mb-1 p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-400 font-semibold">Client</p>
              <p className="text-sm font-black text-slate-800">{deliveryClient.client_name}</p>
              <p className="text-[10px] text-slate-400">{deliveryClient.email}</p>
            </div>
            <div className="mt-4 space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Delivery After (days)</label>
              <input type="number" min="0" value={deliveryDays} onChange={e => setDeliveryDays(e.target.value)} className={inputCls} autoFocus />
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setDeliveryModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-500 hover:bg-slate-50 cursor-pointer">Cancel</button>
              <button onClick={saveDelivery} disabled={deliverySaving} className="flex-1 py-2.5 rounded-xl bg-purple-600 text-white text-sm font-bold hover:bg-purple-700 disabled:opacity-50 cursor-pointer">{deliverySaving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {/* ══ SET AMOUNT MODAL ══════════════════════════════════════════════════════ */}
      {showAmountModal && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 border border-slate-200/80">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-black text-slate-800 flex items-center gap-2"><span className="text-[#3b82f6]">💵</span> Set Customization Quote</h3>
              <button onClick={() => { setShowAmountModal(false); setSelectedRequest(null); }} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 text-xl cursor-pointer">×</button>
            </div>
            <div className="mb-1 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <p className="text-[10px] text-slate-400 font-semibold uppercase">Client</p>
              <p className="font-black text-slate-800">{selectedRequest.client?.name || selectedRequest.client_display_id}</p>
              <p className="text-[10px] text-slate-400 mt-1 font-semibold uppercase">Description</p>
              <p className="text-slate-600 line-clamp-3 font-normal mt-0.5">{selectedRequest.customization_text}</p>
            </div>
            <form onSubmit={handleSetAmount} className="space-y-4 mt-4 text-xs font-bold">
              <div className="space-y-1.5">
                <label className="text-slate-500 uppercase tracking-wider block">Quote Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={amountForm.amount}
                  onChange={e => setAmountForm({ ...amountForm, amount: e.target.value })}
                  placeholder="Enter quote amount in INR..."
                  className={inputCls}
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-500 uppercase tracking-wider block">Admin Notes</label>
                <textarea
                  value={amountForm.admin_notes}
                  onChange={e => setAmountForm({ ...amountForm, admin_notes: e.target.value })}
                  placeholder="Notes shown to the client on invoice..."
                  rows="3"
                  className={`${inputCls} resize-none`}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowAmountModal(false); setSelectedRequest(null); }} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-500 hover:bg-slate-50 cursor-pointer">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 cursor-pointer">Set Quote</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ UPDATE STATUS MODAL ══════════════════════════════════════════════════ */}
      {showStatusModal && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 border border-slate-200/80">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-black text-slate-800 flex items-center gap-2"><span className="text-[#8b5cf6]">⚙️</span> Update Request Status</h3>
              <button onClick={() => { setShowStatusModal(false); setSelectedRequest(null); }} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 text-xl cursor-pointer">×</button>
            </div>
            <div className="mb-1 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <p className="text-[10px] text-slate-400 font-semibold uppercase">Client</p>
              <p className="font-black text-slate-800">{selectedRequest.client?.name || selectedRequest.client_display_id}</p>
              <p className="text-[10px] text-slate-400 mt-1 font-semibold uppercase">Current Status</p>
              <p className="text-slate-600 font-black mt-0.5 capitalize">{selectedRequest.status}</p>
            </div>
            <form onSubmit={handleUpdateStatus} className="space-y-4 mt-4 text-xs font-bold">
              <div className="space-y-1.5">
                <label className="text-slate-500 uppercase tracking-wider block">New Status</label>
                <select
                  required
                  value={statusForm.status}
                  onChange={e => setStatusForm({ ...statusForm, status: e.target.value })}
                  className={inputCls}
                >
                  <option value="">Select Status...</option>
                  <option value="pending">Pending</option>
                  <option value="amount_set">Amount Set</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-500 uppercase tracking-wider block">Admin Notes</label>
                <textarea
                  value={statusForm.admin_notes}
                  onChange={e => setStatusForm({ ...statusForm, admin_notes: e.target.value })}
                  placeholder="Notes about this status update..."
                  rows="3"
                  className={`${inputCls} resize-none`}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowStatusModal(false); setSelectedRequest(null); }} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-500 hover:bg-slate-50 cursor-pointer">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-purple-600 text-white text-sm font-bold hover:bg-purple-700 cursor-pointer">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: Direct / Offline Client Intake ── */}
      {showIntakeModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-4xl w-full shadow-2xl border border-slate-100 my-8 max-h-[90vh] overflow-y-auto">

            {/* Header */}
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-2xl shadow-inner">
                  📥
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                    Direct / Offline Client Intake
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                      Auto-Sequence
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Onboard cash, direct, or offline clients. Unified invoice sequence, external DB config, and credentials will auto-execute.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowIntakeModal(false)
                  setIntakeSuccessResult(null)
                }}
                className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>

            {/* If Success Result Available */}
            {intakeSuccessResult ? (
              <div className="space-y-6 py-4">
                <div className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white p-6 rounded-3xl shadow-lg text-center space-y-2">
                  <span className="text-5xl block mb-2">🎉</span>
                  <h4 className="text-2xl font-black">Client Successfully Onboarded!</h4>
                  <p className="text-emerald-100 text-sm max-w-md mx-auto">
                    Client record has been registered with status <span className="font-bold underline text-white">PAID</span> and all backend automations were triggered.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-bold">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Generated Credentials</span>
                    <div className="flex justify-between items-center py-1 border-b border-slate-200">
                      <span className="text-slate-600 font-medium">Client ID:</span>
                      <span className="font-mono text-sm font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                        {intakeSuccessResult.client_id}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-slate-200">
                      <span className="text-slate-600 font-medium">Default Password:</span>
                      <span className="font-mono text-sm font-bold text-slate-800 bg-white px-2 py-0.5 rounded-md border border-slate-300">
                        {intakeSuccessResult.default_password}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1">
                      <span className="text-slate-600 font-medium">Login Portal:</span>
                      <span className="text-blue-600 underline text-[11px] font-mono">
                        aimdigitalise.com/client/login
                      </span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Automations & Tax Invoice</span>
                    <div className="flex justify-between items-center py-1 border-b border-slate-200">
                      <span className="text-slate-600 font-medium">Unified Tax Invoice:</span>
                      <span className="font-mono text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        {intakeSuccessResult.invoice_id}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-slate-200">
                      <span className="text-slate-600 font-medium">External DB Registered:</span>
                      <span>{intakeSuccessResult.db_registered ? '✅ Configured' : 'ℹ️ Not Required / Standalone'}</span>
                    </div>
                    <div className="flex justify-between items-center py-1">
                      <span className="text-slate-600 font-medium">Welcome Email:</span>
                      <span>{intakeSuccessResult.email_sent ? '✅ Dispatched to Client' : 'ℹ️ Skipped / Offline'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIntakeSuccessResult(null)
                      setIntakeForm(initialIntakeState)
                    }}
                    className="flex-1 py-3 rounded-xl border border-slate-300 text-sm font-bold text-slate-600 hover:bg-slate-50 cursor-pointer transition-all"
                  >
                    ➕ Intake Another Client
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowIntakeModal(false)
                      setIntakeSuccessResult(null)
                    }}
                    className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md cursor-pointer transition-all"
                  >
                    Done (View in Client List)
                  </button>
                </div>
              </div>
            ) : (
              /* Intake Form */
              <form onSubmit={handleSubmitIntake} className="space-y-6">

                {/* 1. School & Client Profile */}
                <div>
                  <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                    <span>🏫</span>
                    <span>1. Institution & Client Info</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-bold">
                    <div className="space-y-1">
                      <label className="text-slate-600 block">Client / Principal Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. PALASH GHOSH"
                        value={intakeForm.client_name}
                        onChange={e => setIntakeForm({ ...intakeForm, client_name: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-600 block">Contact Mobile Number *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 9734074135"
                        value={intakeForm.contact_number}
                        onChange={e => setIntakeForm({ ...intakeForm, contact_number: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-600 block">Client Email Address *</label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. school@gmail.com"
                        value={intakeForm.email}
                        onChange={e => setIntakeForm({ ...intakeForm, email: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1 md:col-span-2">
                      <label className="text-slate-600 block">School / Institution Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Mission Ramkrishna Vidyapith"
                        value={intakeForm.school_name}
                        onChange={e => setIntakeForm({ ...intakeForm, school_name: e.target.value, company_name: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block flex items-center justify-between">
                        <span>School Short Code *</span>
                        <span className="text-[10px] text-slate-400 font-normal">sub-db name</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. mrv or bbs_saptagram"
                        value={intakeForm.school_short_name}
                        onChange={e => setIntakeForm({ ...intakeForm, school_short_name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
                        className={`${inputCls} font-mono`}
                      />
                      <ShortNameStatus status={intakeShortNameStatus.status} message={intakeShortNameStatus.message} lightBg />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">Academic Session</label>
                      <input
                        type="text"
                        placeholder="e.g. 2026-27"
                        value={intakeForm.school_session}
                        onChange={e => setIntakeForm({ ...intakeForm, school_session: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">Total / Tentative Students</label>
                      <input
                        type="number"
                        min="1"
                        placeholder="e.g. 200"
                        value={intakeForm.total_students}
                        onChange={e => setIntakeForm({ ...intakeForm, total_students: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">
                        Select Relationship Manager <span className="text-red-500">*</span>
                      </label>
                      <select
                        required
                        value={intakeForm.partner_id}
                        onChange={e => setIntakeForm({ ...intakeForm, partner_id: e.target.value })}
                        className={`${inputCls} cursor-pointer`}
                      >
                        <option value="">Select RM / Partner</option>
                        {rmPartners.map(p => (
                          <option key={p.id} value={p.partner_id}>
                            {p.partner_name} — {p.partner_id}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* 2. Location & Tax */}
                <div className="pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                    <span>📍</span>
                    <span>2. Location & Regional Tax</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-bold">
                    <div className="space-y-1">
                      <label className="text-slate-600 block">Country</label>
                      <select
                        value={intakeForm.country_code}
                        onChange={e => handleCountryChangeInIntake(e.target.value)}
                        className={inputCls}
                      >
                        <option value="IN">🇮🇳 India (GST 18%)</option>
                        <option value="NP">🇳🇵 Nepal (VAT 13%)</option>
                        <option value="BT">🇧🇹 Bhutan</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">State / Province *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. West Bengal"
                        value={intakeForm.state}
                        onChange={e => setIntakeForm({ ...intakeForm, state: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">District *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Murshidabad"
                        value={intakeForm.district}
                        onChange={e => setIntakeForm({ ...intakeForm, district: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">PIN / Postal Code *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 742132"
                        value={intakeForm.pin_code}
                        onChange={e => setIntakeForm({ ...intakeForm, pin_code: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1 md:col-span-3">
                      <label className="text-slate-600 block">Full Street Address *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Vill- Parsalika, Po- Fatepur, PS- Burwan"
                        value={intakeForm.address}
                        onChange={e => setIntakeForm({ ...intakeForm, address: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">
                        {intakeForm.country_code === 'NP' ? 'PAN / VAT No.' : 'GSTIN (Optional)'}
                      </label>
                      <input
                        type="text"
                        placeholder={intakeForm.country_code === 'NP' ? 'e.g. 601234567' : 'e.g. 19ABCDE1234F1Z5'}
                        value={intakeForm.country_code === 'NP' ? intakeForm.vat_pan_number : intakeForm.gstin}
                        onChange={e => setIntakeForm({ ...intakeForm, gstin: e.target.value, vat_pan_number: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Product & Payment Details */}
                <div className="pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                    <span>💳</span>
                    <span>3. Product & Offline Payment</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-bold">
                    <div className="space-y-1 md:col-span-2">
                      <label className="text-slate-600 block">Selected Product *</label>
                      <select
                        value={intakeForm.product_id}
                        onChange={e => {
                          const pid = Number(e.target.value)
                          const isNp = intakeForm.country_code === 'NP'
                          let fee = isNp ? 2034 : 1180
                          let sub = isNp ? 20 : 10
                          if (pid === 11) { fee = 5000; sub = 1999 }
                          if (pid === 12) { fee = 8000; sub = 3499 }
                          setIntakeForm({ ...intakeForm, product_id: pid, processing_fee: fee, monthly_subscription: sub })
                        }}
                        className={inputCls}
                      >
                        <option value={15}>NEXGN Institute Pro (Per Student School ERP)</option>
                        <option value={18}>NEXGN Institute Plus (Higher Ed College ERP)</option>
                        <option value={11}>NEXGN ERP Pro (Corporate)</option>
                        <option value={12}>NEXGN ERP Premium Plus</option>
                        <option value={9}>NEXGN Accounts & Billing</option>
                        <option value={10}>NEXGN Payroll</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">Payment Mode</label>
                      <select
                        value={intakeForm.payment_gateway}
                        onChange={e => setIntakeForm({ ...intakeForm, payment_gateway: e.target.value })}
                        className={inputCls}
                      >
                        <option value="offline_cash">💵 Cash Payment</option>
                        <option value="bank_transfer">🏛️ Bank Transfer / NEFT</option>
                        <option value="upi">📱 UPI / QR</option>
                        <option value="cheque">📝 Cheque</option>
                        <option value="direct_deal">🤝 Direct Deal</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">Transaction Ref / Receipt No</label>
                      <input
                        type="text"
                        placeholder="e.g. cash, UTR12345678"
                        value={intakeForm.payment_id}
                        onChange={e => setIntakeForm({ ...intakeForm, payment_id: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">
                        Processing Fee Paid ({intakeForm.country_code === 'NP' ? 'NPR' : 'INR'}) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={intakeForm.processing_fee}
                        onChange={e => setIntakeForm({ ...intakeForm, processing_fee: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">
                        Monthly Rate ({intakeForm.country_code === 'NP' ? 'NPR' : 'INR'}/student)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={intakeForm.monthly_subscription}
                        onChange={e => setIntakeForm({ ...intakeForm, monthly_subscription: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">Payment / Activation Date</label>
                      <input
                        type="date"
                        value={intakeForm.activated_at}
                        onChange={e => setIntakeForm({ ...intakeForm, activated_at: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 block">Delivery After (Days)</label>
                      <input
                        type="number"
                        min="0"
                        max="90"
                        value={intakeForm.delivery_after}
                        onChange={e => setIntakeForm({ ...intakeForm, delivery_after: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Credentials & Automations */}
                <div className="pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                    <span>⚙️</span>
                    <span>4. Credentials & Automated Triggers</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-bold items-center">
                    <div className="space-y-1">
                      <label className="text-slate-600 block">Initial Password</label>
                      <input
                        type="text"
                        value={intakeForm.custom_password}
                        onChange={e => setIntakeForm({ ...intakeForm, custom_password: e.target.value })}
                        className={`${inputCls} font-mono`}
                      />
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={intakeForm.send_welcome_email}
                          onChange={e => setIntakeForm({ ...intakeForm, send_welcome_email: e.target.checked })}
                          className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                        />
                        <span>Send Official Welcome Email with Credentials to Client</span>
                      </label>
                      <p className="text-[10px] text-slate-400 font-normal pl-6">
                        Dispatches automated welcome email with login portal link, generated Client ID, and password.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowIntakeModal(false)}
                    className="flex-1 py-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-500 hover:bg-slate-50 cursor-pointer transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={intakeSubmitting}
                    className="flex-2 py-3 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 text-white text-sm font-bold shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer transition-all flex items-center justify-center gap-2"
                  >
                    {intakeSubmitting ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Processing Intake & Automations...</span>
                      </>
                    ) : (
                      <>
                        <span>📥</span>
                        <span>Confirm & Intake Client (Generate Invoice)</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ══ PAGE BODY ═════════════════════════════════════════════════════════════ */}
      <div className="space-y-6 select-none text-slate-700 animate-fade-in">

        {/* Header */}
        <div className="relative flex flex-col md:flex-row md:items-center justify-between pb-3 gap-3 min-h-[48px]">
          <h1 className="text-3xl font-black text-[#1e3e6b] tracking-tight">SaaS Based Clients</h1>
          <div className="text-center md:absolute md:left-1/2 md:-translate-x-1/2">
            <h2 className="text-lg font-extrabold text-[#1e3e6b]">AIM Digitalise pvt. ltd.</h2>
            <p className="text-xs font-bold text-slate-500">Financial Year: 2026-2027</p>
          </div>
          <div className="flex items-center gap-2 justify-end flex-wrap">
            <button
              type="button"
              onClick={handleSyncDemoZip}
              disabled={syncingDemoZip}
              className="px-4 py-2 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Rebuild demo.zip from the Institute Pro demo/ folder"
            >
              <span>{syncingDemoZip ? '⏳' : '🔄'}</span>
              <span>{syncingDemoZip ? 'Syncing Zip...' : 'Sync Demo Zip'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIntakeForm(initialIntakeState)
                setIntakeSuccessResult(null)
                setShowIntakeModal(true)
              }}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl text-xs font-bold shadow-sm hover:shadow transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span className="text-sm">➕</span>
              <span>Intake Client (Offline / Direct)</span>
            </button>
            {activePageTab === 'show_clients' && <button onClick={fetchClients} disabled={clientsLoading} className="px-4 py-2 border border-slate-200 hover:border-[#38b34a] hover:text-[#38b34a] bg-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer shadow-sm">{clientsLoading ? 'Loading...' : '↺ Refresh'}</button>}
            {activePageTab === 'nepal_offline' && <button onClick={fetchTempOrders} disabled={loadingTempOrders} className="px-4 py-2 border border-slate-200 hover:border-amber-500 hover:text-amber-600 bg-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer shadow-sm">{loadingTempOrders ? 'Loading...' : '↺ Refresh Orders'}</button>}
            {activePageTab === 'subscriptions' && <button onClick={fetchSubscriptions} disabled={subscriptionsLoading} className="px-4 py-2 border border-slate-200 hover:border-blue-400 hover:text-blue-600 bg-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer shadow-sm">{subscriptionsLoading ? 'Loading...' : '↺ Refresh'}</button>}
            {activePageTab === 'due_payment' && <button onClick={fetchDuePayments} disabled={loadingDuePayments} className="px-4 py-2 border border-slate-200 hover:border-blue-400 hover:text-blue-600 bg-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer shadow-sm">{loadingDuePayments ? 'Loading...' : '↺ Refresh Dues'}</button>}
          </div>
        </div>

        {/* Flash messages */}
        {error && <div className="p-3 rounded-xl border border-red-400/20 bg-red-50 text-red-600 text-sm font-semibold flex items-center gap-2">⚠️ {error}</div>}
        {successMsg && <div className="p-3 rounded-xl border border-emerald-400/20 bg-emerald-50 text-emerald-700 text-sm font-semibold flex items-center gap-2">✅ {successMsg}</div>}

        {/* Main card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-md p-6">

          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1 border-b border-slate-200/60 pb-3 mb-6">
            {[
              { id: 'show_clients', label: 'Client List' },
              { id: 'nepal_offline', label: 'Offline Requests (Nepal)', count: tempOrders.length },
              { id: 'follow_up', label: 'Follow Up' },
              { id: 'customization', label: 'Customization' },
              { id: 'renewal', label: 'Next Renewal' },
              { id: 'due_payment', label: 'Due Payment' },
              { id: 'payment_report', label: 'Payment Report' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActivePageTab(tab.id)}
                className={`px-5 py-2.5 rounded-t-xl text-xs font-bold transition-all cursor-pointer border-t-2 flex items-center gap-1.5 ${activePageTab === tab.id
                  ? 'bg-white border-[#ef4444] text-[#ef4444] -mb-[13px] z-10'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-400 border-transparent'
                  }`}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* ── TAB: CLIENTS ──────────────────────────────────────────────────── */}
          {activePageTab === 'show_clients' && (
            <div className="space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-md flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                        {hasActiveFilters ? 'Filtered SaaS Clients' : 'Total SaaS Clients'}
                      </span>
                      {hasActiveFilters && (
                        <span className="text-[9px] font-extrabold text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded-full">
                          Filtered
                        </span>
                      )}
                    </div>
                    <span className="text-3xl font-black text-blue-500 mt-1.5 block">
                      {clientsLoading ? '...' : (hasActiveFilters ? filteredClients.length : (summary?.total_clients ?? clients.length))}
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">👥</div>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-md flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      {hasActiveFilters ? 'Filtered Active' : 'Active Subscriptions'}
                    </span>
                    <span className="text-3xl font-black text-emerald-500 mt-1.5 block">
                      {clientsLoading ? '...' : (hasActiveFilters ? filteredClients.filter(c => c.is_active || (c.status && c.status.toLowerCase() === 'active')).length : (summary?.active_clients ?? 0))}
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center border border-emerald-100">✅</div>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-md flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      {hasActiveFilters ? 'Filtered Revenue' : 'Total Revenue'}
                    </span>
                    <span className="text-3xl font-black text-amber-600 mt-1.5 block">
                      {clientsLoading ? '...' : `₹${(hasActiveFilters ? filteredClients.reduce((acc, c) => acc + (Number(c.processing_fee) || 0), 0) : (summary?.total_revenue ?? 0)).toLocaleString('en-IN')}`}
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-yellow-50 flex items-center justify-center border border-yellow-100">₹</div>
                </div>
              </div>
              {/* Filters Panel Card */}
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-5 items-end mb-6">
                {/* Product wise search */}
                <div className="w-full md:flex-grow">
                  <label className="block text-[9.5px] font-black text-slate-500 uppercase tracking-widest mb-1.5 font-sans">Product Wise Search</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </span>
                    <select
                      value={productFilter}
                      onChange={(e) => setProductFilter(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all font-semibold"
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
                  <label className="block text-[9.5px] font-black text-slate-500 uppercase tracking-widest mb-1.5 font-sans">Client Name / Search</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      placeholder="Type to search client..."
                      className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all font-sans"
                    />
                  </div>
                </div>

                {/* Status Dropdown */}
                <div className="w-full md:w-56 shrink-0">
                  <label className="block text-[9.5px] font-black text-slate-550 uppercase tracking-widest mb-1.5 font-sans">Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all font-semibold"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Not Delivered">Not Delivered</option>
                  </select>
                </div>
              </div>
              {/* Table */}
              {clientsLoading ? (
                <div className="text-center py-12 font-bold text-slate-400">
                  <span className="inline-block animate-spin mr-2">🔄</span>Loading...
                </div>
              ) : filteredClients.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <span className="text-4xl block">👥</span>
                  <p className="font-bold mt-2">No clients found</p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-400 font-bold uppercase tracking-wider">
                          <th className="px-5 py-4">Client-ID</th>
                          <th className="px-5 py-4">Client Details</th>
                          <th className="px-5 py-4">Product</th>
                          <th className="px-5 py-4">Partner</th>
                          <th className="px-5 py-4 text-right">Setup Fee</th>
                          <th className="px-5 py-4 text-center">Delivery Days</th>
                          <th className="px-5 py-4 text-center">Status</th>
                          <th className="px-5 py-4 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {filteredClients.map(c => (
                          <tr key={c.id} className="hover:bg-slate-50/50">

                            <td className="px-5 py-4 whitespace-nowrap">
                              {/* ID Section */}
                              {c.id ? (
                                <div className="font-mono font-bold text-blue-600 text-[11px]">
                                  {c.client_id}
                                </div>
                              ) : (
                                <div className="text-slate-300 font-bold">—</div>
                              )}

                              {/* Date Section */}
                              {c.activated_at || c.valid_until ? (
                                <div className="font-mono font-semibold text-slate-500 text-[10px] whitespace-nowrap mt-0.5">
                                  {formatDate(c.activated_at || c.delivery_date)}
                                </div>
                              ) : (
                                <div className="text-slate-300 font-bold">—</div>
                              )}
                            </td>

                            <td className="px-5 py-4">
                              <p className="font-bold text-slate-800 text-sm">{c.company_name || '—'}</p>
                              <p className="text-[10px] text-slate-400">{c.client_name || ''}</p>
                            </td>
                            <td className="px-5 py-4 font-semibold text-slate-700">
                              <div>{c.product_name || '—'}</div>
                              <div className="text-[10px] text-slate-400 mt-1 font-medium flex items-center gap-1">
                                <span>Tentitive users:</span>
                                <span className="font-bold text-slate-600">{c.total_students ?? c.student_count ?? '—'}</span>
                              </div>
                            </td>
                            <td className="px-5 py-4 text-slate-500">{c.partner_name || '—'}</td>
                            <td className="px-5 py-4 text-right font-black text-slate-800">
                              ₹{Number(c.processing_fee || 0).toLocaleString('en-IN')}
                            </td>
                            <td className="px-5 py-4 text-center">
                              <input
                                type="number"
                                min="0"
                                defaultValue={c.delivery_after != null ? c.delivery_after : 0}
                                onBlur={(e) => {
                                  const val = parseInt(e.target.value, 10)
                                  if (!isNaN(val) && val !== c.delivery_after) {
                                    handleUpdateDeliveryDays(c.id, val)
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    const val = parseInt(e.target.value, 10)
                                    if (!isNaN(val) && val !== c.delivery_after) {
                                      handleUpdateDeliveryDays(c.id, val)
                                      e.target.blur()
                                    }
                                  }
                                }}
                                className="w-16 px-1.5 py-0.5 text-center font-bold border border-slate-200 hover:border-slate-300 rounded focus:outline-none focus:border-[#38b34a] text-[10px]"
                              />
                            </td>
                            <td className="px-5 py-4 text-center">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border whitespace-nowrap ${getStatusBadgeClass(c.status || (c.is_active ? 'Active' : 'Inactive'))}`}>
                                {c.status || (c.is_active ? 'Active' : 'Inactive')}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-center">
                              <div className="flex gap-2 justify-center">
                                <button
                                  onClick={() => handleFetchClientDetails(c.id)}
                                  className="p-1.5 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-600 transition-all font-bold cursor-pointer flex items-center justify-center"
                                  title="View Details"
                                >
                                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                  </svg>
                                </button>
                                <button
                                  onClick={() => openDeliveryModal(c)}
                                  className="px-2 py-1.5 rounded-lg border border-slate-200 hover:border-[#38b34a] hover:bg-[#38b34a]/5 hover:text-[#38b34a] transition-all font-bold cursor-pointer text-[10px]"
                                >
                                  🚚 Delivery
                                </button>
                                {Number(c.product_id) === 15 && c.school_short_name && (
                                  <button
                                    onClick={() => handleImportClientDb(c)}
                                    disabled={importingDbClientId === c.id}
                                    className="px-2 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:border-indigo-500 hover:bg-indigo-100 text-indigo-700 transition-all font-bold cursor-pointer text-[10px] disabled:opacity-50 whitespace-nowrap"
                                    title={`Provision folder & import empty db.sql into u681343650_${c.school_short_name}`}
                                  >
                                    {importingDbClientId === c.id ? '⏳ Importing...' : '🗄️ Import DB'}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── TAB: NEPAL OFFLINE REQUESTS ──────────────────────────────────── */}
          {activePageTab === 'nepal_offline' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <span className="text-amber-500">🇳🇵</span> Offline Cash Verification Requests (Nepal)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Orders submitted from Nepal without online payment. When admin receives cash, click <strong>"Approve &amp; Receive Cash"</strong> to generate credentials and move them to official clients.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                    Pending Verification: <strong>{tempOrders.length}</strong>
                  </span>
                </div>
              </div>

              {loadingTempOrders ? (
                <div className="text-center py-16 text-slate-400 font-bold">
                  <span className="inline-block animate-spin mr-2">🔄</span> Loading offline requests…
                </div>
              ) : tempOrders.length === 0 ? (
                <div className="text-center py-16 text-slate-400 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <span className="text-4xl block mb-2">🇳🇵</span>
                  <p className="font-bold text-slate-600">No Pending Offline Orders</p>
                  <p className="text-xs text-slate-400 mt-1">
                    When visitors in Nepal complete checkout with "Pay to Admin", their requests will appear here.
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                          <th className="px-5 py-4">Submitted Date</th>
                          <th className="px-5 py-4">Client / Institution</th>
                          <th className="px-5 py-4">Contact &amp; Location</th>
                          <th className="px-5 py-4">Product / Package</th>
                          <th className="px-5 py-4">Relationship Mgr</th>
                          <th className="px-5 py-4 text-right">Amount to Collect (NPR)</th>
                          <th className="px-5 py-4 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {tempOrders.map((order) => {
                          const dateStr = new Date(order.created_at).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                          return (
                            <tr key={order.id} className="hover:bg-amber-50/20 transition-colors">
                              <td className="px-5 py-4 font-mono text-slate-500 whitespace-nowrap">
                                <div>{dateStr}</div>
                                <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                  ⏳ Pending Cash
                                </span>
                              </td>
                              <td className="px-5 py-4 font-semibold text-slate-800">
                                <div className="text-sm font-extrabold text-[#1e3e6b]">{order.client_name}</div>
                                <div className="text-xs text-slate-600">{order.school_name || order.company_name || '—'}</div>
                                {order.vat_pan_number && (
                                  <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                                    PAN/VAT: {order.vat_pan_number}
                                  </div>
                                )}
                              </td>
                              <td className="px-5 py-4 text-slate-600">
                                <div>📞 {order.contact_number}</div>
                                <div className="text-slate-400">✉️ {order.email}</div>
                                <div className="text-[10px] text-slate-400 mt-1">
                                  📍 {[order.district, order.state, order.pin_code].filter(Boolean).join(', ')}
                                </div>
                              </td>
                              <td className="px-5 py-4 font-semibold text-slate-700">
                                <div>{order.product_name}</div>
                                <div className="text-[10px] text-slate-400 mt-0.5">
                                  Category: {order.product_category || 'SaaS'}
                                </div>
                                {order.total_students > 1 && (
                                  <div className="text-[10px] text-indigo-600 font-bold mt-0.5">
                                    Students: {order.total_students}
                                  </div>
                                )}
                              </td>
                              <td className="px-5 py-4 text-slate-500">
                                <span className="font-semibold text-slate-700">
                                  {order.partner?.partner_name || order.partner_id || '—'}
                                </span>
                                {order.partner?.contact_no && (
                                  <div className="text-[10px] text-slate-400">{order.partner.contact_no}</div>
                                )}
                              </td>
                              <td className="px-5 py-4 text-right">
                                <div className="text-base font-black text-amber-600">
                                  NPR {Number(order.processing_fee || order.paid_amount || 0).toLocaleString()}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  (incl. {order.tax_rate || 13}% {order.tax_name || 'VAT'})
                                </div>
                              </td>
                              <td className="px-5 py-4 text-center">
                                <div className="flex items-center justify-center gap-2">
                                  <button
                                    onClick={() => {
                                      setSelectedTempOrder(order)
                                      setModalDeliveryDays(7)
                                      setShowApproveModal(true)
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer flex items-center gap-1"
                                    title="Verify cash received and activate client"
                                  >
                                    <span>✓ Approve &amp; Receive Cash</span>
                                  </button>
                                  <button
                                    onClick={() => handleRejectTempOrder(order.id, order.client_name)}
                                    className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 hover:text-red-700 font-bold text-xs transition cursor-pointer"
                                    title="Reject or remove this offline request"
                                  >
                                    ✕
                                  </button>
                                </div>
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

          {/* ── TAB: SUBSCRIPTIONS ────────────────────────────────────────────── */}
          {activePageTab === 'subscriptions' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2"><span className="text-teal-500">🔁</span> Client Subscriptions</h3>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></span>
                <input type="text" value={subSearch} onChange={e => setSubSearch(e.target.value)} placeholder="Search by client, product, or billing cycle..." className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all" />
              </div>
              {subscriptionsLoading ? <div className="text-center py-12 font-bold text-slate-400"><span className="inline-block animate-spin mr-2">🔄</span>Loading...</div>
                : filteredSubs.length === 0 ? <div className="text-center py-12 text-slate-400"><span className="text-4xl block">🔁</span><p className="font-bold mt-2">No subscriptions found</p></div>
                  : (
                    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead><tr className="border-b border-slate-200 bg-slate-50 text-slate-400 font-bold uppercase tracking-wider">
                            <th className="px-5 py-4">Client</th><th className="px-5 py-4">Product</th><th className="px-5 py-4 text-center">Billing Cycle</th><th className="px-5 py-4 text-right">Amount</th><th className="px-5 py-4 text-center">Start</th><th className="px-5 py-4 text-center">End</th><th className="px-5 py-4 text-center">Status</th><th className="px-5 py-4 text-center">Toggle</th>
                          </tr></thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700">
                            {filteredSubs.map(sub => (
                              <tr key={sub.id} className="hover:bg-slate-50/50">
                                <td className="px-5 py-4"><p className="font-bold text-slate-800 text-sm">{sub.client_name || '—'}</p><p className="text-[10px] text-slate-400">{sub.client_email || ''}</p></td>
                                <td className="px-5 py-4 font-semibold text-slate-700">{sub.product_name || '—'}</td>
                                <td className="px-5 py-4 text-center"><span className="px-2.5 py-1 rounded-full bg-teal-100 text-teal-800 border border-teal-200 text-[10px] font-black uppercase">{sub.billing_cycle || '—'}</span></td>
                                <td className="px-5 py-4 text-right font-black text-slate-800">₹{Number(sub.amount || 0).toLocaleString('en-IN')}</td>
                                <td className="px-5 py-4 text-center text-slate-500">{sub.start_date ? new Date(sub.start_date).toLocaleDateString('en-IN') : '—'}</td>
                                <td className="px-5 py-4 text-center text-slate-500">{sub.end_date ? new Date(sub.end_date).toLocaleDateString('en-IN') : '—'}</td>
                                <td className="px-5 py-4 text-center"><span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${sub.is_active ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-rose-100 text-rose-800 border-rose-200'}`}>{sub.is_active ? 'Active' : 'Inactive'}</span></td>
                                <td className="px-5 py-4 text-center"><button onClick={() => toggleSubscription(sub)} disabled={togglingSubId === sub.id} className={`px-3 py-1.5 rounded-xl font-bold text-[10px] cursor-pointer disabled:opacity-50 border transition-all hover:scale-105 active:scale-95 shadow-sm ${sub.is_active ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 border-rose-200/60' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border-emerald-200/60'}`}>{togglingSubId === sub.id ? '...' : sub.is_active ? '⏸️ Deactivate' : '▶️ Activate'}</button></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
            </div>
          )}

          {/* ── Static placeholder tabs ─────────────────────────────────────── */}
          {activePageTab === 'follow_up' && (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
              <span className="text-4xl">📞</span><h4 className="text-base font-bold text-slate-800">Follow Up Reminders</h4>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">Active follow-up schedules, client feedback timelines, and partner support logs will appear here.</p>
            </div>
          )}
          {activePageTab === 'customization' && (
            <div className="space-y-6">
              {/* Customization Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <span className="text-[#8b5cf6]">🎨</span> Client Customization Requests
                </h3>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <div className="bg-slate-50 border border-slate-200/60 p-4.5 rounded-2xl text-center shadow-sm">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Requests</span>
                  <span className="text-2xl font-black text-slate-800 mt-1 block font-mono">{customizationStats.total}</span>
                </div>
                <div className="bg-amber-50/50 border border-amber-100/60 p-4.5 rounded-2xl text-center shadow-sm">
                  <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider block">Pending</span>
                  <span className="text-2xl font-black text-amber-600 mt-1 block font-mono">{customizationStats.pending}</span>
                </div>
                <div className="bg-blue-50/50 border border-blue-100/60 p-4.5 rounded-2xl text-center shadow-sm">
                  <span className="text-[10px] font-bold text-blue-500 uppercase tracking-wider block">Amount Set</span>
                  <span className="text-2xl font-black text-blue-600 mt-1 block font-mono">{customizationStats.amount_set}</span>
                </div>
                <div className="bg-emerald-50/50 border border-emerald-100/60 p-4.5 rounded-2xl text-center shadow-sm">
                  <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider block">Approved</span>
                  <span className="text-2xl font-black text-emerald-600 mt-1 block font-mono">{customizationStats.approved}</span>
                </div>
                <div className="bg-rose-50/50 border border-rose-100/60 p-4.5 rounded-2xl text-center shadow-sm">
                  <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider block">Rejected</span>
                  <span className="text-2xl font-black text-rose-600 mt-1 block font-mono">{customizationStats.rejected}</span>
                </div>
              </div>

              {/* Filters Panel */}
              <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl flex flex-col sm:flex-row gap-4 items-end text-xs font-semibold shadow-sm">
                <div className="flex-1 w-full space-y-1">
                  <label className="text-slate-400 block font-bold uppercase tracking-wider">Search</label>
                  <input
                    type="text"
                    placeholder="Client ID, name, school or description..."
                    value={customizationFilters.search}
                    onChange={e => setCustomizationFilters({ ...customizationFilters, search: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all font-semibold"
                  />
                </div>
                <div className="w-full sm:w-44 space-y-1">
                  <label className="text-slate-400 block font-bold uppercase tracking-wider">Status</label>
                  <select
                    value={customizationFilters.status}
                    onChange={e => setCustomizationFilters({ ...customizationFilters, status: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all font-semibold"
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="amount_set">Amount Set</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => fetchCustomizationRequestsData(customizationFilters)}
                    className="flex-1 sm:flex-none px-5 py-2.5 bg-[#1e3e6b] hover:bg-[#152e51] text-white font-bold rounded-xl cursor-pointer transition-colors shadow-sm text-xs"
                  >
                    🔍 Filter
                  </button>
                  <button
                    onClick={() => {
                      setCustomizationFilters({ status: '', search: '' })
                      fetchCustomizationRequestsData({ status: '', search: '' })
                    }}
                    className="flex-1 sm:flex-none px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 font-bold rounded-xl cursor-pointer transition-colors text-xs"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* Customization requests table */}
              {loadingCustomization ? (
                <div className="text-center py-12 font-bold text-slate-400 bg-white rounded-3xl border border-slate-200 shadow-sm animate-pulse">
                  <span className="inline-block animate-spin mr-2">🔄</span>Loading requests...
                </div>
              ) : customizationRequests.length === 0 ? (
                <div className="text-center py-12 text-slate-400 bg-slate-50/20 rounded-2xl border border-slate-100 shadow-sm">
                  <span className="text-4xl block">⚙️</span>
                  <p className="font-bold mt-2">No customization requests found</p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-400 font-bold uppercase tracking-wider">
                          <th className="px-5 py-4">Client</th>
                          <th className="px-5 py-4">Request Details</th>
                          <th className="px-5 py-4">Quote Cost</th>
                          <th className="px-5 py-4 text-center">Status</th>
                          <th className="px-5 py-4 text-center">Submitted</th>
                          <th className="px-5 py-4 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {customizationRequests.map((request) => {
                          const parsed = parseCustomizationText(request.customization_text)
                          const statusBadge = getStatusBadge(request.status)
                          const clientName = request.client?.name || request.client_display_id || 'N/A'
                          const clientId = request.client?.id || request.client_display_id || 'N/A'
                          const schoolName = request.client?.school_name || ''

                          return (
                            <tr key={request.id} className="hover:bg-slate-50/50">
                              <td className="px-5 py-4">
                                <p className="font-bold text-slate-800 text-sm">{clientName}</p>
                                <p className="text-[10px] text-slate-400">
                                  ID: {clientId} {schoolName && `• ${schoolName}`}
                                </p>
                              </td>
                              <td className="px-5 py-4 max-w-[280px]">
                                <div className="font-bold text-slate-800">{parsed.title}</div>
                                <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                                  {parsed.description}
                                </div>
                                {parsed.rollout && (
                                  <div className="text-[9px] text-blue-500 font-bold mt-1">
                                    📅 Expected Rollout: {parsed.rollout}
                                  </div>
                                )}
                              </td>
                              <td className="px-5 py-4 font-mono font-black text-slate-800">
                                {request.amount ? formatAmount(request.amount) : '—'}
                              </td>
                              <td className="px-5 py-4 text-center">
                                <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase border ${statusBadge.color}`}>
                                  {statusBadge.text}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-center text-slate-400 font-sans">
                                {request.submitted_at ? new Date(request.submitted_at).toLocaleDateString('en-IN') : (request.created_at ? new Date(request.created_at).toLocaleDateString('en-IN') : '—')}
                              </td>
                              <td className="px-5 py-4 text-center">
                                <div className="flex gap-2 justify-center">
                                  <button
                                    onClick={() => {
                                      setSelectedRequest(request)
                                      setAmountForm({ amount: request.amount || '', admin_notes: request.admin_notes || '' })
                                      setShowAmountModal(true)
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#38b34a] hover:bg-[#38b34a]/5 hover:text-[#38b34a] transition-all font-bold cursor-pointer text-[10px]"
                                  >
                                    💵 Set Quote
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedRequest(request)
                                      setStatusForm({ status: request.status || '', admin_notes: request.admin_notes || '' })
                                      setShowStatusModal(true)
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50 hover:text-indigo-600 transition-all font-bold cursor-pointer text-[10px]"
                                  >
                                    ⚙️ Status
                                  </button>
                                </div>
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
          {/* ── TAB: NEXT RENEWAL ────────────────────────────────────────────── */}
          {activePageTab === 'renewal' && (
            <div className="space-y-6">
              {/* Header & Quick refresh */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
                <div>
                  <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                    <span className="text-[#38b34a]">🔄</span> Next Renewal &amp; Subscription Calculator
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Track client subscription aging, monitor period expirations, and compute next billing amounts across all cycles.
                  </p>
                </div>
                <button
                  onClick={fetchClients}
                  disabled={clientsLoading}
                  className="px-3.5 py-1.5 border border-slate-200 hover:border-[#38b34a] hover:text-[#38b34a] bg-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer shadow-sm self-start sm:self-auto shrink-0 transition-colors"
                >
                  {clientsLoading ? 'Refreshing...' : '↺ Refresh Renewals'}
                </button>
              </div>

              {/* Renewal Stats Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-50 border border-slate-200/70 p-4 rounded-2xl text-center shadow-sm">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Active Renewal Clients</span>
                  <span className="text-2xl font-black text-slate-800 mt-1 block font-mono">{renewalStats.total}</span>
                </div>
                <div className="bg-rose-50/60 border border-rose-100 p-4 rounded-2xl text-center shadow-sm">
                  <span className="text-[10px] font-black text-rose-600 uppercase tracking-wider block">Ending in ≤ 30 Days</span>
                  <span className="text-2xl font-black text-rose-600 mt-1 block font-mono">{renewalStats.expiring}</span>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100 p-4 rounded-2xl text-center shadow-sm">
                  <span className="text-[10px] font-black text-emerald-600 uppercase tracking-wider block">Normal (&gt; 30 Days)</span>
                  <span className="text-2xl font-black text-emerald-600 mt-1 block font-mono">{renewalStats.normal}</span>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-blue-50/60 border border-blue-100 p-4 rounded-2xl text-center shadow-sm">
                  <span className="text-[10px] font-black text-blue-600 uppercase tracking-wider block">Est. Invoicing</span>
                  <span className="text-xl font-black text-blue-700 mt-1 block font-mono">₹{Math.round(renewalStats.projected_revenue).toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Filters Panel */}
              <div className="bg-slate-50 border border-slate-200/70 p-4 rounded-2xl flex flex-col sm:flex-row gap-4 items-end text-xs font-semibold shadow-sm">
                <div className="flex-1 w-full space-y-1">
                  <label className="text-slate-400 block font-bold uppercase tracking-wider text-[10px]">Search Client or Product</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      placeholder="Search by client ID, school name, client name or product..."
                      value={renewalSearch}
                      onChange={e => setRenewalSearch(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all font-semibold"
                    />
                  </div>
                </div>

                <div className="w-full sm:w-60 space-y-1">
                  <label className="text-slate-400 block font-bold uppercase tracking-wider text-[10px]">Renewal Health Status</label>
                  <select
                    value={renewalHealthFilter}
                    onChange={e => setRenewalHealthFilter(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all font-semibold"
                  >
                    <option value="All">All Renewal Periods</option>
                    <option value="expiring">🔴 Ending in ≤ 30 Days</option>
                    <option value="normal">🟢 Normal (&gt; 30 Days)</option>
                  </select>
                </div>

                {(renewalSearch || renewalHealthFilter !== 'All') && (
                  <button
                    onClick={() => {
                      setRenewalSearch('')
                      setRenewalHealthFilter('All')
                    }}
                    className="px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 font-bold rounded-xl cursor-pointer transition-colors text-xs shrink-0"
                  >
                    Clear Filters
                  </button>
                )}
              </div>

              {/* Table */}
              {clientsLoading ? (
                <div className="text-center py-12 font-bold text-slate-400">
                  <span className="inline-block animate-spin mr-2">🔄</span>Loading renewal schedules...
                </div>
              ) : filteredRenewalClients.length === 0 ? (
                <div className="text-center py-12 text-slate-400 bg-slate-50/30 rounded-2xl border border-slate-100">
                  <span className="text-4xl block">🔄</span>
                  <p className="font-bold mt-2">No renewal records match your search or filter</p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-400 font-bold uppercase tracking-wider">
                          <th className="px-5 py-4">Client ID</th>
                          <th className="px-5 py-4">Client / Institution</th>
                          <th className="px-5 py-4">Product Plan</th>
                          <th className="px-5 py-4 text-center">Period End</th>
                          <th className="px-5 py-4 text-center">Age (Days Left)</th>
                          <th className="px-5 py-4 text-center">Next Billing Cycle</th>
                          <th className="px-5 py-4 text-right">Payment Payable</th>
                          <th className="px-5 py-4 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {filteredRenewalClients.map((c) => {
                          const ageInfo = getAgeBadgeInfo(c)
                          const selectedCycle = normalizeCycleKey(renewalSelectedCycles[c.id] || c.default_next_cycle || 'monthly')
                          const cycleData = getClientCycleData(c, selectedCycle)

                          return (
                            <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                              {/* Client ID */}
                              <td className="px-5 py-4 whitespace-nowrap">
                                <div className="font-mono font-bold text-blue-600 text-[11px] flex items-center gap-1.5">
                                  <span>{c.client_id || '—'}</span>
                                  {c.client_id && (
                                    <button
                                      onClick={() => {
                                        navigator.clipboard.writeText(c.client_id)
                                        flashSuccess(`Copied Client ID ${c.client_id}`)
                                      }}
                                      title="Copy Client ID"
                                      className="text-slate-300 hover:text-blue-600 cursor-pointer text-[10px]"
                                    >
                                      📋
                                    </button>
                                  )}
                                </div>
                                <div className="font-mono font-semibold text-slate-400 text-[10px] whitespace-nowrap mt-0.5">
                                  {formatDate(c.activated_at || c.created_at || c.delivery_date)}
                                </div>
                              </td>

                              {/* Client Details */}
                              <td className="px-5 py-4">
                                <p className="font-bold text-slate-800 text-sm leading-tight">{c.company_name || c.school_name || '—'}</p>
                                <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                                  <span>{c.client_name || ''}</span>
                                  {c.email && <span className="text-slate-300">•</span>}
                                  <span className="truncate max-w-[150px]" title={c.email}>{c.email}</span>
                                </div>
                              </td>

                              {/* Product Plan */}
                              <td className="px-5 py-4">
                                <div className="font-bold text-slate-800">{c.product_name || '—'}</div>
                                <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1 font-medium">
                                  <span>Users:</span>
                                  <span className="font-bold text-slate-600 font-mono">{c.live_student_count ?? c.total_students ?? c.student_count ?? '—'}</span>
                                  {(c.transport_count > 0 || c.hostel_count > 0) && (
                                    <span className="text-[9.5px] text-blue-600 font-bold ml-1">
                                      (+{c.transport_count > 0 ? `${c.transport_count} Trans.` : ''}{c.transport_count > 0 && c.hostel_count > 0 ? ', ' : ''}{c.hostel_count > 0 ? `${c.hostel_count} Hostel` : ''})
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* Period End */}
                              <td className="px-5 py-4 text-center whitespace-nowrap">
                                <div className="font-mono font-bold text-slate-700">
                                  {formatDate(c.period_end || c.valid_until || c.next_payment_date)}
                                </div>
                              </td>

                              {/* Age / Days Left (Integration Guide Rules) */}
                              <td className="px-5 py-4 text-center whitespace-nowrap">
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-black uppercase border tracking-tight ${ageInfo.badgeClass}`}>
                                  {ageInfo.days !== null && ageInfo.days <= 30 ? (
                                    <span>🔴</span>
                                  ) : (
                                    <span>🟢</span>
                                  )}
                                  <span>{ageInfo.label}</span>
                                </span>
                              </td>

                              {/* Next Subscription Billing Cycle Selector Dropdown */}
                              <td className="px-5 py-4 text-center whitespace-nowrap">
                                <select
                                  value={selectedCycle}
                                  onChange={(e) => setRenewalSelectedCycles(prev => ({ ...prev, [c.id]: e.target.value }))}
                                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 cursor-pointer shadow-sm transition-all"
                                >
                                  {RENEWAL_CYCLE_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              {/* Dynamic Payment Amount Display (Base breakdown removed as requested) */}
                              <td className="px-5 py-4 text-right whitespace-nowrap">
                                <div className="flex items-center gap-1.5 justify-end">
                                  <span className="font-mono font-black text-slate-900 text-sm">
                                    {cycleData.formatted_total || formatCurrency(cycleData.total_amount)}
                                  </span>
                                  {cycleData.discount_percentage > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap">
                                      {cycleData.discount_percentage}% OFF
                                    </span>
                                  )}
                                </div>
                                {cycleData.addon_total > 0 && (
                                  <div className="text-[9.5px] text-slate-400 font-medium">
                                    incl. addons ({formatCurrency(cycleData.addon_total)})
                                  </div>
                                )}
                              </td>

                              {/* Actions */}
                              <td className="px-5 py-4 text-center whitespace-nowrap">
                                <div className="flex gap-1.5 justify-center items-center">
                                  <button
                                    onClick={() => handleFetchClientDetails(c.id)}
                                    className="p-1.5 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-600 transition-all font-bold cursor-pointer"
                                    title="View Dossier"
                                  >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={() => {
                                      alert(`Initiating subscription renewal invoice for ${c.company_name || c.client_name}:\n\nCycle: ${selectedCycle.toUpperCase()} (${cycleData.cycle_months} Month(s))\nAmount Payable: ${cycleData.formatted_total || formatCurrency(cycleData.total_amount)}\n\nInvoice reminder queued.`)
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer text-[10.5px] transition-all shadow-sm flex items-center gap-1"
                                  >
                                    <span>💳</span> Renew
                                  </button>
                                </div>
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
          {/* ── TAB: DUE PAYMENT ────────────────────────────────────────────────── */}
          {activePageTab === 'due_payment' && (
            <div className="space-y-6">
              {/* Header Title / Context */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-black text-slate-800 flex items-center gap-2 font-sans">
                    <span className="text-blue-600">💳</span> Subscription Clients — Due Payments & Balances
                  </h3>
                  <p className="text-xs font-semibold text-slate-400 mt-0.5">
                    All SaaS subscription clients who have paid at least the initial processing fee. View last payment amount, due/paid status stamp, extra students dues, cart addons, customizations, and total due amounts.
                  </p>
                </div>
                <button
                  onClick={handleExportDuePaymentsExcel}
                  disabled={loadingDuePayments || getFilteredDuePaymentsClients().length === 0}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shrink-0"
                  title="Download Due Payments list and full details as Excel (.xlsx)"
                >
                  <span>📊</span>
                  <span>Export to Excel</span>
                </button>
              </div>

              {/* Summary Metrics Grid */}
              {duePaymentsSummary && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {/* Total Clients */}
                  <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-md flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block font-sans">
                        Total SaaS Clients
                      </span>
                      <span className="text-3xl font-black text-blue-600 mt-1.5 block">
                        {loadingDuePayments ? '...' : (duePaymentsSummary.total_clients || 0)}
                      </span>
                      <span className="text-[10.5px] font-semibold text-slate-400 mt-1 block">
                        Paid processing fee / active setup
                      </span>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100 text-xl">👥</div>
                  </div>

                  {/* Pending Dues */}
                  <div className="bg-white rounded-2xl p-5 border border-rose-200 shadow-md flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest block font-sans">
                        Clients With Dues
                      </span>
                      <span className="text-3xl font-black text-rose-600 mt-1.5 block">
                        {loadingDuePayments ? '...' : (duePaymentsSummary.due_clients_count || 0)}
                      </span>
                      <span className="text-[10.5px] font-bold text-rose-500 mt-1 block">
                        Total Due: {duePaymentsSummary.total_dues_amount_formatted || '₹ 0.00'}
                      </span>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center border border-rose-100 text-xl">⚠️</div>
                  </div>

                  {/* Fully Paid */}
                  <div className="bg-white rounded-2xl p-5 border border-emerald-200 shadow-md flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest block font-sans">
                        Fully Paid Clients
                      </span>
                      <span className="text-3xl font-black text-emerald-600 mt-1.5 block">
                        {loadingDuePayments ? '...' : (duePaymentsSummary.paid_clients_count || 0)}
                      </span>
                      <span className="text-[10.5px] font-semibold text-emerald-600 mt-1 block">
                        All dues clear (₹ 0.00 balance)
                      </span>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center border border-emerald-100 text-xl">✅</div>
                  </div>

                  {/* Breakdown */}
                  <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-md">
                    <span className="text-[10px] font-black text-[#1e3e6b] uppercase tracking-wider block mb-2 font-sans">
                      Dues Breakdown
                    </span>
                    <div className="space-y-1 text-xs text-slate-600 font-semibold">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">📦 Subscriptions:</span>
                        <span className="font-mono font-bold text-slate-800">
                          ₹ {(duePaymentsSummary.breakdown?.subscription_dues || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">👥 Extra Students:</span>
                        <span className="font-mono font-bold text-amber-600">
                          ₹ {(duePaymentsSummary.breakdown?.extra_students_dues || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">🛒 Cart Addons:</span>
                        <span className="font-mono font-bold text-purple-600">
                          ₹ {(duePaymentsSummary.breakdown?.addons_dues || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">⚙️ Customizations:</span>
                        <span className="font-mono font-bold text-blue-600">
                          ₹ {(duePaymentsSummary.breakdown?.customization_dues || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Search & Filter Bar */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:flex-1">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    placeholder="Search Due Payments by Client Name, ID, School, Email, or State..."
                    value={dueSearchQuery}
                    onChange={(e) => setDueSearchQuery(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 transition-all font-semibold"
                  />
                </div>

                {/* Status Pills */}
                <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shrink-0 flex-wrap">
                  <button
                    onClick={() => setDueStatusFilter('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${dueStatusFilter === 'all'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-500 hover:bg-slate-50'
                      }`}
                  >
                    All Dues ({duePaymentsClients.length})
                  </button>
                  <button
                    onClick={() => setDueStatusFilter('first_sub')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${dueStatusFilter === 'first_sub'
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'text-slate-500 hover:bg-slate-50'
                      }`}
                  >
                    1st Sub Unpaid ({duePaymentsClients.filter(c => c.due_reasons?.some(r => r.key === 'first_subscription_unpaid')).length})
                  </button>
                  <button
                    onClick={() => setDueStatusFilter('renewal')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${dueStatusFilter === 'renewal'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-500 hover:bg-slate-50'
                      }`}
                  >
                    Renewals Due ({duePaymentsClients.filter(c => c.due_reasons?.some(r => r.key === 'subscription_renewal_due')).length})
                  </button>
                  <button
                    onClick={() => setDueStatusFilter('addons')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${dueStatusFilter === 'addons'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'text-slate-500 hover:bg-slate-50'
                      }`}
                  >
                    Addons &amp; Extra ({duePaymentsClients.filter(c => c.due_reasons?.some(r => r.key === 'extra_students' || r.key?.includes('addon'))).length})
                  </button>
                </div>
              </div>

              {/* Main Due Payments Table */}
              {loadingDuePayments ? (
                <div className="p-16 flex flex-col items-center justify-center text-slate-400 gap-3">
                  <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-bold">Loading Due Payments & Balances...</span>
                </div>
              ) : duePaymentsClients.length === 0 ? (
                <div className="p-16 flex flex-col items-center justify-center text-center space-y-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <span className="text-4xl">💳</span>
                  <p className="text-slate-800 font-bold text-sm font-sans">No Subscription Clients Found</p>
                  <p className="text-slate-400 text-xs max-w-sm font-sans">
                    Subscription clients with paid processing fees or setup will be listed here automatically.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200/80 shadow-sm bg-white">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                        <th className="px-6 py-4">Client Info & ID</th>
                        <th className="px-6 py-4">Plan & Status</th>
                        <th className="px-6 py-4 text-center">Stamp</th>
                        <th className="px-6 py-4 text-right">Total Due Amount</th>
                        <th className="px-6 py-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {getFilteredDuePaymentsClients()
                        .map((c) => (
                          <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                            {/* 1. Client Info & ID */}
                            <td className="px-6 py-4">
                              <p className="font-bold text-slate-900 text-sm leading-tight">
                                {c.company_name || c.school_name || c.client_name || '—'}
                              </p>
                              <div className="font-mono font-bold text-blue-600 text-[11px] flex items-center gap-1.5 mt-1">
                                <span>{c.client_id || '—'}</span>
                                {c.client_id && (
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(c.client_id)
                                      flashSuccess(`Copied Client ID ${c.client_id}`)
                                    }}
                                    title="Copy Client ID"
                                    className="text-slate-300 hover:text-blue-600 cursor-pointer text-[10px]"
                                  >
                                    📋
                                  </button>
                                )}
                              </div>
                              {c.school_name && c.company_name && c.school_name !== c.company_name && (
                                <div className="text-[10px] text-slate-400 mt-0.5">
                                  🏫 {c.school_name}
                                </div>
                              )}
                            </td>

                            {/* 2. Plan & Status */}
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-800">{c.product_name || 'Standard Plan'}</div>
                              <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border tracking-tight ${(c.due_days_count || 0) > 0 || c.is_expired
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    }`}
                                >
                                  {(c.due_days_count || 0) > 0 || c.is_expired ? '🔴' : '🟢'}{' '}
                                  {(c.due_days_count || 0) > 0 ? `${c.due_days_count} days overdue` : (c.age_formatted || 'Active')}
                                </span>
                              </div>
                            </td>

                            {/* 3. Stamp & Reasons */}
                            <td className="px-6 py-4 text-center">
                              <div className="flex flex-col items-center gap-1.5 min-w-[140px]">
                                <span
                                  className={`inline-flex items-center justify-center px-4 py-1.5 rounded-full font-black text-xs uppercase tracking-wider border shadow-sm ${c.due_stamp === 'DUE'
                                      ? 'bg-rose-50 text-rose-700 border-rose-300'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                    }`}
                                >
                                  {c.due_stamp === 'DUE' ? '⚠️ DUE' : '✅ PAID'}
                                </span>

                                {/* Under Due Stamp: Reasons for Due */}
                                {c.due_reasons && c.due_reasons.length > 0 && (
                                  <div className="flex flex-col gap-1 items-center max-w-[210px] mt-0.5">
                                    {c.due_reasons.map((r, i) => (
                                      <span
                                        key={i}
                                        className="text-[10px] font-bold text-rose-700 bg-rose-50/90 border border-rose-200/90 rounded-md px-2 py-0.5 leading-tight text-center shadow-xs"
                                        title={r.details || r.label || r}
                                      >
                                        {r.label || r}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* 4. Total Due Amount */}
                            <td className="px-6 py-4 text-right whitespace-nowrap">
                              <div
                                className={`font-mono font-black text-base ${c.total_due_amount > 0 ? 'text-rose-600' : 'text-emerald-600'
                                  }`}
                              >
                                {c.total_due_amount_formatted}
                              </div>
                              {c.subscription_due?.is_due && (
                                <div className="text-[9.5px] font-bold text-rose-500 mt-0.5">
                                  Incl. Sub: {c.subscription_due.amount_formatted}
                                </div>
                              )}
                            </td>

                            {/* 5. Actions (Eye button for Details + Reminder) */}
                            <td className="px-6 py-4 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => setSelectedDueClientModal(c)}
                                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-500 text-slate-700 hover:text-blue-600 transition-all font-bold cursor-pointer shadow-sm flex items-center gap-1.5 text-xs"
                                  title="View Full Client & Dues Dossier"
                                >
                                  <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                  </svg>
                                  <span>Details</span>
                                </button>
                                {c.due_stamp === 'DUE' && (
                                  <button
                                    onClick={() => openRecordPaymentModal(c)}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all font-bold cursor-pointer text-xs shadow-sm flex items-center gap-1.5"
                                    title="Record payment received outside software (Cash, Bank, UPI, Cheque)"
                                  >
                                    <span>💵</span>
                                    <span>Record Payment</span>
                                  </button>
                                )}
                                {c.due_stamp === 'DUE' && (
                                  <button
                                    onClick={() => triggerMockReminder(c)}
                                    className="p-1.5 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50 text-amber-600 transition-all font-bold cursor-pointer text-xs shadow-sm"
                                    title="Send Payment Reminder"
                                  >
                                    ✉️
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
          {activePageTab === 'payment_report' && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 pb-3 border-b border-slate-100">📄 Payment History &amp; Invoices</h3>
              <div className="overflow-x-auto rounded-2xl border border-slate-200/80 shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="px-5 py-4">Transaction ID</th>
                      <th className="px-5 py-4">Client</th>
                      <th className="px-5 py-4 text-right">Amount</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Cycle</th>
                      <th className="px-5 py-4 text-center">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {clients.flatMap(c => (c.payments || []).map(p => ({ ...p, client: c }))).map(p => (
                      <tr key={p.id} className="hover:bg-slate-50/50">
                        <td className="px-5 py-3 font-mono font-bold text-slate-500">{p.payment_id || p.razorpay_payment_id || 'simulated_pay'}</td>
                        <td className="px-5 py-3 font-bold text-slate-800">{p.client?.company_name || p.client?.client_name}</td>
                        <td className="px-5 py-3 text-right font-black text-emerald-600">₹{Number(p.amount || 0).toLocaleString('en-IN')}</td>
                        <td className="px-5 py-3 text-slate-400">{new Date(p.payment_date || p.created_at).toLocaleDateString('en-IN')}</td>
                        <td className="px-5 py-3 text-slate-600 font-semibold capitalize">{p.cycle}</td>
                        <td className="px-5 py-3 text-center">
                          <button onClick={() => openExactInvoice(p, p.client)} className="text-blue-600 hover:text-blue-800 font-bold cursor-pointer transition-colors">📥 View / Download</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ══ CLIENT DETAILS MODAL (SIDE DRAWER) ════════════════════════════════════ */}
      <AnimatePresence>
        {showDetailsModal && selectedClientDetails && (
          <div className="fixed inset-0 z-50 flex items-center justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900"
              onClick={() => setShowDetailsModal(false)}
            />

            {/* Slide-over panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className="relative w-full max-w-xl h-full shadow-2xl flex flex-col justify-between overflow-hidden z-10 bg-white border-l border-slate-200"
            >
              {loadingClientDetail && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-20 flex items-center justify-center font-bold text-slate-600 text-xs">
                  ⏳ Updating details...
                </div>
              )}

              {/* Header */}
              <div className="px-6 py-5 flex items-center justify-between bg-slate-50 border-b border-slate-200">
                <div>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Client Details Dossier</span>
                  <h3 className="text-lg font-black text-slate-900 leading-tight">{selectedClientDetails.company_name || selectedClientDetails.school_name}</h3>
                  <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(selectedClientDetails.client_id || '')
                        setCopiedClientId(true)
                        setTimeout(() => setCopiedClientId(false), 2000)
                      }}
                      title="Click to copy Client ID"
                      className="flex items-center gap-1 text-[10px] text-blue-600 font-bold font-mono tracking-wider bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg hover:bg-blue-100 transition-all cursor-pointer"
                    >
                      {selectedClientDetails.client_id}
                      <span className="text-[9px] ml-0.5">{copiedClientId ? '✅' : '📋'}</span>
                    </button>
                    <span className="text-slate-300">•</span>
                    <span className="text-[10px] text-slate-500 font-medium">Connected Person: <strong className="text-slate-700">{selectedClientDetails.client_name}</strong></span>
                    <span className="text-slate-300">•</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black border uppercase whitespace-nowrap ${getStatusBadgeClass(selectedClientDetails.status || (selectedClientDetails.is_active ? 'Active' : 'Inactive'))
                      }`}>
                      {selectedClientDetails.status || (selectedClientDetails.is_active ? 'Active' : 'Inactive')}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer ml-3 flex-shrink-0"
                >
                  ✕
                </button>
              </div>

              {/* Dossier Tabs */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 border-b border-slate-200 px-6 py-3 z-10 shrink-0">
                {[
                  { id: 'profile', label: 'Company Profile', icon: '🏢' },
                  { id: 'school', label: 'Organization Metrics', icon: '🏫' },
                  { id: 'product', label: 'Product & Logistics', icon: '📦' },
                  { id: 'ledger', label: 'Payments Ledger', icon: '💳' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setDossierTab(t.id)
                      if (t.id === 'school') fetchLiveStudentCount(selectedClientDetails.id)
                    }}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer border ${dossierTab === t.id
                        ? 'bg-[#1e3e6b] text-white border-[#1e3e6b] shadow-sm'
                        : 'bg-white hover:bg-slate-50 text-slate-500 border-slate-200'
                      }`}
                  >
                    <span>{t.icon}</span>
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>

              {/* Scrollable body */}
              <div className="flex-1 overflow-y-auto px-6 py-6 bg-white">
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
                        <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3.5 block font-sans">Client / Company Profile</h4>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px]">
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Email Address</span>
                            <p className="text-slate-800 font-medium mt-1 select-text">{selectedClientDetails.email}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Phone Number</span>
                            <p className="text-slate-800 font-medium mt-1 select-text">{selectedClientDetails.contact_number || selectedClientDetails.phone || '—'}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Client / Company Name</span>
                            <p className="text-slate-800 font-medium mt-1">{selectedClientDetails.company_name || '—'}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Connected Person</span>
                            <p className="text-slate-800 font-medium mt-1">{selectedClientDetails.client_name || '—'}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">GSTIN</span>
                            <p className="text-slate-800 font-medium mt-1">{selectedClientDetails.gstin || '—'}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Portal Password</span>
                            <p className="text-slate-800 font-medium mt-1 font-mono">{selectedClientDetails.default_password || '—'}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Registration Date</span>
                            <p className="text-slate-800 font-medium mt-1">{formatDate(selectedClientDetails.created_at)}</p>
                          </div>
                        </div>
                      </div>

                      {/* Associated Partner Section */}
                      {selectedClientDetails.partner && (
                        <>
                          <div className="border-t border-slate-100" />
                          <div>
                            <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3.5 block font-sans">Associated Marketing Partner</h4>
                            <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px]">
                              <div>
                                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Partner ID</span>
                                <p className="text-slate-800 font-medium mt-1">{selectedClientDetails.partner.partner_id}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Partner Name</span>
                                <p className="text-slate-800 font-medium mt-1">{selectedClientDetails.partner.name}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Email Address</span>
                                <p className="text-slate-800 font-medium mt-1">{selectedClientDetails.partner.email}</p>
                              </div>
                              <div>
                                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Contact Number</span>
                                <p className="text-slate-800 font-medium mt-1">{selectedClientDetails.partner.contact}</p>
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
                        <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3.5 block font-sans">Organization Metrics</h4>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px]">
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">School Link</span>
                            <p className="text-slate-800 font-medium mt-1">
                              {selectedClientDetails.software_link || selectedClientDetails.school_link ? (
                                <a
                                  href={(selectedClientDetails.software_link || selectedClientDetails.school_link).startsWith('http')
                                    ? (selectedClientDetails.software_link || selectedClientDetails.school_link)
                                    : `https://${selectedClientDetails.software_link || selectedClientDetails.school_link}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 hover:underline font-bold transition-all inline-flex items-center gap-1"
                                >
                                  {selectedClientDetails.software_link || selectedClientDetails.school_link}
                                </a>
                              ) : selectedClientDetails.school_short_name ? (
                                <a
                                  href={`https://nexgn.in/institute-pro/${selectedClientDetails.school_short_name.toLowerCase().replace(/\s+/g, '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 hover:underline font-bold transition-all inline-flex items-center gap-1"
                                >
                                  {`https://nexgn.in/institute-pro/${selectedClientDetails.school_short_name.toLowerCase().replace(/\s+/g, '')}`}
                                </a>
                              ) : (
                                <span className="text-slate-400 italic">—</span>
                              )}
                            </p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Database Name</span>
                            <p className="text-slate-800 font-mono font-bold mt-1 text-xs">
                              {selectedClientDetails.database_name || selectedClientDetails.db_name || (selectedClientDetails.school_short_name ? `aim_${selectedClientDetails.school_short_name.toLowerCase().replace(/\s+/g, '')}` : '—')}
                            </p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">User ID</span>
                            <p className="text-slate-800 font-medium mt-1 select-text">
                              {selectedClientDetails.external_admin_email || 'N/A'}
                            </p>
                          </div>
                          {isSaasClient(selectedClientDetails) && (
                            <div>
                              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Academic Session</span>
                              <p className="text-slate-800 font-medium mt-1">{selectedClientDetails.school_session || '—'}</p>
                            </div>
                          )}
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">
                              {isSaasClient(selectedClientDetails) ? 'Total Students (Live)' : 'Total Employ (Live)'}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              {fetchingStudentCount ? (
                                <span className="text-slate-400 text-[10px] animate-pulse">⏳ Fetching...</span>
                              ) : (
                                <span className="text-emerald-700 font-black text-sm">
                                  {liveStudentCount ?? selectedClientDetails.live_upload_student_count ?? 0}
                                </span>
                              )}
                              <button
                                onClick={() => fetchLiveStudentCount(selectedClientDetails.id)}
                                title="Refresh live count"
                                className="text-[9px] px-1.5 py-0.5 rounded border border-slate-200 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 text-slate-400 font-bold cursor-pointer transition-all"
                              >↺</button>
                            </div>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Total Teachers (Live)</span>
                            <p className="text-slate-800 font-bold text-sm mt-1">
                              <span className="text-blue-700 font-black">
                                {selectedClientDetails.live_teacher_count ?? 0}
                              </span>
                            </p>
                          </div>
                          <div className="col-span-2">
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Client Address</span>
                            <p className="text-slate-800 font-medium mt-1 leading-relaxed">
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
                        <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3.5 block font-sans">Product & Logistics Information</h4>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px]">
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Product Category</span>
                            <p className="text-blue-600 font-bold mt-1 uppercase">{selectedClientDetails.product_category}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Product Name</span>
                            <p className="text-slate-800 font-medium mt-1">{selectedClientDetails.product_name}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Registration Date</span>
                            <p className="text-slate-800 font-medium mt-1">{formatDate(selectedClientDetails.created_at)}</p>

                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Setup Processing Fee</span>
                            <p className="text-slate-800 font-medium mt-1">{formatCurrency(selectedClientDetails.processing_fee)}</p>

                          </div>

                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Next Payment Date</span>
                            <p className="text-slate-800 font-medium mt-1">{formatDate(selectedClientDetails.next_payment_date)}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Delivery Date</span>
                            <p className="text-slate-800 font-medium mt-1">{formatDate(selectedClientDetails.delivery_date)}</p>

                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Delivery Offset Days</span>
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
                                className="w-14 px-1.5 py-0.5 bg-slate-50 border border-slate-200 text-slate-800 text-center font-bold rounded text-xs focus:outline-none focus:border-blue-500"
                              />
                              <span className="text-slate-400 text-[10px]">days</span>
                            </div>
                          </div>

                          {selectedClientDetails.latest_payment ? (
                            <div className="col-span-2 mt-2 p-3 bg-slate-50 border border-slate-100 rounded-xl">
                              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans mb-2">Latest Subscription Payment</span>
                              <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[10px] text-slate-700">
                                <div>
                                  <span className="text-slate-450 font-medium">Invoice ID:</span> <strong className="text-slate-800 font-mono">{selectedClientDetails.latest_payment.invoice_id || '—'}</strong>
                                </div>
                                <div>
                                  <span className="text-slate-450 font-medium">Payment ID:</span> <strong className="text-slate-800 font-mono">{selectedClientDetails.latest_payment.payment_id || '—'}</strong>
                                </div>
                                <div>
                                  <span className="text-slate-450 font-medium">Billing Cycle:</span> <strong className="text-slate-800 uppercase">{selectedClientDetails.latest_payment.cycle || '—'}</strong>
                                </div>
                                <div>
                                  <span className="text-slate-450 font-medium">Amount:</span> <strong className="text-emerald-700">{formatCurrency(selectedClientDetails.latest_payment.amount)}</strong>
                                </div>
                                <div>
                                  <span className="text-slate-450 font-medium">Status:</span> <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-50 text-emerald-700 border border-emerald-250 uppercase">{selectedClientDetails.latest_payment.payment_status || 'paid'}</span>
                                </div>
                                <div>
                                  <span className="text-slate-450 font-medium">Payment Date:</span> <strong className="text-slate-800">{selectedClientDetails.latest_payment.payment_date ? formatDate(selectedClientDetails.latest_payment.payment_date) : '—'}</strong>
                                </div>
                                <div className="col-span-2">
                                  <span className="text-slate-455 font-medium">Paid Period:</span> <strong className="text-slate-850 font-mono">{formatDate(selectedClientDetails.latest_payment.period_start)} to {formatDate(selectedClientDetails.latest_payment.period_end)}</strong>
                                </div>
                                <div className="col-span-2">
                                  <span className="text-slate-450 font-medium">Student Count at Billing:</span> <strong className="text-slate-800">{selectedClientDetails.latest_payment.student_count || '—'}</strong>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="col-span-2 mt-2 p-3 bg-slate-50 border border-slate-100 rounded-xl text-center">
                              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans mb-1">Latest Subscription Payment</span>
                              <p className="text-slate-550 font-semibold italic text-slate-400 text-[10px]">No payments yet</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="border-t border-slate-100" />

                      {/* Customizations Section */}
                      <div>
                        <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3.5 block font-sans">Customizations & Upgrades</h4>
                        {selectedClientDetails.customizations && selectedClientDetails.customizations.length > 0 ? (
                          <div className="space-y-3 font-sans">
                            {selectedClientDetails.customizations.map((cust, idx) => (
                              <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-[10px]">
                                <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                                  <span className="font-bold text-slate-700">{cust.customization_text}</span>
                                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold border border-amber-200 uppercase text-[9px]">{cust.status}</span>
                                </div>
                                {cust.admin_notes && <p className="text-slate-500 italic">Notes: {cust.admin_notes}</p>}
                                <div className="flex justify-between items-center text-slate-500">
                                  <span>Quote Cost: <strong className="text-slate-700">{cust.amount ? formatCurrency(cust.amount) : 'Not Quoted'}</strong></span>
                                  <span>Submitted: {new Date(cust.submitted_at).toLocaleDateString('en-IN')}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-slate-400 italic text-[11px] font-sans">No customization requests recorded.</p>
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
                        <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3.5 block font-sans">Subscription Payments & Receipts Ledger</h4>
                        {selectedClientDetails.payments && selectedClientDetails.payments.length > 0 ? (
                          <div className="space-y-3 font-sans">
                            {selectedClientDetails.payments.map((p, index) => {
                              const start = p.period_covered?.start_date_formatted || (p.period_start ? formatDate(p.period_start) : '—')
                              const end = p.period_covered?.end_date_formatted || (p.period_end ? formatDate(p.period_end) : '—')
                              const formattedTotal = p.amount_formatted || formatCurrency(p.amount)
                              const formattedGst = p.gst_amount_formatted || formatCurrency(p.gst_amount)
                              const formattedSubtotal = p.amount_before_gst_formatted || formatCurrency(p.amount_before_gst || p.amount)

                              return (
                                <div key={index} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-[10px]">
                                  <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                                    <span className="font-bold text-slate-500">Payment ID: <span className="font-mono text-blue-600">{p.payment_id || p.razorpay_payment_id}</span></span>
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-black border border-emerald-200 uppercase text-[9px]">{p.payment_status || p.status || 'Paid'}</span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-y-2 gap-x-1 text-slate-600">
                                    <p><strong className="text-slate-700">Cycle:</strong> <span className="capitalize">{p.cycle_label || p.cycle}</span> ({p.months_paid || p.cycle_months || '—'} mo)</p>
                                    <p><strong className="text-slate-700">Period:</strong> {start} → {end}</p>
                                    <p className="col-span-2"><strong className="text-slate-700">Breakdown:</strong> {formattedSubtotal} + GST ({p.gst_percentage || 18}%): {formattedGst}</p>
                                    <p className="text-emerald-700 font-bold col-span-2"><strong>Total Paid:</strong> {formattedTotal}</p>
                                  </div>
                                  <div className="flex justify-between items-center pt-1.5 border-t border-dashed border-slate-200">
                                    <span className="text-slate-400">Date: {p.payment_date_formatted || formatDate(p.payment_date || p.created_at)}</span>
                                    <button
                                      onClick={() => handleDownloadInvoice(p, selectedClientDetails)}
                                      className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 rounded font-bold cursor-pointer text-[9px] transition-all"
                                    >
                                      📥 Receipt
                                    </button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        ) : (
                          <p className="text-slate-400 italic text-[11px] font-sans">No payments logged yet.</p>
                        )}
                      </div>

                      <div className="border-t border-slate-100" />

                      {/* Add-on Services Payment History */}
                      <div>
                        <h4 className="text-[10px] font-black text-violet-600 uppercase tracking-widest mb-3.5 block font-sans">Add-on Services Payment History</h4>
                        {selectedClientDetails.addon_payments && selectedClientDetails.addon_payments.length > 0 ? (
                          <div className="space-y-3 font-sans">
                            {selectedClientDetails.addon_payments.map((p, idx) => (
                              <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-[10px]">
                                <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                                  <div className="flex items-center gap-1.5">
                                    <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-black border border-violet-200 uppercase text-[9px]">{p.addon_type}</span>
                                    {p.recipient_type && (
                                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${p.recipient_type === 'teacher' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        }`}>{p.recipient_type === 'teacher' ? '👨‍🏫 Staff' : '👥 Students'}</span>
                                    )}
                                  </div>
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-black border border-emerald-200 uppercase text-[9px]">{p.payment_status || 'Paid'}</span>
                                </div>
                                <div className="grid grid-cols-2 gap-y-2 gap-x-1 text-slate-600">
                                  <p><strong className="text-slate-700">Count:</strong> {p.recipient_type === 'teacher' ? (p.teacher_count || '—') : (p.student_count || '—')}</p>
                                  <p><strong className="text-slate-700">Period:</strong> {p.start_date_formatted || '—'} → {p.end_date_formatted || '—'}</p>
                                  <p><strong className="text-slate-700">Subtotal:</strong> {p.subtotal_formatted || '—'}</p>
                                  <p><strong className="text-slate-700">GST:</strong> +{p.gst_amount_formatted || '—'}</p>
                                  <p className="text-emerald-700 font-bold col-span-2"><strong>Total Paid:</strong> {p.amount_formatted || formatCurrency(p.amount)}</p>
                                </div>
                                <div className="pt-1.5 border-t border-dashed border-slate-200 text-slate-400 flex justify-between items-center">
                                  <span>Date: {p.payment_date_formatted || '—'} · ID: <span className="font-mono text-blue-600">{p.payment_id || '—'}</span></span>
                                  <button
                                    onClick={() => openExactInvoice({ ...p, isAddon: true }, selectedClientDetails)}
                                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 rounded font-bold cursor-pointer text-[9px] transition-all"
                                  >
                                    📥 Receipt
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-slate-400 italic text-[11px] font-sans">No add-on service payments recorded.</p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 flex items-center justify-between bg-slate-50 border-t border-slate-200 gap-3">
                <div className="flex gap-2">
                  {selectedClientDetails.school_short_name ? (
                    <a
                      href={`https://nexgn.in/institute-pro/${selectedClientDetails.school_short_name.toLowerCase().replace(/\s+/g, '')}/test_teachers.php`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer transition-all shadow-sm"
                    >
                      🪪 Teacher ID Card
                    </a>
                  ) : (
                    <button
                      onClick={() => alert('School short name is missing. Cannot open Teacher ID card link.')}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600/50 text-white/80 text-[11px] font-bold cursor-not-allowed transition-all shadow-sm"
                    >
                      🪪 Teacher ID Card
                    </button>
                  )}
                  {selectedClientDetails.school_short_name ? (
                    <a
                      href={`https://nexgn.in/institute-pro/${selectedClientDetails.school_short_name.toLowerCase().replace(/\s+/g, '')}/test.php`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold cursor-pointer transition-all shadow-sm"
                    >
                      🪪 Student ID Card
                    </a>
                  ) : (
                    <button
                      onClick={() => alert('School short name is missing. Cannot open School ID Card link.')}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600/50 text-white/80 text-[11px] font-bold cursor-not-allowed transition-all shadow-sm"
                    >
                      🪪 Student ID Card
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 cursor-pointer transition-all"
                >
                  Close Panel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ══ CLIENT DUE DETAILS MODAL (SIDE DRAWER) ════════════════════════════ */}
      <AnimatePresence>
        {selectedDueClientModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900"
              onClick={() => setSelectedDueClientModal(null)}
            />

            {/* Slide-over panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className="relative w-full max-w-xl h-full shadow-2xl flex flex-col justify-between overflow-hidden z-10 bg-white border-l border-slate-200 font-sans"
            >
              {/* Header */}
              <div className="px-6 py-5 flex items-center justify-between bg-slate-50 border-b border-slate-200">
                <div>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                    Client Details &amp; Dues Dossier
                  </span>
                  <h3 className="text-lg font-black text-slate-900 leading-tight">
                    {selectedDueClientModal.company_name || selectedDueClientModal.school_name || selectedDueClientModal.client_name}
                  </h3>
                  <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(selectedDueClientModal.client_id || '')
                        setCopiedDueClientId(true)
                        setTimeout(() => setCopiedDueClientId(false), 2000)
                      }}
                      title="Click to copy Client ID"
                      className="flex items-center gap-1 text-[10px] text-blue-600 font-bold font-mono tracking-wider bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg hover:bg-blue-100 transition-all cursor-pointer"
                    >
                      {selectedDueClientModal.client_id}
                      <span className="text-[9px] ml-0.5">{copiedDueClientId ? '✅' : '📋'}</span>
                    </button>
                    <span className="text-slate-300">•</span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      Person: <strong className="text-slate-700">{selectedDueClientModal.client_name}</strong>
                    </span>
                    <span className="text-slate-300">•</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-black border uppercase whitespace-nowrap ${selectedDueClientModal.due_stamp === 'DUE'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                    >
                      {selectedDueClientModal.due_stamp === 'DUE' ? '⚠️ DUE' : '✅ PAID'}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedDueClientModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer ml-3 flex-shrink-0"
                >
                  ✕
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 bg-white">
                {/* Account Dues Status Banner */}
                <div
                  className={`p-4 rounded-2xl flex items-center justify-between border ${selectedDueClientModal.due_stamp === 'DUE'
                      ? 'bg-rose-50/80 border-rose-200'
                      : 'bg-emerald-50/80 border-emerald-200'
                    }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">
                      {selectedDueClientModal.due_stamp === 'DUE' ? '⚠️' : '✅'}
                    </span>
                    <div>
                      <span className="text-[9px] font-black uppercase tracking-wider block text-slate-500">
                        Account Balance Status
                      </span>
                      <span
                        className={`font-black text-sm ${selectedDueClientModal.due_stamp === 'DUE' ? 'text-rose-700' : 'text-emerald-700'
                          }`}
                      >
                        {selectedDueClientModal.due_stamp === 'DUE' ? 'DUE PENDING' : 'ALL DUES CLEAR'}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                      Total Outstanding Balance
                    </span>
                    <span
                      className={`font-mono font-black text-xl ${selectedDueClientModal.total_due_amount > 0 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                    >
                      {selectedDueClientModal.total_due_amount_formatted}
                    </span>
                  </div>
                </div>

                {/* Reason(s) for Due Dossier Card */}
                {selectedDueClientModal.due_reasons && selectedDueClientModal.due_reasons.length > 0 && (
                  <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5 mb-2.5 font-sans">
                      <span>⚠️</span> Identified Due Findings &amp; Reasons:
                    </span>
                    <div className="space-y-2">
                      {selectedDueClientModal.due_reasons.map((r, idx) => (
                        <div key={idx} className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-amber-200/60 shadow-xs">
                          <span className="text-rose-500 font-bold text-xs mt-0.5">•</span>
                          <div className="flex-1">
                            <p className="text-xs font-bold text-slate-800 leading-tight">{r.label || r}</p>
                            {r.details && (
                              <p className="text-[10.5px] text-slate-500 mt-0.5 leading-snug">{r.details}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 1. Contact & Location Profile */}
                <div>
                  <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3.5 block font-sans">
                    1. Contact &amp; Location Profile
                  </h4>
                  <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px] bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Contact Person</span>
                      <p className="text-slate-800 font-bold mt-0.5">{selectedDueClientModal.client_name || '—'}</p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Phone Number</span>
                      <p className="text-slate-800 font-mono font-bold mt-0.5 select-text">📞 {selectedDueClientModal.contact_number || '—'}</p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Email Address</span>
                      <p className="text-slate-800 font-medium mt-0.5 truncate select-text" title={selectedDueClientModal.email}>
                        ✉️ {selectedDueClientModal.email || '—'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">School / Company</span>
                      <p className="text-slate-800 font-medium mt-0.5">
                        🏫 {selectedDueClientModal.school_name || selectedDueClientModal.company_name || '—'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Country</span>
                      <p className="text-slate-800 font-bold mt-0.5 flex items-center gap-1">
                        <span>{countryFlags[selectedDueClientModal.country_code] || '🌐'}</span>
                        <span>{selectedDueClientModal.country_code || 'IN'}</span>
                      </p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">State &amp; District</span>
                      <p className="text-slate-800 font-medium mt-0.5">
                        {selectedDueClientModal.district ? `${selectedDueClientModal.district}, ` : ''}{selectedDueClientModal.state || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2. Subscription Plan & Last Payment */}
                <div>
                  <h4 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-3.5 block font-sans">
                    2. Subscription Plan &amp; Payment History
                  </h4>
                  <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px] bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Product / Plan</span>
                      <p className="text-slate-800 font-bold mt-0.5">{selectedDueClientModal.product_name || 'Standard Plan'}</p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Delivery Date &amp; Status</span>
                      <p className="text-slate-800 font-bold mt-0.5">
                        📦 {selectedDueClientModal.delivery_status_label || (selectedDueClientModal.delivery_date ? formatDate(selectedDueClientModal.delivery_date) : 'Pending Delivery')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Overdue Duration</span>
                      <p
                        className={`font-black mt-0.5 ${(selectedDueClientModal.due_days_count || 0) > 0 ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                      >
                        {(selectedDueClientModal.due_days_count || 0) > 0
                          ? `⏱️ ${selectedDueClientModal.due_days_count} days overdue`
                          : (selectedDueClientModal.age_formatted || 'Current')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Validity / Period End</span>
                      <p
                        className={`font-black mt-0.5 ${selectedDueClientModal.is_expired ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                      >
                        {selectedDueClientModal.age_formatted || 'Active'}
                        {selectedDueClientModal.period_end && (
                          <span className="text-[10px] font-normal text-slate-400 ml-1">
                            ({formatDate(selectedDueClientModal.period_end)})
                          </span>
                        )}
                      </p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Last Payment Amount</span>
                      <p className="font-mono font-black text-slate-900 mt-0.5">
                        {selectedDueClientModal.last_subscription_payment?.has_sub_payment
                          ? selectedDueClientModal.last_subscription_payment.amount_formatted
                          : 'No subscription payment made yet'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Last Payment Date</span>
                      <p className="text-slate-700 font-semibold mt-0.5">
                        {selectedDueClientModal.last_subscription_payment?.payment_date || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Billing Cycle</span>
                      <p className="text-slate-700 font-semibold mt-0.5 capitalize">
                        {selectedDueClientModal.subscription_due?.next_cycle
                          ? `${selectedDueClientModal.subscription_due.next_cycle} (Due)`
                          : (selectedDueClientModal.last_subscription_payment?.cycle || 'Annual')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Subscription Due</span>
                      <p
                        className={`font-mono font-black mt-0.5 ${selectedDueClientModal.subscription_due?.is_due ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                      >
                        {selectedDueClientModal.subscription_due?.amount_formatted || '₹ 0.00'}
                      </p>
                      {selectedDueClientModal.subscription_due?.has_carryover && (
                        <span className="text-[10px] font-semibold text-blue-600 block mt-0.5">
                          🔄 Incl. {selectedDueClientModal.subscription_due.carryover_days} days carryover
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3. Extra Students Billing */}
                <div>
                  <h4 className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-3.5 block font-sans">
                    3. Extra Students Billing
                  </h4>
                  <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-[11px] bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Live Students Count</span>
                      <p className="font-mono font-bold text-slate-800 mt-0.5">{selectedDueClientModal.extra_students_due?.live_student_count || 0}</p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Paid Students Limit</span>
                      <p className="font-mono font-bold text-slate-800 mt-0.5">{selectedDueClientModal.extra_students_due?.paid_student_count || 0}</p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Unpaid Extra Students</span>
                      <p
                        className={`font-mono font-black mt-0.5 ${(selectedDueClientModal.extra_students_due?.extra_student_count || 0) > 0
                            ? 'text-amber-600'
                            : 'text-slate-600'
                          }`}
                      >
                        +{(selectedDueClientModal.extra_students_due?.extra_student_count || 0)} students
                      </p>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-sans">Extra Students Amount Due</span>
                      <p
                        className={`font-mono font-black mt-0.5 ${selectedDueClientModal.extra_students_due?.is_due ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                      >
                        {selectedDueClientModal.extra_students_due?.amount_formatted || '₹ 0.00'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4. Addons in Add-To-Cart */}
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <h4 className="text-[10px] font-black text-purple-600 uppercase tracking-widest block font-sans">
                      4. Addons in Add-To-Cart ({selectedDueClientModal.addons_cart_due?.item_count || 0})
                    </h4>
                    {selectedDueClientModal.addons_cart_due?.is_due && (
                      <span className="font-mono font-black text-purple-600 text-xs">
                        Total: {selectedDueClientModal.addons_cart_due.amount_formatted}
                      </span>
                    )}
                  </div>
                  {selectedDueClientModal.addons_cart_due?.items?.length > 0 ? (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[9px]">
                            <th className="px-3 py-2">Addon Type</th>
                            <th className="px-3 py-2">Recipient</th>
                            <th className="px-3 py-2 text-right">Subtotal</th>
                            <th className="px-3 py-2 text-right">GST</th>
                            <th className="px-3 py-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-700 text-[10.5px]">
                          {selectedDueClientModal.addons_cart_due.items.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="px-3 py-2 font-bold text-purple-700">{item.addon_type}</td>
                              <td className="px-3 py-2">
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-bold">
                                  {item.recipient_type || 'All'}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-right font-mono">₹{parseFloat(item.subtotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                              <td className="px-3 py-2 text-right font-mono text-slate-400">+₹{parseFloat(item.gst_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                              <td className="px-3 py-2 text-right font-mono font-black text-slate-900">₹{parseFloat(item.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-slate-400 italic text-xs font-sans bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                      No pending addon items in cart.
                    </p>
                  )}
                </div>

                {/* 5. Customization Requests */}
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest block font-sans">
                      5. Customization Requests ({selectedDueClientModal.customization_due?.item_count || 0})
                    </h4>
                    {selectedDueClientModal.customization_due?.is_due && (
                      <span className="font-mono font-black text-blue-600 text-xs">
                        Total: {selectedDueClientModal.customization_due.amount_formatted}
                      </span>
                    )}
                  </div>
                  {selectedDueClientModal.customization_due?.items?.length > 0 ? (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[9px]">
                            <th className="px-3 py-2">Customization Scope</th>
                            <th className="px-3 py-2">Status</th>
                            <th className="px-3 py-2 text-right">Base</th>
                            <th className="px-3 py-2 text-right">Total (incl. GST)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-700 text-[10.5px]">
                          {selectedDueClientModal.customization_due.items.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="px-3 py-2 font-bold text-slate-800 max-w-xs">{item.text}</td>
                              <td className="px-3 py-2">
                                <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[9px] font-bold capitalize">
                                  {item.status || 'Pending'}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-right font-mono">₹{parseFloat(item.base_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                              <td className="px-3 py-2 text-right font-mono font-black text-rose-600">₹{parseFloat(item.total_amount_with_gst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-slate-400 italic text-xs font-sans bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                      No pending customization dues.
                    </p>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 flex items-center justify-between bg-slate-50 border-t border-slate-200 gap-3">
                <div className="flex items-center gap-2">
                  {selectedDueClientModal.due_stamp === 'DUE' && (
                    <button
                      onClick={() => openRecordPaymentModal(selectedDueClientModal)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer text-xs transition-all shadow-sm flex items-center gap-1.5"
                    >
                      <span>💵</span> Record Payment
                    </button>
                  )}
                  {selectedDueClientModal.due_stamp === 'DUE' && (
                    <button
                      onClick={() => triggerMockReminder(selectedDueClientModal)}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold cursor-pointer text-xs transition-all shadow-sm flex items-center gap-1.5"
                    >
                      <span>✉️</span> Send Payment Reminder
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setSelectedDueClientModal(null)}
                  className="px-5 py-2 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 cursor-pointer transition-all shadow-sm"
                >
                  Close Panel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── RECORD OFFLINE / MANUAL PAYMENT MODAL ──────────────────────── */}
      <AnimatePresence>
        {offlinePaymentModalClient && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !submittingOfflinePayment && setOfflinePaymentModalClient(null)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            />

            {/* Modal Dialog */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden z-10 flex flex-col max-h-[92vh]"
            >
              {/* Modal Header */}
              <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-lg shadow-xs">
                    💵
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 leading-tight">
                      Record Payment (Cash / Offline)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">
                      {offlinePaymentModalClient.company_name || offlinePaymentModalClient.school_name || offlinePaymentModalClient.client_name}{' '}
                      <span className="font-mono font-bold text-blue-600">({offlinePaymentModalClient.client_id})</span>
                    </p>
                  </div>
                </div>
                <button
                  disabled={submittingOfflinePayment}
                  onClick={() => setOfflinePaymentModalClient(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body Form */}
              <form onSubmit={handleRecordOfflinePaymentSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs flex-1">

                {/* 1. Dues to Clear (Checkboxes) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                      Select Dues Being Paid
                    </label>
                    <span className="text-[10px] text-slate-400 font-semibold">
                      Total Calculated: ₹{Number(offlinePaymentForm.total_paid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="space-y-2 rounded-2xl border border-slate-200/80 p-3 bg-slate-50/60">
                    {/* Subscription Checkbox */}
                    {offlinePaymentModalClient.subscription_due?.is_due && (
                      <label className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer transition-all">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={offlinePaymentForm.pay_subscription}
                            onChange={(e) => handleToggleOfflineDueItem('pay_subscription', e.target.checked)}
                            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <div>
                            <span className="font-bold text-slate-800 block text-xs">
                              Subscription Renewal / 1st Payment
                            </span>
                            <span className="text-[10.5px] text-slate-400">
                              Cycle: <strong className="text-slate-600 capitalize">{offlinePaymentForm.subscription_cycle}</strong>
                            </span>
                          </div>
                        </div>
                        <span className="font-mono font-black text-rose-600 text-xs">
                          {offlinePaymentModalClient.subscription_due.amount_formatted}
                        </span>
                      </label>
                    )}

                    {/* Extra Students Checkbox */}
                    {offlinePaymentModalClient.extra_students_due?.is_due && (
                      <label className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer transition-all">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={offlinePaymentForm.pay_extra_students}
                            onChange={(e) => handleToggleOfflineDueItem('pay_extra_students', e.target.checked)}
                            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <div>
                            <span className="font-bold text-slate-800 block text-xs">
                              Extra Students Dues
                            </span>
                            <span className="text-[10.5px] text-slate-400">
                              +{offlinePaymentModalClient.extra_students_due.extra_student_count} extra students
                            </span>
                          </div>
                        </div>
                        <span className="font-mono font-black text-amber-600 text-xs">
                          {offlinePaymentModalClient.extra_students_due.amount_formatted}
                        </span>
                      </label>
                    )}

                    {/* Addons Checkbox */}
                    {offlinePaymentModalClient.addons_cart_due?.is_due && (
                      <label className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer transition-all">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={offlinePaymentForm.pay_addons}
                            onChange={(e) => handleToggleOfflineDueItem('pay_addons', e.target.checked)}
                            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <div>
                            <span className="font-bold text-slate-800 block text-xs">
                              Add-ons (Transport / Hostel / Cart)
                            </span>
                            <span className="text-[10.5px] text-slate-400">
                              {offlinePaymentModalClient.addons_cart_due.item_count} active item(s)
                            </span>
                          </div>
                        </div>
                        <span className="font-mono font-black text-purple-600 text-xs">
                          {offlinePaymentModalClient.addons_cart_due.amount_formatted}
                        </span>
                      </label>
                    )}

                    {/* Customization Checkbox */}
                    {offlinePaymentModalClient.customization_due?.is_due && (
                      <label className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer transition-all">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={offlinePaymentForm.pay_customizations}
                            onChange={(e) => handleToggleOfflineDueItem('pay_customizations', e.target.checked)}
                            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <div>
                            <span className="font-bold text-slate-800 block text-xs">
                              Customization Fees
                            </span>
                            <span className="text-[10.5px] text-slate-400">
                              {offlinePaymentModalClient.customization_due.item_count} item(s)
                            </span>
                          </div>
                        </div>
                        <span className="font-mono font-black text-blue-600 text-xs">
                          {offlinePaymentModalClient.customization_due.amount_formatted}
                        </span>
                      </label>
                    )}
                  </div>
                </div>

                {/* 2. Payment Method & Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                      Payment Mode <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={offlinePaymentForm.payment_mode}
                      onChange={(e) => setOfflinePaymentForm(prev => ({ ...prev, payment_mode: e.target.value }))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 cursor-pointer shadow-xs"
                    >
                      <option value="cash">💵 Cash Payment</option>
                      <option value="bank_transfer">🏦 Bank Transfer (NEFT / RTGS / IMPS)</option>
                      <option value="upi">📱 UPI / QR Code (PhonePe, GPay, Paytm)</option>
                      <option value="cheque">📜 Cheque / Demand Draft</option>
                      <option value="pos">💳 Card / POS Machine</option>
                      <option value="other">📁 Other Offline Method</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                      Payment Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={offlinePaymentForm.payment_date}
                      onChange={(e) => setOfflinePaymentForm(prev => ({ ...prev, payment_date: e.target.value }))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 shadow-xs"
                    />
                  </div>
                </div>

                {/* 3. Transaction Reference & Amount */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                      Reference / UTR / Cheque No.
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. UTR12345678 or Cheque 002341"
                      value={offlinePaymentForm.reference_no}
                      onChange={(e) => setOfflinePaymentForm(prev => ({ ...prev, reference_no: e.target.value }))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 shadow-xs placeholder-slate-400"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                      Amount Paid (₹) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-black text-slate-400 text-xs">₹</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={offlinePaymentForm.total_paid}
                        onChange={(e) => setOfflinePaymentForm(prev => ({ ...prev, total_paid: e.target.value }))}
                        className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs font-black text-slate-900 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 shadow-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Notes */}
                <div className="space-y-1">
                  <label className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                    Remarks / Admin Notes
                  </label>
                  <textarea
                    rows="2"
                    placeholder="Optional details (e.g. Received in cash by Field Officer, Deposited in HDFC Bank, etc.)..."
                    value={offlinePaymentForm.notes}
                    onChange={(e) => setOfflinePaymentForm(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#38b34a] focus:ring-2 focus:ring-[#38b34a]/10 shadow-xs placeholder-slate-400"
                  />
                </div>

                {/* Modal Footer */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={submittingOfflinePayment}
                    onClick={() => setOfflinePaymentModalClient(null)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold rounded-xl cursor-pointer transition-colors text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingOfflinePayment}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl cursor-pointer text-xs transition-all shadow-md flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <span>{submittingOfflinePayment ? '⏳' : '✅'}</span>
                    <span>{submittingOfflinePayment ? 'Recording...' : 'Confirm & Record Payment'}</span>
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ══ EXACT INVOICE MODAL (VERBATIM MATCH WITH CLIENT PORTAL) ══════════════ */}
      {exactInvoiceModal.show && exactInvoiceModal.data && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 99999,
            padding: '20px',
            overflow: 'auto',
          }}
          onClick={() => setExactInvoiceModal({ show: false, data: null })}
        >
          <div
            style={{
              backgroundColor: '#f8fafc',
              borderRadius: '16px',
              maxWidth: '920px',
              width: '100%',
              maxHeight: '95vh',
              overflow: 'auto',
              padding: '24px',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Inject the exact CSS so all styles render perfectly */}
            <style dangerouslySetInnerHTML={{ __html: INVOICE_CSS }} />

            {/* Bill Preview Container */}
            <div
              ref={exactInvoiceRef}
              dangerouslySetInnerHTML={{
                __html: getExactInvoiceHtml(exactInvoiceModal.data)
                  .replace(/^[\s\S]*?<body[^>]*>/i, '')
                  .replace(/<\/body>[\s\S]*$/i, '')
              }}
            />

            {/* Modal Actions */}
            <div style={{ display: 'flex', gap: '12px', marginTop: '20px', justifyContent: 'flex-end', maxWidth: '850px', margin: '20px auto 0' }}>
              <button
                type="button"
                onClick={() => setExactInvoiceModal({ show: false, data: null })}
                style={{
                  padding: '10px 20px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: 'white',
                  color: '#475569',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => printExactInvoice(exactInvoiceModal.data)}
                style={{
                  padding: '10px 22px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#1e293b',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                🖨️ Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => downloadExactInvoice(exactInvoiceModal.data)}
                style={{
                  padding: '10px 22px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#c25e17',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 6px -1px rgba(194, 94, 23, 0.25)',
                }}
              >
                📥 Download Invoice HTML
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: APPROVE OFFLINE ORDER (NEPAL) ── */}
      {showApproveModal && selectedTempOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-5 animate-scale-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                <span>🇳🇵</span> Confirm Offline Cash Payment
              </h3>
              <button
                onClick={() => { setShowApproveModal(false); setSelectedTempOrder(null); }}
                className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200/80 space-y-1.5 text-xs text-amber-900">
              <div className="font-extrabold text-sm text-amber-800">
                Amount Received: NPR {Number(selectedTempOrder.processing_fee || 0).toLocaleString()}
              </div>
              <p className="text-slate-600">
                Client: <strong>{selectedTempOrder.client_name}</strong> ({selectedTempOrder.school_name || selectedTempOrder.company_name || 'N/A'})
              </p>
              <p className="text-slate-600">
                Product: <strong>{selectedTempOrder.product_name}</strong>
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
                Estimated Delivery (Days from today):
              </label>
              <input
                type="number"
                min="0"
                max="365"
                value={modalDeliveryDays}
                onChange={(e) => setModalDeliveryDays(parseInt(e.target.value, 10) || 0)}
                className={inputCls}
              />
              <p className="text-[11px] text-slate-400">
                Delivery date will be calculated as today + {modalDeliveryDays} days.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 space-y-1">
              <p className="font-bold text-slate-700">What happens on approval:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>Unique Client ID (AIMNPxxxxx) will be generated.</li>
                <li>Initial password (12345) will be generated.</li>
                <li>Record will move to <strong>Client List</strong>.</li>
                <li>Temporary order will be cleared from this list.</li>
                <li>Welcome email with credentials will be sent to <strong>{selectedTempOrder.email}</strong>.</li>
              </ul>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => { setShowApproveModal(false); setSelectedTempOrder(null); }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-500 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={approvingOrderId === selectedTempOrder.id}
                onClick={handleApproveTempOrder}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {approvingOrderId === selectedTempOrder.id ? (
                  <>
                    <span className="inline-block animate-spin mr-1">🔄</span> Activating…
                  </>
                ) : (
                  <>✓ Confirm &amp; Activate Client</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </>
  )
}


export default AdminSaasClients
