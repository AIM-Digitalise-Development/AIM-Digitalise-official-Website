const ADMIN_API = import.meta.env.VITE_API_BASE_URL || 'https://api.nexgn.in/api'

// Helper: admin fetch with Bearer token from localStorage
const adminFetch = async (method, path, body = null) => {
  const token = localStorage.getItem('access_token')
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const options = { method, headers }
  if (body) options.body = JSON.stringify(body)

  const response = await fetch(`${ADMIN_API}${path}`, options)
  const data = await response.json().catch(() => ({ message: `HTTP ${response.status}` }))

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed with status ${response.status}`)
    error.response = { data, status: response.status }
    throw error
  }
  return { data }
}

// ─── Single dashboard endpoint ────────────────────────────────────────────────
// GET /api/admin/dashboard
// Returns: { success, data: { clients, revenue, partners, top_products, monthly_revenue, recent_activities } }
export const getAdminDashboard = () =>
  adminFetch('GET', '/admin/dashboard')

// ─── Partners ─────────────────────────────────────────────────────────────────
// GET /api/admin/partners
export const getAdminPartners = () =>
  adminFetch('GET', '/admin/partners')

// GET /api/admin/partners/{id}
export const getAdminPartnerById = (id) =>
  adminFetch('GET', `/admin/partners/${id}`)

// GET /api/admin/partners/{id}/documents
export const getAdminPartnerDocuments = (id) =>
  adminFetch('GET', `/admin/partners/${id}/documents`)

// POST /api/admin/partners/{id}/approve
export const approvePartner = (id) =>
  adminFetch('POST', `/admin/partners/${id}/approve`)

// POST /api/admin/partners/{id}/reject   — body: { reason }
export const rejectPartner = (id, reason) =>
  adminFetch('POST', `/admin/partners/${id}/reject`, { reason })

// POST /api/admin/partners/{id}/reset-password
export const resetPartnerPassword = (id) =>
  adminFetch('POST', `/admin/partners/${id}/reset-password`)

// ─── Clients ──────────────────────────────────────────────────────────────────
// GET /api/admin/clients
export const getAdminClients = () =>
  adminFetch('GET', '/admin/clients')

// GET /api/admin/clients/{id}
export const getAdminClientById = (id) =>
  adminFetch('GET', `/admin/clients/${id}`)

// PUT /api/admin/clients/{id}/delivery  — body: { delivery_after: number }
export const updateClientDelivery = (id, deliveryAfterDays) =>
  adminFetch('PUT', `/admin/clients/${id}/delivery`, { delivery_after: deliveryAfterDays })

// ─── Products ─────────────────────────────────────────────────────────────────
// GET /api/admin/products?active=&category_id=&sub_category_id=&search=
export const getAdminProducts = (filters = {}) => {
  const params = new URLSearchParams()
  if (filters.active !== undefined && filters.active !== '') params.append('active', filters.active)
  if (filters.category_id) params.append('category_id', filters.category_id)
  if (filters.sub_category_id) params.append('sub_category_id', filters.sub_category_id)
  if (filters.search) params.append('search', filters.search)
  const qs = params.toString()
  return adminFetch('GET', `/admin/products${qs ? '?' + qs : ''}`)
}

// PUT /api/admin/products/{id}/discounts
// body: { monthly_discount, quarterly_discount, half_yearly_discount, annual_discount }
export const updateProductDiscounts = (id, discounts) =>
  adminFetch('PUT', `/admin/products/${id}/discounts`, discounts)

// POST /api/admin/products  — body: { name, category_id, sub_category_id, processing_fee, monthly_subscription, per_person, description, ... }
export const createAdminProduct = (data) =>
  adminFetch('POST', '/admin/products', data)

// PUT /api/admin/products/{id}
export const updateAdminProduct = (id, data) =>
  adminFetch('PUT', `/admin/products/${id}`, data)

// POST /api/admin/products/{id}/toggle-status
export const toggleProductStatus = (id) =>
  adminFetch('POST', `/admin/products/${id}/toggle-status`)

// DELETE /api/admin/products/{id}
export const deleteAdminProduct = (id) =>
  adminFetch('DELETE', `/admin/products/${id}`)

// ─── Product Categories ───────────────────────────────────────────────────────
// GET /api/admin/product-categories
export const getAdminProductCategories = () =>
  adminFetch('GET', '/admin/product-categories')

// POST /api/admin/product-categories  — body: { name, description, is_active }
export const createProductCategory = (data) =>
  adminFetch('POST', '/admin/product-categories', data)

// PUT /api/admin/product-categories/{id}
export const updateProductCategory = (id, data) =>
  adminFetch('PUT', `/admin/product-categories/${id}`, data)

// POST /api/admin/product-categories/{id}/toggle-status
export const toggleCategoryStatus = (id) =>
  adminFetch('POST', `/admin/product-categories/${id}/toggle-status`)

// DELETE /api/admin/product-categories/{id}
export const deleteProductCategory = (id) =>
  adminFetch('DELETE', `/admin/product-categories/${id}`)

// ─── Sub-Categories ───────────────────────────────────────────────────────────
// GET /api/admin/sub-categories
export const getAdminSubCategories = () =>
  adminFetch('GET', '/admin/sub-categories')

// POST /api/admin/sub-categories  — body: { name, category_id, description, is_active }
export const createSubCategory = (data) =>
  adminFetch('POST', '/admin/sub-categories', data)

// PUT /api/admin/sub-categories/{id}
export const updateSubCategory = (id, data) =>
  adminFetch('PUT', `/admin/sub-categories/${id}`, data)

// POST /api/admin/sub-categories/{id}/toggle-status
export const toggleSubCategoryStatus = (id) =>
  adminFetch('POST', `/admin/sub-categories/${id}/toggle-status`)

// DELETE /api/admin/sub-categories/{id}
export const deleteSubCategory = (id) =>
  adminFetch('DELETE', `/admin/sub-categories/${id}`)

// ─── Subscriptions ────────────────────────────────────────────────────────────
// GET /api/admin/subscriptions
export const getAdminSubscriptions = () =>
  adminFetch('GET', '/admin/subscriptions')

// POST /api/admin/subscriptions/{id}/activate
export const activateSubscription = (id) =>
  adminFetch('POST', `/admin/subscriptions/${id}/activate`)

// POST /api/admin/subscriptions/{id}/deactivate
export const deactivateSubscription = (id) =>
  adminFetch('POST', `/admin/subscriptions/${id}/deactivate`)

// ─── Hierarchy & Ranks ────────────────────────────────────────────────────────
// GET /api/admin/partners-hierarchy
export const getPartnersHierarchy = () =>
  adminFetch('GET', '/admin/partners-hierarchy')

// POST /api/admin/partners/{id}/set-rank
export const setPartnerRank = (id, rank) =>
  adminFetch('POST', `/admin/partners/${id}/set-rank`, { rank })

// POST /api/admin/partners/subordinate/set
export const setPartnerSubordinate = (subordinate_id, parent_id) =>
  adminFetch('POST', '/admin/partners/subordinate/set', { subordinate_id, parent_id })

// ─── Commission Settings ──────────────────────────────────────────────────────
// GET /api/admin/commission-settings
export const getCommissionSettings = () =>
  adminFetch('GET', '/admin/commission-settings')

// POST /api/admin/commission-settings  — body: { rules: [...] }
export const updateCommissionSettings = (payload) =>
  adminFetch('POST', '/admin/commission-settings', payload)

// ─── Customization Requests ───────────────────────────────────────────────────
// GET /api/admin/customization/requests?status=&search=
export const getAdminCustomizationRequests = (filters = {}) => {
  const params = new URLSearchParams()
  if (filters.status) params.append('status', filters.status)
  if (filters.search) params.append('search', filters.search)
  const qs = params.toString()
  return adminFetch('GET', `/admin/customization/requests${qs ? '?' + qs : ''}`)
}

// POST /api/admin/customization/requests/{id}/set-amount  — body: { amount, admin_notes }
export const setCustomizationAmount = (id, amount, adminNotes) =>
  adminFetch('POST', `/admin/customization/requests/${id}/set-amount`, { amount, admin_notes: adminNotes })

// POST /api/admin/customization/requests/{id}/update-status  — body: { status, admin_notes }
export const updateCustomizationStatus = (id, status, adminNotes) =>
  adminFetch('POST', `/admin/customization/requests/${id}/update-status`, { status, admin_notes: adminNotes })

// ─── Admin Addon Payments ─────────────────────────────────────────────────────
// GET /api/admin/addon/payments?search=&addon_type=&status=&client_id=
export const getAdminAddonPayments = (filters = {}) => {
  const params = new URLSearchParams()
  if (filters.search)     params.append('search', filters.search)
  if (filters.addon_type) params.append('addon_type', filters.addon_type)
  if (filters.status)     params.append('status', filters.status)
  if (filters.client_id)  params.append('client_id', filters.client_id)
  const qs = params.toString()
  return adminFetch('GET', `/admin/addon/payments${qs ? '?' + qs : ''}`)
}

// GET /api/admin/addon/stats
export const getAdminAddonStats = () =>
  adminFetch('GET', '/admin/addon/stats')

// ─── Country Taxes & Country Prices ───────────────────────────────────────────
// GET /api/admin/country-taxes
export const getAdminCountryTaxes = () =>
  adminFetch('GET', '/admin/country-taxes')

// PUT /api/admin/country-taxes/{id}
// body: { tax_name, tax_rate, is_active }
export const updateAdminCountryTax = (id, data) =>
  adminFetch('PUT', `/admin/country-taxes/${id}`, data)

// POST /api/admin/products/{productId}/country-price
// body: { country_code, currency, processing_fee, monthly_subscription }
export const updateProductCountryPrice = (productId, data) =>
  adminFetch('POST', `/admin/products/${productId}/country-price`, data)

// GET /api/admin/products/{productId}/country-prices
export const getProductCountryPrices = (productId) =>
  adminFetch('GET', `/admin/products/${productId}/country-prices`)

// ─── Due Payments ─────────────────────────────────────────────────────────────
// GET /api/admin/due-payments
export const getAdminDuePayments = () =>
  adminFetch('GET', '/admin/due-payments')

// POST /api/admin/due-payments/record-offline
export const recordAdminOfflinePayment = (data) =>
  adminFetch('POST', '/admin/due-payments/record-offline', data)

// ─── Admin Commissions & Payouts Report ──────────────────────────────────────
// GET /api/admin/commissions-report
export const getAdminCommissionsReport = () =>
  adminFetch('GET', '/admin/commissions-report')

// ─── Temporary Client Orders (e.g. Nepal Offline Cash) ──────────────────────
// GET /api/admin/client-orders-temp
export const getAdminClientOrdersTemp = () =>
  adminFetch('GET', '/admin/client-orders-temp')

// POST /api/admin/client-orders-temp/{id}/approve
export const approveAdminClientOrderTemp = (id, data = {}) =>
  adminFetch('POST', `/admin/client-orders-temp/${id}/approve`, data)

// DELETE /api/admin/client-orders-temp/{id}
export const rejectAdminClientOrderTemp = (id) =>
  adminFetch('DELETE', `/admin/client-orders-temp/${id}`)

// POST /api/admin/clients/offline-intake
export const intakeAdminOfflineClient = (data) =>
  adminFetch('POST', '/admin/clients/offline-intake', data)

// POST /api/admin/institute-pro/sync-demo-zip
export const syncInstituteProDemoZip = () =>
  adminFetch('POST', '/admin/institute-pro/sync-demo-zip')

// POST /api/admin/clients/{id}/import-db
export const importClientSchoolDb = (id) =>
  adminFetch('POST', `/admin/clients/${id}/import-db`)




