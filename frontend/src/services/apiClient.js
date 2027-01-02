const rawApiBase = import.meta.env.VITE_API_BASE_URL || '';
const API_BASE = rawApiBase.trim().replace(/\/+$/, '');
const API_ORIGIN = API_BASE.startsWith('http') ? new URL(API_BASE).origin : '';

export const isApiConfigured = Boolean(API_BASE);

const AUTH_TOKEN_KEY = 'skc_auth_token';

export function getAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function resolveMediaUrl(url = '') {
  const s = String(url || '').trim();
  if (!s) return '/assets/products/lapp_1.png';
  if (s.startsWith('/api/images/') && API_ORIGIN) {
    return `${API_ORIGIN}${s}`;
  }
  return s;
}

export function normalizeProductImages(item) {
  if (!item) return item;
  const imgs = Array.isArray(item.images) ? item.images.map(resolveMediaUrl) : [];
  const primary = resolveMediaUrl(item.image || imgs[0] || '/assets/products/lapp_1.png');
  return {
    ...item,
    image: primary,
    images: imgs.length > 0 ? imgs : [primary]
  };
}

async function apiRequest(path, { method = 'GET', body, formData, skipAuth = false } = {}) {
  if (!isApiConfigured) {
    throw new Error('Backend API URL (VITE_API_BASE_URL) is not configured.');
  }
  const headers = {};
  if (!formData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (!skipAuth) {
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: formData || (body !== undefined ? JSON.stringify(body) : undefined)
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || `Request failed (${res.status})` };
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// --- Media / Images (stored in MongoDB image_assets) ---

export async function uploadImageDataUrl(imageValue, filename = 'upload.png') {
  if (!imageValue || !String(imageValue).startsWith('data:image/')) {
    return imageValue || '';
  }
  const data = await apiRequest('/images/upload', {
    method: 'POST',
    body: { dataUrl: imageValue, filename }
  });
  return resolveMediaUrl(data.url);
}

// --- Public Catalog & Storefront ---

export async function fetchAllProducts() {
  if (!isApiConfigured) return [];
  const limit = 1500;
  let offset = 0;
  const all = [];
  for (;;) {
    const data = await apiRequest(`/products?offset=${offset}&limit=${limit}`, { skipAuth: true });
    const items = Array.isArray(data?.items) ? data.items.map(normalizeProductImages) : [];
    all.push(...items);
    if (items.length < limit || (data?.total && all.length >= data.total)) break;
    offset += limit;
  }
  return all;
}

export async function fetchProductsDelta(sinceIso) {
  if (!isApiConfigured || !sinceIso) return [];
  const data = await apiRequest(`/products?since=${encodeURIComponent(sinceIso)}&limit=1000`, { skipAuth: true });
  return Array.isArray(data?.items) ? data.items.map(normalizeProductImages) : [];
}

export async function fetchCategories() {
  if (!isApiConfigured) return null;
  const data = await apiRequest('/categories', { skipAuth: true });
  if (!data?.brandCategories) return null;
  const resolved = {};
  for (const [brandKey, list] of Object.entries(data.brandCategories)) {
    resolved[brandKey] = (list || []).map(normalizeProductImages);
  }
  return resolved;
}

export async function fetchCompanyInfo() {
  if (!isApiConfigured) return null;
  const data = await apiRequest('/company', { skipAuth: true });
  return data?.companyInfo || null;
}

// --- Auth ---

export async function fetchCurrentSession() {
  if (!isApiConfigured || !getAuthToken()) return null;
  try {
    return await apiRequest('/auth/me');
  } catch {
    setAuthToken('');
    return null;
  }
}

export async function registerCustomerAccount(payload) {
  const data = await apiRequest('/auth/customer/register', { method: 'POST', body: payload, skipAuth: true });
  if (data.token) setAuthToken(data.token);
  return data;
}

export async function setCustomerAccountPassword(payload) {
  const data = await apiRequest('/auth/customer/set-password', { method: 'POST', body: payload });
  if (data.token) setAuthToken(data.token);
  return data;
}

export async function changeCustomerPassword(payload) {
  return apiRequest('/auth/customer/change-password', { method: 'POST', body: payload });
}

export async function changeAdminPassword(payload) {
  return apiRequest('/auth/admin/change-password', { method: 'POST', body: payload });
}

export async function updateAdminPassword(adminId, password) {
  const data = await apiRequest(`/admins/${encodeURIComponent(adminId)}`, {
    method: 'PATCH',
    body: { password }
  });
  return data.admin;
}

export async function loginCustomerAccount(payload) {
  const data = await apiRequest('/auth/customer/login', { method: 'POST', body: payload, skipAuth: true });
  if (data.token) setAuthToken(data.token);
  return data;
}

export async function forgotCustomerPassword(payload) {
  return apiRequest('/auth/customer/forgot-password', { method: 'POST', body: payload, skipAuth: true });
}

export async function resetCustomerPassword(payload) {
  const data = await apiRequest('/auth/customer/reset-password', { method: 'POST', body: payload, skipAuth: true });
  if (data.token) setAuthToken(data.token);
  return data;
}

export async function loginAdminAccount(payload) {
  const data = await apiRequest('/auth/admin/login', { method: 'POST', body: payload, skipAuth: true });
  if (data.token) setAuthToken(data.token);
  return data;
}

// --- Products CRUD (Admin) ---

export async function upsertProduct(product) {
  const image = await uploadImageDataUrl(product.image, `${product.partNo || 'product'}.png`);
  const data = await apiRequest('/products', {
    method: 'POST',
    body: { ...product, image, images: [image] }
  });
  return normalizeProductImages(data.product);
}

export async function updateProductByPartNo(partNo, changes) {
  const nextChanges = { ...changes };
  if (nextChanges.image && String(nextChanges.image).startsWith('data:image/')) {
    const uploadedUrl = await uploadImageDataUrl(nextChanges.image, `${partNo || 'product'}.png`);
    nextChanges.image = uploadedUrl;
    nextChanges.images = [uploadedUrl];
  }
  const data = await apiRequest('/products/item', {
    method: 'PATCH',
    body: { partNo, changes: nextChanges }
  });
  return normalizeProductImages(data.product);
}

export async function bulkUpdateProducts(entries) {
  const prepared = [];
  const uploadFailures = [];
  for (const entry of entries) {
    try {
      const nextChanges = { ...entry.changes };
      if (nextChanges.image && String(nextChanges.image).startsWith('data:image/')) {
        const uploadedUrl = await uploadImageDataUrl(nextChanges.image, `${entry.partNo || 'img'}.webp`);
        nextChanges.image = uploadedUrl;
        nextChanges.images = [uploadedUrl];
      }
      prepared.push({ id: entry.id, partNo: entry.partNo, changes: nextChanges });
    } catch (err) {
      uploadFailures.push({ id: entry.id, partNo: entry.partNo, message: err.message || 'Image upload failed.' });
    }
  }
  let apiResult = { updated: 0, failures: [], updatedProducts: [] };
  if (prepared.length > 0) {
    apiResult = await apiRequest('/products/bulk', { method: 'PATCH', body: { entries: prepared } });
  }
  return {
    updated: apiResult.updated || 0,
    failures: [...uploadFailures, ...(apiResult.failures || [])],
    updatedProducts: (apiResult.updatedProducts || []).map(normalizeProductImages),
    persisted: true
  };
}

export async function deleteProductByPartNo(partNo) {
  return apiRequest(`/products/item?partNo=${encodeURIComponent(partNo)}`, { method: 'DELETE' });
}

// --- Categories CRUD (Admin) ---

export async function upsertCategory(brandKey, cat) {
  const image = await uploadImageDataUrl(cat.image, `${brandKey}-${cat.id || 'cat'}.png`);
  const data = await apiRequest('/categories', {
    method: 'POST',
    body: { ...cat, brandKey, image, images: [image] }
  });
  return normalizeProductImages(data.category);
}

export async function updateCategoryBySlug(brandKey, slug, changes) {
  const nextChanges = { ...changes };
  if (nextChanges.image && String(nextChanges.image).startsWith('data:image/')) {
    const uploadedUrl = await uploadImageDataUrl(nextChanges.image, `${brandKey}-${slug}.png`);
    nextChanges.image = uploadedUrl;
    nextChanges.images = [uploadedUrl];
  }
  const data = await apiRequest(`/categories/${encodeURIComponent(brandKey)}/${encodeURIComponent(slug)}`, {
    method: 'PATCH',
    body: nextChanges
  });
  return normalizeProductImages(data.category);
}

export async function deleteCategoryBySlug(brandKey, slug) {
  return apiRequest(`/categories/${encodeURIComponent(brandKey)}/${encodeURIComponent(slug)}`, {
    method: 'DELETE'
  });
}

// --- Customers, Quotations, RFQs & Company Info ---

export async function fetchCustomers() {
  const data = await apiRequest('/customers');
  return data?.customers || [];
}

export async function createCustomerRecord(payload) {
  const data = await apiRequest('/customers', { method: 'POST', body: payload });
  return data.customer;
}

export async function updateCustomerRecord(id, changes) {
  const data = await apiRequest(`/customers/${encodeURIComponent(id)}`, { method: 'PATCH', body: changes });
  return data.customer;
}

export async function deleteCustomerRecord(id) {
  return apiRequest(`/customers/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchQuotations() {
  const data = await apiRequest('/quotations');
  return data?.quotations || [];
}

export async function saveQuotationRecord(quotation) {
  const data = await apiRequest('/quotations', { method: 'POST', body: quotation });
  return data.quotation;
}

export async function submitQuotationEnquiry(quotation) {
  const data = await apiRequest('/quotations/submit', { method: 'POST', body: quotation, skipAuth: true });
  return data.quotation;
}

export async function updateQuotationRecord(quotationNo, changes) {
  const data = await apiRequest('/quotations/item', {
    method: 'PATCH',
    body: { quotationNo, changes }
  });
  return data.quotation;
}

export async function deleteQuotationRecord(quotationNo) {
  return apiRequest(`/quotations/item?quotationNo=${encodeURIComponent(quotationNo)}`, { method: 'DELETE' });
}

export async function submitRfqRecord(rfq) {
  const data = await apiRequest('/rfqs', { method: 'POST', body: rfq, skipAuth: true });
  return data.rfq;
}

export async function fetchRfqs() {
  const data = await apiRequest('/rfqs');
  return data?.rfqs || [];
}

export async function updateRfqStatus(rfqNo, status) {
  const data = await apiRequest('/rfqs/item', { method: 'PATCH', body: { rfqNo, status } });
  return data.rfq;
}

export async function deleteRfqRecord(rfqNo) {
  return apiRequest(`/rfqs/item?rfqNo=${encodeURIComponent(rfqNo)}`, { method: 'DELETE' });
}

export async function saveCompanyInfo(changes) {
  const data = await apiRequest('/company', { method: 'PATCH', body: changes });
  return data.companyInfo;
}

// --- Super Admin ---

export async function fetchAdmins() {
  const data = await apiRequest('/admins');
  return data?.admins || [];
}

export async function createAdminUser(payload) {
  const data = await apiRequest('/admins', { method: 'POST', body: payload });
  return data.admin;
}

export async function fetchDatabaseStats() {
  return apiRequest('/admins/stats');
}

export async function fetchMasterBackup() {
  return apiRequest('/admins/backup');
}
