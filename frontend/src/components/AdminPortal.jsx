import React, { useState } from 'react';
import {
  ShieldCheck,
  ArrowLeft,
  LogOut,
  Package,
  Layers,
  FileText,
  Users,
  Building2,
  AlertTriangle,
  Check,
  X,
  Search,
  Download,
  Upload,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  Save,
  KeyRound,
  Eye,
  EyeOff
} from 'lucide-react';
import {
  formatINR,
  resizeImageToWebP,
  resizeImageToPng,
  rowsToCsv,
  downloadCsv,
  parseCsv,
  normalizePartKey,
  pickCsvField
} from '../utils/formatters';
import { getCategoryThumbnail, resolveCategoryImage } from '../utils/productHelpers';
import { isApiConfigured, loginAdminAccount, changeAdminPassword } from '../services/apiClient';
import SmartImage from './SmartImage';

const BRAND_DASH_THEMES = {
  all: {
    btn: 'bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] hover:from-[#ea580c] hover:to-[#c2410c] text-white shadow-xs',
    activePill:
      'bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] text-white border-[#ea580c] shadow-xs ring-2 ring-[#ff6a1a]/25',
    inactivePill: 'bg-white text-[#475569] border-[#dce4f2] hover:border-[#fad2af] hover:bg-[#fff7f0] hover:text-[#ea580c]',
    badge: 'bg-[#fff1e6] text-[#ea580c] border border-[#fad2af]',
    dot: 'bg-[#FF5900]'
  },
  lapp: {
    btn: 'bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] hover:from-[#ea580c] hover:to-[#c2410c] text-white shadow-xs',
    activePill:
      'bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] text-white border-[#ea580c] shadow-xs ring-2 ring-[#ff6a1a]/25',
    inactivePill: 'bg-white text-[#475569] border-[#dce4f2] hover:border-[#fad2af] hover:bg-[#fff7f0] hover:text-[#ea580c]',
    badge: 'bg-[#fff1e6] text-[#ea580c] border border-[#fad2af]',
    dot: 'bg-[#FF5900]'
  },
  eaton: {
    btn: 'bg-gradient-to-r from-[#0077d4] via-[#0065B3] to-[#005091] hover:from-[#005eb8] hover:to-[#003f75] text-white shadow-xs',
    activePill:
      'bg-gradient-to-r from-[#0077d4] via-[#0065B3] to-[#005091] text-white border-[#0065B3] shadow-xs ring-2 ring-[#0065B3]/25',
    inactivePill: 'bg-white text-[#475569] border-[#dce4f2] hover:border-[#bcdbfa] hover:bg-[#eff6ff] hover:text-[#0065B3]',
    badge: 'bg-[#eaf4ff] text-[#0065B3] border border-[#bcdbfa]',
    dot: 'bg-[#0065B3]'
  },
  partex: {
    btn: 'bg-gradient-to-r from-[#fde047] via-[#facc15] to-[#eab308] hover:from-[#facc15] hover:to-[#ca8a04] text-[#0f172a] border border-[#eab308] shadow-xs',
    activePill:
      'bg-gradient-to-r from-[#fde047] via-[#facc15] to-[#eab308] text-[#0f172a] border-[#eab308] shadow-xs ring-2 ring-[#eab308]/35',
    inactivePill: 'bg-white text-[#475569] border-[#dce4f2] hover:border-[#f4dc7a] hover:bg-[#fefce8] hover:text-[#854d0e]',
    badge: 'bg-[#fef9db] text-[#854d0e] border border-[#f4dc7a]',
    dot: 'bg-[#eab308]'
  },
  mennekes: {
    btn: 'bg-gradient-to-r from-[#e11d24] via-[#D71920] to-[#b91c1c] hover:from-[#c8161d] hover:to-[#991b1b] text-white shadow-xs',
    activePill:
      'bg-gradient-to-r from-[#e11d24] via-[#D71920] to-[#b91c1c] text-white border-[#D71920] shadow-xs ring-2 ring-[#D71920]/25',
    inactivePill: 'bg-white text-[#475569] border-[#dce4f2] hover:border-[#f6c4c8] hover:bg-[#fff0f1] hover:text-[#D71920]',
    badge: 'bg-[#fff0f1] text-[#D71920] border border-[#f6c4c8]',
    dot: 'bg-[#D71920]'
  },
  allied: {
    btn: 'bg-gradient-to-r from-[#9333ea] via-[#7E22CE] to-[#6b21a8] hover:from-[#7e22ce] hover:to-[#581c87] text-white shadow-xs',
    activePill:
      'bg-gradient-to-r from-[#9333ea] via-[#7E22CE] to-[#6b21a8] text-white border-[#7E22CE] shadow-xs ring-2 ring-[#7E22CE]/25',
    inactivePill: 'bg-white text-[#475569] border-[#dce4f2] hover:border-[#dfc4fa] hover:bg-[#f5edff] hover:text-[#7E22CE]',
    badge: 'bg-[#f5edff] text-[#7E22CE] border border-[#dfc4fa]',
    dot: 'bg-[#7E22CE]'
  }
};

function resolveDashBrandKey(brandName = '') {
  const lower = String(brandName || '').toLowerCase();
  if (lower === 'all' || lower === '') return 'all';
  if (lower.includes('lapp')) return 'lapp';
  if (lower.includes('eaton')) return 'eaton';
  if (lower.includes('partex')) return 'partex';
  if (lower.includes('mennekes')) return 'mennekes';
  if (lower.includes('allied') || lower.includes('siddhi')) return 'allied';
  return 'lapp';
}

export default function AdminPortal({
  adminUser = null,
  onLoginAdmin,
  admins = [],
  products = [],
  onAddProduct,
  onUpdateProduct,
  onBulkUpdateProducts,
  onDeleteProduct,
  categories = {},
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  customers = [],
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  quotations = [],
  onAddQuotation,
  onUpdateQuotationStatus,
  onDeleteQuotation,
  enquiries = [],
  onUpdateEnquiryStatus,
  onDeleteEnquiry,
  companyInfo = {},
  onUpdateCompanyInfo,
  onClose,
  onLogout
}) {
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPwd, setLoginPwd] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [pwdChange, setPwdChange] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdChangeMsg, setPwdChangeMsg] = useState({ text: '', type: '' });
  const [pwdChangeSaving, setPwdChangeSaving] = useState(false);

  const [selectedProdIds, setSelectedProdIds] = useState([]);
  const [selectedCatIds, setSelectedCatIds] = useState([]);
  const [selectedQuoteNos, setSelectedQuoteNos] = useState([]);
  const [selectedEnqNos, setSelectedEnqNos] = useState([]);
  const [selectedCustIds, setSelectedCustIds] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const toggleId = (setter, id) => {
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAllIds = (setter, ids, allSelected) => {
    setter(allSelected ? [] : ids);
  };

  const runBulkDelete = async ({ ids, noun, deleteFn, clear }) => {
    if (!ids.length || !deleteFn || bulkDeleting) return;
    if (!window.confirm(`Permanently delete ${ids.length} selected ${noun}${ids.length === 1 ? '' : 's'}?\n\nThis cannot be undone.`)) {
      return;
    }
    setBulkDeleting(true);
    let failed = 0;
    try {
      for (const id of ids) {
        try {
          await deleteFn(id);
        } catch {
          failed += 1;
        }
      }
      clear();
      const deleted = ids.length - failed;
      notify(
        failed > 0
          ? `Deleted ${deleted} ${noun}${deleted === 1 ? '' : 's'}; ${failed} failed.`
          : `Deleted ${deleted} selected ${noun}${deleted === 1 ? '' : 's'}.`,
        failed > 0 ? 'error' : 'success'
      );
    } finally {
      setBulkDeleting(false);
    }
  };

  const renderBulkBar = ({ total, selectedCount, allSelected, onToggleAll, onClear, onDelete, noun }) => {
    if (total === 0) return null;
    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition-all ${
          selectedCount > 0
            ? 'bg-gradient-to-r from-[#fff5ef] to-[#fff1f2] border-[#fecdd3]'
            : 'bg-[#f8fafc] border-[#dce4f2]'
        }`}
      >
        <label className="inline-flex items-center gap-2 font-bold text-[#1e293b] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={onToggleAll}
            className="w-4 h-4 rounded accent-[#FF5900] cursor-pointer"
          />
          <span>
            {selectedCount > 0 ? `${selectedCount} of ${total} selected` : `Select All (${total})`}
          </span>
        </label>
        {selectedCount > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClear}
              disabled={bulkDeleting}
              className="px-2.5 py-1 rounded-lg bg-white border border-[#dce4f2] text-[#475569] hover:text-[#0f172a] font-bold cursor-pointer disabled:opacity-50"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={bulkDeleting}
              className="px-3 py-1 rounded-lg bg-[#d9232d] hover:bg-[#b91c1c] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-60"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{bulkDeleting ? 'Deleting...' : `Delete Selected (${selectedCount})`}</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  const [activeTab, setActiveTab] = useState('products');
  const [enquirySearch, setEnquirySearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('All');
  const [rowLimit, setRowLimit] = useState(150);
  const [editingProdId, setEditingProdId] = useState(null);
  const [editProdForm, setEditProdForm] = useState({});
  const [bulkPreview, setBulkPreview] = useState(null);
  const [applyingBulk, setApplyingBulk] = useState(false);
  const [preparingImages, setPreparingImages] = useState(false);
  const [showAddProdModal, setShowAddProdModal] = useState(false);
  const [newProdForm, setNewProdForm] = useState({
    make: 'Lapp',
    makeGroup: 'Power and control cables',
    productGroup: 'ÖLFLEX® CLASSIC 110',
    partNo: '',
    title: '',
    subtitle: '',
    core: '3G 1.5 Sqmm',
    crossSection: '1.5 Sqmm',
    colour: 'Grey',
    listPrice: 100,
    discount: 45,
    moq: 100,
    stockStatus: 'Ex-Stock',
    inStock: true,
    image: '/assets/products/lapp_1.png'
  });

  const [catBrand, setCatBrand] = useState('lapp');
  const [editingCatId, setEditingCatId] = useState(null);
  const [editCatForm, setEditCatForm] = useState({});
  const [showAddCatModal, setShowAddCatModal] = useState(false);
  const [newCatForm, setNewCatForm] = useState({ brand: 'lapp', name: '', title: '', description: '', image: '' });

  const [custSearch, setCustSearch] = useState('');
  const [editingCustId, setEditingCustId] = useState(null);
  const [editCustForm, setEditCustForm] = useState({});
  const [showAddCustModal, setShowAddCustModal] = useState(false);
  const [newCustForm, setNewCustForm] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    contactNumber: '',
    gstNo: '',
    address: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560085'
  });

  const resolvedAddress =
    typeof companyInfo.address === 'object'
      ? companyInfo.address.full
      : companyInfo.address || '#101, 3rd Stage, Banashankari, Bengaluru - 560085';

  const [companyForm, setCompanyForm] = useState({
    phone1: companyInfo.phones ? companyInfo.phones[0] : '9886058511',
    phone2: companyInfo.phones ? companyInfo.phones[1] : '9620000947',
    email1: companyInfo.emails ? companyInfo.emails[0] : 'sales@siddhikabel.com',
    email2: companyInfo.emails ? companyInfo.emails[1] : 'enquiry@siddhikabel.com',
    address: resolvedAddress,
    hoursMonFri: companyInfo.hours ? companyInfo.hours.monFri : '9:30 AM – 7:30 PM',
    hoursSat: companyInfo.hours ? companyInfo.hours.sat : '9:30 AM – 5:00 PM',
    gstin: companyInfo.gstin || '29AAKCS4821B1Z4'
  });
  const [companySaved, setCompanySaved] = useState(false);

  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');

  const notify = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(''), 5000);
  };

  const todayStamp = () => new Date().toISOString().slice(0, 10);

  const filteredProducts = products.filter((p) => {
    const brandOk = brandFilter === 'All' || p.make.toLowerCase() === brandFilter.toLowerCase();
    const q = productSearch.toLowerCase();
    const qOk =
      productSearch === '' ||
      p.partNo.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.make.toLowerCase().includes(q) ||
      (p.makeGroup && p.makeGroup.toLowerCase().includes(q)) ||
      (p.productGroup && p.productGroup.toLowerCase().includes(q));
    return brandOk && qOk;
  });

  const handleDownloadPriceSheet = () => {
    const headers = ['Part No', 'Product', 'List Price (INR)', 'Discount (%)', 'Price On Request'];
    const rows = filteredProducts.map((p) => ({
      'Part No': p.partNo,
      Product: p.title,
      'List Price (INR)': p.listPrice,
      'Discount (%)': p.discount,
      'Price On Request': Boolean(p.priceOnRequest)
    }));
    downloadCsv(`price_update_${brandFilter.toLowerCase().replace(/\s+/g, '_')}_${todayStamp()}.csv`, rowsToCsv(headers, rows));
    notify(`Downloaded a price sheet for ${rows.length} products. Keep Part No unchanged when uploading.`);
  };

  const handleUploadPriceUpdates = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => notify(`Could not read ${file.name}.`, 'error');
    reader.onload = (ev) => {
      const parsed = parseCsv(String(ev.target?.result || ''));
      if (parsed.length === 0) {
        notify('No product rows found. Use the downloaded price sheet as your template.', 'error');
        return;
      }
      const byPart = new Map(products.map((p) => [normalizePartKey(p.partNo), p]));
      const seen = new Set();
      const updates = [];
      const issues = [];

      parsed.forEach((row, idx) => {
        const rowNo = idx + 2;
        const partNo = pickCsvField(row, ['Part No', 'Part Number', 'partNo', 'SKU']);
        if (!partNo) {
          issues.push(`Row ${rowNo}: Part No is required.`);
          return;
        }
        const key = normalizePartKey(partNo);
        if (seen.has(key)) {
          issues.push(`Row ${rowNo}: ${partNo} appears more than once.`);
          return;
        }
        seen.add(key);
        const prod = byPart.get(key);
        if (!prod) {
          issues.push(`Row ${rowNo}: ${partNo} was not found in the product catalogue.`);
          return;
        }

        const lpStr = pickCsvField(row, ['List Price (INR)', 'List Price', 'listPrice', 'Price']);
        const discStr = pickCsvField(row, ['Discount (%)', 'Discount', 'discount', 'Discount Percent']);
        const porStr = pickCsvField(row, ['Price On Request', 'priceOnRequest', 'POR']);
        const changes = {};
        let rowInvalid = false;

        if (lpStr !== '') {
          const val = Number(lpStr.replace(/,/g, ''));
          if (!Number.isFinite(val) || val < 0) {
            issues.push(`Row ${rowNo}: List Price must be a non-negative number.`);
            rowInvalid = true;
          } else {
            changes.listPrice = val;
          }
        }
        if (discStr !== '') {
          const val = Number(discStr.replace(/,/g, ''));
          if (!Number.isFinite(val) || val < 0 || val > 100) {
            issues.push(`Row ${rowNo}: Discount must be between 0 and 100.`);
            rowInvalid = true;
          } else {
            changes.discount = val;
          }
        }
        if (porStr !== '') {
          const lower = porStr.toLowerCase();
          if (['true', 'false', 'yes', 'no', '1', '0'].includes(lower)) {
            changes.priceOnRequest = ['true', 'yes', '1'].includes(lower);
          } else {
            issues.push(`Row ${rowNo}: Price On Request must be Yes/No or True/False.`);
            rowInvalid = true;
          }
        }

        if (!rowInvalid) {
          if (Object.keys(changes).length === 0) {
            issues.push(`Row ${rowNo}: No price fields were provided.`);
            return;
          }
          updates.push({ product: prod, changes });
        }
      });

      setBulkPreview({ mode: 'price', fileName: file.name, updates, issues });
    };
    reader.readAsText(file);
  };

  const handleBulkImagesUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setPreparingImages(true);

    const exactMap = new Map();
    const fuzzyMap = new Map();
    products.forEach((p) => {
      const k = normalizePartKey(p.partNo);
      exactMap.set(k, p);
      const fk = k.replace(/[^a-z0-9]/g, '');
      const list = fuzzyMap.get(fk) || [];
      list.push(p);
      fuzzyMap.set(fk, list);
    });

    const updates = [];
    const issues = [];
    const usedIds = new Set();
    const maxBytes = 20 * 1024 * 1024;

    try {
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          issues.push(`${file.name}: Not an image file.`);
          continue;
        }
        if (file.size > maxBytes) {
          issues.push(`${file.name}: File exceeds the 20 MB limit.`);
          continue;
        }
        const stem = file.name.replace(/\.[^.]+$/, '');
        const normStem = normalizePartKey(stem);
        let prod = exactMap.get(normStem);
        if (!prod) {
          const matches = fuzzyMap.get(normStem.replace(/[^a-z0-9]/g, '')) || [];
          if (matches.length === 1) prod = matches[0];
          else if (matches.length > 1) {
            issues.push(`${file.name}: Filename matches more than one Part No; rename it to the exact Part No.`);
            continue;
          }
        }
        if (!prod) {
          issues.push(`${file.name}: No matching Part No found. Name each image after its product Part No.`);
          continue;
        }
        if (usedIds.has(prod.id)) {
          issues.push(`${file.name}: More than one image matches ${prod.partNo}; only one image per product is allowed.`);
          continue;
        }
        try {
          const dataUrl = await resizeImageToWebP(file);
          updates.push({ product: prod, changes: { image: dataUrl, images: [dataUrl] }, fileName: file.name });
          usedIds.add(prod.id);
        } catch (err) {
          issues.push(`${file.name}: ${err.message}`);
        }
      }
    } finally {
      setPreparingImages(false);
    }

    setBulkPreview({
      mode: 'images',
      fileName: `${files.length} selected image${files.length === 1 ? '' : 's'}`,
      updates,
      issues
    });
  };

  const applyBulkUpdates = async () => {
    if (!bulkPreview || bulkPreview.updates.length === 0 || applyingBulk) return;
    setApplyingBulk(true);
    try {
      let result;
      if (onBulkUpdateProducts) {
        result = await onBulkUpdateProducts(bulkPreview.updates.map(({ product, changes }) => ({ id: product.id, changes })));
      } else if (onUpdateProduct) {
        const failures = [];
        for (const { product, changes } of bulkPreview.updates) {
          try {
            await onUpdateProduct(product.id, changes);
          } catch (err) {
            failures.push({ id: product.id, partNo: product.partNo, message: err.message });
          }
        }
        result = { updated: bulkPreview.updates.length - failures.length, failures, persisted: undefined };
      } else {
        throw new Error('Product updates are not available in this admin session.');
      }

      const failures = result?.failures || [];
      const failIds = new Set(failures.map((f) => f.id));
      if (failures.length > 0) {
        const remaining = bulkPreview.updates.filter(({ product }) => failIds.has(product.id));
        const failMsgs = failures.map((f) => `${f.partNo || f.id}: ${f.message}`);
        setBulkPreview((prev) => prev && { ...prev, updates: remaining, issues: [...prev.issues, ...failMsgs] });
        notify(`${result.updated || 0} updates saved; ${failures.length} failed. Review the errors and retry if needed.`, 'error');
      } else {
        const suffix =
          result?.persisted === false
            ? ' for this session only; the database is not connected.'
            : ' to the product catalogue.';
        notify(`${result?.updated ?? bulkPreview.updates.length} updates saved${suffix}`);
        setBulkPreview(null);
      }
    } catch (err) {
      notify(`Could not apply product updates: ${err.message}`, 'error');
    } finally {
      setApplyingBulk(false);
    }
  };

  const handleExportCatalog = () => {
    const csv = rowsToCsv(
      [
        'partNo',
        'make',
        'makeGroup',
        'productGroup',
        'title',
        'subtitle',
        'core',
        'crossSection',
        'colour',
        'protective',
        'listPrice',
        'discount',
        'moq',
        'uom',
        'stockStatus',
        'inStock',
        'priceOnRequest',
        'image'
      ],
      filteredProducts
    );
    downloadCsv(`products_${brandFilter.toLowerCase().replace(/\s+/g, '_')}_${todayStamp()}.csv`, csv);
    notify(`Exported ${filteredProducts.length} products to CSV.`);
  };

  const handleImportCatalog = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseCsv(String(ev.target?.result || ''));
      if (parsed.length === 0) {
        alert('No valid rows found in CSV.');
        return;
      }
      const existingMap = new Map(products.map((p) => [String(p.partNo || '').trim().toLowerCase(), p]));
      let updatedCount = 0;
      let addedCount = 0;
      parsed.forEach((row, idx) => {
        const partNo = (row.partNo || row['Part No'] || '').trim();
        const title = (row.title || row.Title || '').trim();
        if (!partNo && !title) return;
        const match = partNo ? existingMap.get(partNo.toLowerCase()) : null;
        const payload = {
          partNo: partNo || match?.partNo || `SKU-${Date.now()}-${idx}`,
          make: row.make || match?.make || 'Lapp',
          makeGroup: row.makeGroup || match?.makeGroup || 'General',
          productGroup: row.productGroup || match?.productGroup || 'General',
          title: title || match?.title || partNo,
          subtitle: row.subtitle ?? match?.subtitle ?? '',
          core: row.core ?? match?.core ?? '',
          crossSection: row.crossSection ?? match?.crossSection ?? '',
          colour: row.colour ?? match?.colour ?? '',
          protective: row.protective ?? match?.protective ?? '',
          listPrice: row.listPrice !== '' && row.listPrice !== undefined ? parseFloat(row.listPrice) || 0 : match?.listPrice || 0,
          discount: row.discount !== '' && row.discount !== undefined ? parseFloat(row.discount) || 0 : match?.discount ?? 0,
          moq: row.moq !== '' && row.moq !== undefined ? parseInt(row.moq, 10) || 1 : match?.moq || 1,
          uom: row.uom || match?.uom || 'M',
          stockStatus: row.stockStatus || match?.stockStatus || 'Ex-Stock',
          inStock: row.inStock !== '' && row.inStock !== undefined ? String(row.inStock).toLowerCase() !== 'false' : match?.inStock ?? true,
          priceOnRequest:
            row.priceOnRequest !== '' && row.priceOnRequest !== undefined
              ? String(row.priceOnRequest).toLowerCase() === 'true'
              : match?.priceOnRequest ?? false,
          image: row.image || match?.image || '/assets/products/lapp_1.png'
        };
        if (match && onUpdateProduct) {
          onUpdateProduct(match.id, payload);
          updatedCount++;
        } else if (onAddProduct) {
          onAddProduct({
            ...payload,
            id: `${payload.make.toLowerCase()}-${Date.now().toString().slice(-4)}-${idx}`,
            slNo: products.length + addedCount + 1
          });
          addedCount++;
        }
      });
      notify(`Products CSV imported: ${updatedCount} updated, ${addedCount} added.`);
    };
    reader.readAsText(file);
  };

  const handleExportCategories = () => {
    const rows = (categories[catBrand] || []).map((c) => ({
      brand: catBrand,
      id: c.id,
      name: c.name,
      title: c.title || '',
      description: c.description || '',
      image: c.image || ''
    }));
    downloadCsv(`categories_${catBrand}_${todayStamp()}.csv`, rowsToCsv(['brand', 'id', 'name', 'title', 'description', 'image'], rows));
    notify(`Exported ${rows.length} ${catBrand.toUpperCase()} categories to CSV.`);
  };

  const handleImportCategories = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseCsv(String(ev.target?.result || ''));
      if (parsed.length === 0) {
        alert('No valid rows found in CSV.');
        return;
      }
      let updatedCount = 0;
      let addedCount = 0;
      parsed.forEach((row) => {
        const brand = (row.brand || catBrand).toLowerCase();
        const name = (row.name || '').trim();
        const id = (row.id || name.toLowerCase().replace(/[^a-z0-9]+/g, '-')).trim();
        if (!id && !name) return;
        const match = (categories[brand] || []).find((c) => c.id === id);
        if (match && onUpdateCategory) {
          onUpdateCategory(brand, id, {
            name: name || match.name,
            title: row.title || match.title,
            description: row.description ?? match.description,
            image: row.image || match.image
          });
          updatedCount++;
        } else if (onAddCategory) {
          onAddCategory(brand, {
            id,
            name: name || id,
            title: row.title || `${name || id} Products`,
            description: row.description || '',
            image: row.image || getCategoryThumbnail(brand, id)
          });
          addedCount++;
        }
      });
      notify(`Categories CSV imported: ${updatedCount} updated, ${addedCount} added.`);
    };
    reader.readAsText(file);
  };

  const handleExportQuotations = () => {
    const rows = quotations.map((q) => ({
      quotationNo: q.quotationNo,
      quotationDate: q.quotationDate || '',
      status: q.status || 'Open',
      companyName: q.customer?.companyName || '',
      contactName: q.customer?.contactName || '',
      contactNo: q.customer?.contactNo || '',
      gstNo: q.customer?.gstNo || '',
      itemCount: q.items ? q.items.length : 0
    }));
    downloadCsv(
      `quotations_${todayStamp()}.csv`,
      rowsToCsv(['quotationNo', 'quotationDate', 'status', 'companyName', 'contactName', 'contactNo', 'gstNo', 'itemCount'], rows)
    );
    notify(`Exported ${rows.length} quotations to CSV.`);
  };

  const handleImportQuotations = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseCsv(String(ev.target?.result || ''));
      if (parsed.length === 0) {
        alert('No valid rows found in CSV.');
        return;
      }
      let addedCount = 0;
      let updatedCount = 0;
      parsed.forEach((row, idx) => {
        const qNo = (row.quotationNo || '').trim();
        const match = qNo ? quotations.find((q) => q.quotationNo === qNo) : null;
        if (match && onUpdateQuotationStatus && row.status) {
          onUpdateQuotationStatus(match.quotationNo, row.status);
          updatedCount++;
        } else if (!match && onAddQuotation) {
          onAddQuotation({
            quotationNo: qNo || `QTN-${Date.now().toString().slice(-5)}-${idx}`,
            quotationDate: row.quotationDate || todayStamp(),
            status: row.status || 'Open',
            customer: {
              companyName: row.companyName || 'B2B Client',
              contactName: row.contactName || '',
              contactNo: row.contactNo || '',
              gstNo: row.gstNo || ''
            },
            items: []
          });
          addedCount++;
        }
      });
      notify(`Quotations CSV imported: ${updatedCount} updated, ${addedCount} added.`);
    };
    reader.readAsText(file);
  };

  const handleExportCustomers = () => {
    const rows = customers.map((c) => ({
      id: c.id,
      companyName: c.companyName || '',
      gstNo: c.gstNo || '',
      contactName: c.contactPerson || c.contactName || '',
      phone: c.contactNumber || c.phone || '',
      email: c.email || '',
      city: c.city || '',
      state: c.state || '',
      address: c.address || ''
    }));
    downloadCsv(
      `customers_${todayStamp()}.csv`,
      rowsToCsv(['id', 'companyName', 'gstNo', 'contactName', 'phone', 'email', 'city', 'state', 'address'], rows)
    );
    notify(`Exported ${rows.length} customers to CSV.`);
  };

  const handleImportCustomers = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseCsv(String(ev.target?.result || ''));
      if (parsed.length === 0) {
        alert('No valid rows found in CSV.');
        return;
      }
      let updatedCount = 0;
      let addedCount = 0;
      parsed.forEach((row, idx) => {
        const companyName = (row.companyName || '').trim();
        if (!companyName && !row.email) return;
        const match = customers.find(
          (c) => (row.id && c.id === row.id) || (row.email && c.email?.toLowerCase() === row.email.toLowerCase())
        );
        const payload = {
          companyName: companyName || match?.companyName || '',
          gstNo: row.gstNo ?? match?.gstNo ?? '',
          contactPerson: row.contactName ?? match?.contactPerson ?? '',
          contactNumber: row.phone ?? match?.contactNumber ?? '',
          email: row.email ?? match?.email ?? '',
          city: row.city ?? match?.city ?? '',
          state: row.state ?? match?.state ?? '',
          address: row.address ?? match?.address ?? ''
        };
        if (match && onUpdateCustomer) {
          onUpdateCustomer(match.id, payload);
          updatedCount++;
        } else if (onAddCustomer) {
          onAddCustomer({
            ...payload,
            id: row.id || `CUST-${Date.now().toString().slice(-4)}-${idx}`
          });
          addedCount++;
        }
      });
      notify(`Customers CSV imported: ${updatedCount} updated, ${addedCount} added.`);
    };
    reader.readAsText(file);
  };

  const handleCreateProduct = (e) => {
    e.preventDefault();
    if (!newProdForm.partNo || !newProdForm.title) {
      alert('Please fill mandatory Part Number and Title.');
      return;
    }
    const created = {
      ...newProdForm,
      id: `${newProdForm.make.toLowerCase()}-${Date.now().toString().slice(-4)}`,
      slNo: products.length + 1,
      listPrice: parseFloat(newProdForm.listPrice) || 0,
      discount: parseFloat(newProdForm.discount) || 0,
      moq: parseInt(newProdForm.moq, 10) || 1,
      images: [newProdForm.image]
    };
    if (onAddProduct) onAddProduct(created);
    setShowAddProdModal(false);
    setNewProdForm({
      make: 'Lapp',
      makeGroup: 'Power and control cables',
      productGroup: 'ÖLFLEX® CLASSIC 110',
      partNo: '',
      title: '',
      subtitle: '',
      core: '3G 1.5 Sqmm',
      crossSection: '1.5 Sqmm',
      colour: 'Grey',
      listPrice: 100,
      discount: 45,
      moq: 100,
      stockStatus: 'Ex-Stock',
      inStock: true,
      image: '/assets/products/lapp_1.png'
    });
  };

  const handleCreateCategory = (e) => {
    e.preventDefault();
    if (!newCatForm.name) {
      alert('Please enter Category Name');
      return;
    }
    const catId = newCatForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created = {
      id: catId,
      name: newCatForm.name,
      title: newCatForm.title || `${newCatForm.name} Products`,
      description: newCatForm.description || `Industrial solutions for ${newCatForm.name}`,
      image: newCatForm.image || getCategoryThumbnail(newCatForm.brand, catId)
    };
    if (onAddCategory) onAddCategory(newCatForm.brand, created);
    setShowAddCatModal(false);
    setNewCatForm({ brand: 'lapp', name: '', title: '', description: '', image: '' });
  };

  const handleCreateCustomer = (e) => {
    e.preventDefault();
    if (!newCustForm.companyName || !newCustForm.email) {
      alert('Company Name and Email are mandatory.');
      return;
    }
    const created = {
      ...newCustForm,
      id: `SKPL-CUST ${String(customers.length + 1).padStart(4, '0')}`,
      registeredAt: new Date().toISOString()
    };
    if (onAddCustomer) onAddCustomer(created);
    setShowAddCustModal(false);
    setNewCustForm({
      companyName: '',
      contactPerson: '',
      email: '',
      contactNumber: '',
      gstNo: '',
      address: '',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560085'
    });
  };

  const handleSaveCompany = (e) => {
    e.preventDefault();
    const updated = {
      phones: [companyForm.phone1, companyForm.phone2],
      emails: [companyForm.email1, companyForm.email2],
      address:
        typeof companyInfo.address === 'object'
          ? { ...companyInfo.address, full: companyForm.address }
          : companyForm.address,
      hours: { monFri: companyForm.hoursMonFri, sat: companyForm.hoursSat },
      gstin: companyForm.gstin
    };
    if (onUpdateCompanyInfo) onUpdateCompanyInfo(updated);
    setCompanySaved(true);
    setTimeout(() => setCompanySaved(false), 3000);
  };

  const handleChangeOwnPassword = async (e) => {
    e.preventDefault();
    setPwdChangeMsg({ text: '', type: '' });
    if (pwdChange.newPassword.length < 8) {
      setPwdChangeMsg({ text: 'New password must be at least 8 characters long.', type: 'error' });
      return;
    }
    if (pwdChange.newPassword !== pwdChange.confirmPassword) {
      setPwdChangeMsg({ text: 'New password and confirmation do not match.', type: 'error' });
      return;
    }
    if (!isApiConfigured) {
      setPwdChangeMsg({ text: 'Connect the backend API to update passwords.', type: 'error' });
      return;
    }
    setPwdChangeSaving(true);
    try {
      await changeAdminPassword({
        currentPassword: pwdChange.currentPassword,
        newPassword: pwdChange.newPassword
      });
      setPwdChange({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdChangeMsg({ text: 'Password updated securely in MongoDB.', type: 'success' });
    } catch (err) {
      setPwdChangeMsg({ text: err?.message || 'Could not update password.', type: 'error' });
    } finally {
      setPwdChangeSaving(false);
    }
  };

  if (!adminUser) {
    const handleGateLogin = async (e) => {
      e.preventDefault();
      setLoginErr('');
      const emailLower = loginEmail.trim().toLowerCase();

      if (!isApiConfigured) {
        setLoginErr('Authentication backend is not connected. Configure VITE_API_BASE_URL to sign in.');
        return;
      }

      setLoginLoading(true);
      try {
        const data = await loginAdminAccount({ email: emailLower, password: loginPwd });
        if (!data?.admin) throw new Error('Invalid staff response.');
        onLoginAdmin?.(data.admin);
      } catch (err) {
        setLoginErr(err?.message || 'Invalid Sales / Admin credentials.');
      } finally {
        setLoginLoading(false);
      }
    };

    return (
      <div className="w-full bg-gradient-to-br from-[#f3f8ff] via-[#ffffff] to-[#fff5f2] min-h-screen py-12 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-[0_20px_50px_-12px_rgba(15,23,42,0.16)] border border-[#e2e8f0] overflow-hidden">
          <div className="h-[3px] w-full spectrum-ribbon" />
          <div className="p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center justify-center">
                <SmartImage
                  src="/assets/siddhi_logo.png"
                  alt="Siddhi Kabel Corporation Pvt Ltd"
                  className="h-10 w-auto object-contain"
                />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fff1e6] border border-[#fad2af] text-[#ea580c] text-[10.5px] font-bold mb-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Private Staff Portal</span>
                </div>
                <h1 className="text-xl font-black text-[#0f172a] tracking-tight">Siddhi Kabel Admin Login</h1>
                <p className="text-xs text-[#64748b] mt-1">
                  Sign in with your authorized staff credentials to open the Admin Dashboard.
                </p>
              </div>
            </div>

            {loginErr && (
              <div className="bg-[#fff1f2] border border-[#fecdd3] text-[#be123c] text-xs p-3 rounded-xl font-medium">
                {loginErr}
              </div>
            )}

            <form onSubmit={handleGateLogin} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-[#334155] block mb-1">Official Admin Email</label>
                <input
                  type="email"
                  required
                  placeholder="name@siddhikabel.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#cbd5e1] rounded-xl font-semibold text-[#0f172a] focus:border-[#FF5900] focus:ring-2 focus:ring-[#FF5900]/15 focus:outline-none transition-all"
                />
              </div>
              <div>
                <label className="font-bold text-[#334155] block mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showLoginPwd ? 'text' : 'password'}
                    required
                    placeholder="Enter password"
                    value={loginPwd}
                    onChange={(e) => setLoginPwd(e.target.value)}
                    className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-[#cbd5e1] rounded-xl font-semibold text-[#0f172a] focus:border-[#FF5900] focus:ring-2 focus:ring-[#FF5900]/15 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPwd((v) => !v)}
                    aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#ea580c] cursor-pointer"
                  >
                    {showLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loginLoading}
                className="btn-shine w-full py-2.5 bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] hover:from-[#ea580c] hover:to-[#c2410c] text-white rounded-xl font-bold text-sm shadow-sm transition-all cursor-pointer disabled:opacity-60"
              >
                {loginLoading ? 'Verifying with MongoDB...' : 'Sign In to Admin Dashboard'}
              </button>
            </form>

            <div className="pt-3 border-t border-[#eef2f7] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={onClose}
                className="text-[#475569] hover:text-[#d9232d] font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Storefront</span>
              </button>
              <span className="text-[11px] text-[#94a3b8]">Staff Only</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const displayedProducts = filteredProducts.slice(0, rowLimit);
  const activeBrandTheme = BRAND_DASH_THEMES[resolveDashBrandKey(brandFilter)];
  const catBrandTheme = BRAND_DASH_THEMES[resolveDashBrandKey(catBrand)];
  const modalBrandTheme = BRAND_DASH_THEMES[resolveDashBrandKey(newProdForm.make)];
  const modalCatTheme = BRAND_DASH_THEMES[resolveDashBrandKey(newCatForm.brand)];

  return (
    <div className="w-full bg-gradient-to-br from-[#f1f5fb] via-[#f8fafc] to-[#fff5ee] min-h-screen py-3.5 sm:py-5 px-2.5 sm:px-6 md:px-8">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-5">
        <div className="fx-mount-up ecom-section bg-white border-[#dce4f2] overflow-hidden shadow-[0_8px_28px_-14px_rgba(15,23,42,0.14)]">
          <div className="h-[3.5px] w-full spectrum-ribbon" />
          <div className="p-3.5 sm:p-5 bg-gradient-to-r from-[#ffffff] via-[#fafcff] to-[#fff7f1] flex flex-col md:flex-row items-start md:items-center justify-between gap-3.5 sm:gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3.5 min-w-0 w-full md:w-auto">
              <SmartImage
                src="/assets/siddhi_logo.png"
                alt="Siddhi Kabel"
                className="h-8 sm:h-9 w-auto object-contain shrink-0 self-start sm:self-auto"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <h1 className="text-[15px] sm:text-lg font-black tracking-tight text-[#0f172a] leading-snug">
                    Siddhi Kabel Master Admin Center
                  </h1>
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] sm:text-[10px] font-extrabold px-2 py-0.5 rounded-full inline-flex items-center gap-1 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live Sync: ACTIVE
                  </span>
                  <span className="bg-[#fff1e6] text-[#ea580c] border border-[#fad2af] text-[9.5px] sm:text-[10px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap">
                    SALES ADMIN
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#64748b] mt-0.5 break-words">
                  Logged in: <strong className="text-[#1e293b]">{adminUser?.email || 'sales@siddhikabel.com'}</strong> •{' '}
                  {adminUser?.department || 'Sales & Inventory'}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-2.5 w-full md:w-auto sm:justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-3 sm:px-3.5 py-2 bg-white hover:bg-[#fff7f0] text-[11.5px] sm:text-xs font-bold rounded-xl border border-[#dce4f2] hover:border-[#fad2af] text-[#334155] hover:text-[#ea580c] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Back to Storefront</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="px-3 sm:px-3.5 py-2 bg-[#fff1f2] hover:bg-[#d9232d] text-[11.5px] sm:text-xs font-bold rounded-xl border border-[#fecdd3] hover:border-[#d9232d] text-[#be123c] hover:text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>

        <div className="fx-mount-up grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3" style={{ '--fx-delay': '60ms' }}>
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`ecom-section text-left w-full bg-white overflow-hidden hover:-translate-y-0.5 transition-all cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#FF5900]/40 ${
              activeTab === 'products' ? 'border-[#FF5900] ring-2 ring-[#FF5900]/15' : 'border-[#dce4f2] hover:border-[#fad2af]'
            }`}
          >
            <div className="h-[3px] w-full bg-gradient-to-r from-[#ff6a1a] to-[#FF5900]" />
            <div className="p-3 sm:p-4 flex items-start justify-between gap-1.5 sm:gap-2">
              <div className="min-w-0">
                <span className="text-[9.5px] sm:text-[10px] uppercase font-bold text-[#64748b] tracking-wider block leading-tight">Total Active SKUs</span>
                <p className="font-price text-[15px] min-[400px]:text-base sm:text-xl lg:text-2xl font-black text-[#0f172a] mt-1 leading-tight">{products.length} Products</p>
                <span className="text-[9.5px] sm:text-[10.5px] text-emerald-600 font-semibold leading-tight block mt-0.5">Immediate Front-end Effect</span>
              </div>
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#fff1e6] border border-[#fad2af] text-[#FF5900] flex items-center justify-center shrink-0">
                <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('quotations')}
            className={`ecom-section text-left w-full bg-white overflow-hidden hover:-translate-y-0.5 transition-all cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0065B3]/40 ${
              activeTab === 'quotations' ? 'border-[#0065B3] ring-2 ring-[#0065B3]/15' : 'border-[#dce4f2] hover:border-[#bcdbfa]'
            }`}
          >
            <div className="h-[3px] w-full bg-gradient-to-r from-[#0077d4] to-[#0065B3]" />
            <div className="p-3 sm:p-4 flex items-start justify-between gap-1.5 sm:gap-2">
              <div className="min-w-0">
                <span className="text-[9.5px] sm:text-[10px] uppercase font-bold text-[#64748b] tracking-wider block leading-tight">Active Quotations</span>
                <p className="font-price text-[15px] min-[400px]:text-base sm:text-xl lg:text-2xl font-black text-[#0065B3] mt-1 leading-tight">{quotations.length} RFQs</p>
                <span className="text-[9.5px] sm:text-[10.5px] text-[#64748b] font-medium leading-tight block mt-0.5">B2B Order Enquiries</span>
              </div>
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#eaf4ff] border border-[#bcdbfa] text-[#0065B3] flex items-center justify-center shrink-0">
                <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('customers')}
            className={`ecom-section text-left w-full bg-white overflow-hidden hover:-translate-y-0.5 transition-all cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#059669]/40 ${
              activeTab === 'customers' ? 'border-[#059669] ring-2 ring-[#059669]/15' : 'border-[#dce4f2] hover:border-[#a7f3d0]'
            }`}
          >
            <div className="h-[3px] w-full bg-gradient-to-r from-[#10b981] to-[#059669]" />
            <div className="p-3 sm:p-4 flex items-start justify-between gap-1.5 sm:gap-2">
              <div className="min-w-0">
                <span className="text-[9.5px] sm:text-[10px] uppercase font-bold text-[#64748b] tracking-wider block leading-tight">Customer Accounts</span>
                <p className="font-price text-[15px] min-[400px]:text-base sm:text-xl lg:text-2xl font-black text-[#059669] mt-1 leading-tight">{customers.length} Verified</p>
                <span className="text-[9.5px] sm:text-[10.5px] text-[#64748b] font-medium leading-tight block mt-0.5">GST Registered Buyers</span>
              </div>
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#ecfdf5] border border-[#a7f3d0] text-[#059669] flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('enquiries')}
            className={`ecom-section text-left w-full bg-white overflow-hidden hover:-translate-y-0.5 transition-all cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#7E22CE]/40 ${
              activeTab === 'enquiries' ? 'border-[#7E22CE] ring-2 ring-[#7E22CE]/15' : 'border-[#dce4f2] hover:border-[#dfc4fa]'
            }`}
          >
            <div className="h-[3px] w-full bg-gradient-to-r from-[#9333ea] to-[#7E22CE]" />
            <div className="p-3 sm:p-4 flex items-start justify-between gap-1.5 sm:gap-2">
              <div className="min-w-0">
                <span className="text-[9.5px] sm:text-[10px] uppercase font-bold text-[#64748b] tracking-wider block leading-tight">Website Enquiries</span>
                <p className="font-price text-[15px] min-[400px]:text-base sm:text-xl lg:text-2xl font-black text-[#7E22CE] mt-1 leading-tight">{enquiries.length} Leads</p>
                <span className="text-[9.5px] sm:text-[10.5px] text-[#64748b] font-medium leading-tight block mt-0.5">Quick Enquiry &amp; Bulk RFQ</span>
              </div>
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#f5edff] border border-[#dfc4fa] text-[#7E22CE] flex items-center justify-center shrink-0">
                <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
          </button>
        </div>

        <div className="fx-mount-up flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap text-[11.5px] sm:text-xs font-bold bg-white p-1.5 rounded-2xl border border-[#dce4f2] shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]" style={{ '--fx-delay': '100ms' }}>
          {[
            { id: 'products', label: `Products & Prices (${products.length})`, icon: Package },
            { id: 'categories', label: 'Brand Categories', icon: Layers },
            { id: 'quotations', label: `Quotations (${quotations.length})`, icon: FileText },
            { id: 'enquiries', label: `Enquiries & RFQs (${enquiries.length})`, icon: Search },
            { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
            { id: 'company', label: 'Company & Store Settings', icon: Building2 }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-3 sm:px-3.5 rounded-xl transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'btn-shine bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#ea580c] hover:bg-[#fff4ec]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {toastMsg && (
          <div
            className={`${
              toastType === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            } border px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between shadow-2xs`}
          >
            <span className="flex items-center gap-2">
              {toastType === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              ) : (
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              {toastMsg}
            </span>
            <button type="button" onClick={() => setToastMsg('')} className="text-current opacity-70 hover:opacity-100 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeTab === 'products' && (
          <div className="ecom-section bg-white border-[#dce4f2] p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
            <div className="space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {['All', 'Lapp', 'Eaton', 'Partex', 'Mennekes', 'Allied Products'].map((brand) => {
                    const bKey = resolveDashBrandKey(brand);
                    const bTheme = BRAND_DASH_THEMES[bKey];
                    const isActive = brandFilter === brand;
                    return (
                      <button
                        key={brand}
                        type="button"
                        onClick={() => setBrandFilter(brand)}
                        className={`px-3 sm:px-3.5 py-1.5 rounded-xl border text-[11.5px] sm:text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                          isActive ? bTheme.activePill : bTheme.inactivePill
                        }`}
                      >
                        {!isActive && <span className={`w-2 h-2 rounded-full ${bTheme.dot}`} />}
                        <span>{brand}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="relative w-full lg:w-72">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                  <input
                    type="text"
                    placeholder="Search Part No, Title, Group..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#dce4f2] rounded-xl focus:outline-hidden focus:border-[#FF5900] focus:ring-2 focus:ring-[#FF5900]/15 transition-all"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#dce4f2] bg-gradient-to-r from-[#f6f9fe] via-[#ffffff] to-[#fff8f3] p-3 sm:p-3.5 space-y-2.5">
                <div>
                  <h3 className="text-xs font-black text-[#0f172a]">Bulk product updates</h3>
                  <p className="text-[11px] text-[#64748b] leading-snug">
                    Download a price sheet or match image filenames to Part No. Review every change before saving.
                  </p>
                </div>
                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadPriceSheet}
                    className="w-full sm:w-auto justify-center sm:justify-start px-3.5 py-2 bg-[#eaf4ff] hover:bg-[#0065B3] text-[#0065B3] hover:text-white border border-[#bcdbfa] hover:border-[#0065B3] rounded-xl text-[11.5px] sm:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                    title="Download a price-only CSV for the selected products"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>Download Price Sheet</span>
                  </button>
                  <label className="w-full sm:w-auto justify-center sm:justify-start px-3.5 py-2 bg-[#fff1e6] hover:bg-[#FF5900] text-[#ea580c] hover:text-white border border-[#fad2af] hover:border-[#FF5900] rounded-xl text-[11.5px] sm:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span>Upload Price Updates</span>
                    <input type="file" accept=".csv,text/csv" onChange={handleUploadPriceUpdates} className="hidden" />
                  </label>
                  <label
                    className={`min-[420px]:col-span-2 sm:col-span-1 w-full sm:w-auto justify-center sm:justify-start px-3.5 py-2 bg-[#f5edff] hover:bg-[#7E22CE] text-[#7E22CE] hover:text-white border border-[#dfc4fa] hover:border-[#7E22CE] rounded-xl text-[11.5px] sm:text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs whitespace-nowrap ${
                      preparingImages ? 'opacity-60 cursor-wait' : 'cursor-pointer'
                    }`}
                  >
                    {preparingImages ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : <Upload className="w-3.5 h-3.5 shrink-0" />}
                    <span>{preparingImages ? 'Preparing Images…' : 'Upload Product Images'}</span>
                    <input type="file" accept="image/*" multiple disabled={preparingImages} onChange={handleBulkImagesUpload} className="hidden" />
                  </label>
                  <span className="hidden sm:inline text-[10.5px] text-[#64748b]">Image name must match the product Part No.</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCatalog}
                  className="justify-center sm:justify-start px-3 sm:px-3.5 py-2 bg-[#ecfdf5] hover:bg-[#059669] text-[#047857] hover:text-white border border-[#a7f3d0] hover:border-[#059669] rounded-xl text-[11.5px] sm:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                  title="Export filtered products table as CSV"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Export Full Catalog</span>
                </button>
                <label className="justify-center sm:justify-start px-3 sm:px-3.5 py-2 bg-white hover:bg-[#334155] text-[#334155] hover:text-white border border-[#cbd5e1] hover:border-[#334155] rounded-xl text-[11.5px] sm:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span>Import Full Catalog</span>
                  <input type="file" accept=".csv,text/csv" onChange={handleImportCatalog} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => setShowAddProdModal(true)}
                  className={`btn-shine col-span-2 sm:col-span-1 justify-center px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer whitespace-nowrap ${activeBrandTheme.btn}`}
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            {(() => {
              const visIds = displayedProducts.map((p) => p.id);
              const selIds = selectedProdIds.filter((id) => visIds.includes(id));
              const allSel = visIds.length > 0 && selIds.length === visIds.length;
              return renderBulkBar({
                total: visIds.length,
                selectedCount: selIds.length,
                allSelected: allSel,
                noun: 'product',
                onToggleAll: () => toggleAllIds(setSelectedProdIds, visIds, allSel),
                onClear: () => setSelectedProdIds([]),
                onDelete: () =>
                  runBulkDelete({
                    ids: selIds,
                    noun: 'product',
                    deleteFn: onDeleteProduct,
                    clear: () => setSelectedProdIds([])
                  })
              });
            })()}

            <div className="overflow-x-auto border border-[#dce4f2] rounded-xl">
              <table className="w-full min-w-[900px] text-left text-xs border-collapse">
                <thead className="bg-gradient-to-r from-[#f4f7fc] to-[#fff8f3] text-[#334155] font-bold border-b border-[#dce4f2]">
                  <tr>
                    <th className="p-2.5 w-10 text-center">
                      <input
                        type="checkbox"
                        aria-label="Select all visible products"
                        checked={
                          displayedProducts.length > 0 &&
                          displayedProducts.every((p) => selectedProdIds.includes(p.id))
                        }
                        onChange={() =>
                          toggleAllIds(
                            setSelectedProdIds,
                            displayedProducts.map((p) => p.id),
                            displayedProducts.length > 0 &&
                              displayedProducts.every((p) => selectedProdIds.includes(p.id))
                          )
                        }
                        className="w-4 h-4 accent-[#FF5900] cursor-pointer"
                      />
                    </th>
                    <th className="p-2.5 w-12 text-center">Image</th>
                    <th className="p-2.5">Part No</th>
                    <th className="p-2.5">Make / Brand</th>
                    <th className="p-2.5">Category &amp; Group</th>
                    <th className="p-2.5">Title / Description</th>
                    <th className="p-2.5 text-right">List Price (₹)</th>
                    <th className="p-2.5 text-center">Discount (%)</th>
                    <th className="p-2.5 text-right">Net Price (₹)</th>
                    <th className="p-2.5 text-center">MOQ</th>
                    <th className="p-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8eef7]">
                  {displayedProducts.map((item) => {
                    const editing = editingProdId === item.id;
                    const lp = editing ? editProdForm.listPrice : item.listPrice;
                    const disc = editing ? editProdForm.discount : item.discount;
                    const net = lp * (1 - disc / 100);
                    const rowBrandTheme = BRAND_DASH_THEMES[resolveDashBrandKey(item.make)];
                    const checked = selectedProdIds.includes(item.id);
                    return (
                      <tr key={item.id} className={`transition-colors ${checked ? 'bg-[#fff5ef]' : 'hover:bg-[#fffaf5]'}`}>
                        <td className="p-2 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Select ${item.partNo}`}
                            checked={checked}
                            onChange={() => toggleId(setSelectedProdIds, item.id)}
                            className="w-4 h-4 accent-[#FF5900] cursor-pointer"
                          />
                        </td>
                        <td className="p-2 text-center">
                          {editing ? (
                            <div className="flex flex-col items-center gap-1 min-w-[110px]">
                              <SmartImage
                                src={editProdForm.image || '/assets/products/lapp_1.png'}
                                alt={item.title}
                                className="w-9 h-9 object-cover rounded border border-gray-200"
                              />
                              <input
                                type="text"
                                placeholder="Image URL"
                                value={editProdForm.image || ''}
                                onChange={(e) => setEditProdForm({ ...editProdForm, image: e.target.value })}
                                className="w-28 px-1.5 py-0.5 border border-blue-500 rounded text-[10px]"
                              />
                              <label className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[10px] font-bold cursor-pointer flex items-center gap-1">
                                <Upload className="w-2.5 h-2.5" />
                                <span>Upload</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) =>
                                    resizeImageToPng(e.target.files?.[0], (url) =>
                                      setEditProdForm((prev) => ({ ...prev, image: url }))
                                    )
                                  }
                                  className="hidden"
                                />
                              </label>
                            </div>
                          ) : (
                            <SmartImage
                              src={item.image}
                              fallbackSrc={item.imageSource}
                              alt={item.title}
                              className="w-9 h-9 object-cover rounded border border-gray-200 mx-auto"
                            />
                          )}
                        </td>
                        <td className="p-2.5 font-mono font-bold text-slate-900">
                          {editing ? (
                            <input
                              type="text"
                              value={editProdForm.partNo}
                              onChange={(e) => setEditProdForm({ ...editProdForm, partNo: e.target.value })}
                              className="w-24 px-1.5 py-0.5 border border-blue-500 rounded text-xs font-mono font-bold"
                            />
                          ) : (
                            item.partNo
                          )}
                        </td>
                        <td className="p-2.5 font-bold text-slate-700">
                          {editing ? (
                            <select
                              value={editProdForm.make}
                              onChange={(e) => setEditProdForm({ ...editProdForm, make: e.target.value })}
                              className="border border-blue-500 rounded px-1 py-0.5 text-xs font-bold"
                            >
                              <option value="Lapp">Lapp</option>
                              <option value="Eaton">Eaton</option>
                              <option value="Partex">Partex</option>
                              <option value="Mennekes">Mennekes</option>
                              <option value="Allied Products">Allied Products</option>
                            </select>
                          ) : (
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap ${rowBrandTheme.badge}`}>
                              {item.make}
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 text-slate-600 max-w-[160px]">
                          {editing ? (
                            <div className="space-y-1">
                              <input
                                type="text"
                                placeholder="Category"
                                value={editProdForm.makeGroup}
                                onChange={(e) => setEditProdForm({ ...editProdForm, makeGroup: e.target.value })}
                                className="w-full px-1 py-0.5 border border-blue-500 rounded text-[11px]"
                              />
                              <input
                                type="text"
                                placeholder="Group"
                                value={editProdForm.productGroup}
                                onChange={(e) => setEditProdForm({ ...editProdForm, productGroup: e.target.value })}
                                className="w-full px-1 py-0.5 border border-blue-500 rounded text-[11px]"
                              />
                            </div>
                          ) : (
                            <div>
                              <div className="font-bold text-slate-800 text-[11px] truncate">{item.makeGroup}</div>
                              <div className="text-[10px] text-slate-500 truncate">{item.productGroup}</div>
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 text-slate-900 max-w-[200px]">
                          {editing ? (
                            <div className="space-y-1">
                              <input
                                type="text"
                                value={editProdForm.title}
                                onChange={(e) => setEditProdForm({ ...editProdForm, title: e.target.value })}
                                className="w-full px-1 py-0.5 border border-blue-500 rounded text-xs font-semibold"
                              />
                              <input
                                type="text"
                                value={editProdForm.subtitle}
                                onChange={(e) => setEditProdForm({ ...editProdForm, subtitle: e.target.value })}
                                className="w-full px-1 py-0.5 border border-blue-500 rounded text-[10px] text-slate-500"
                              />
                            </div>
                          ) : (
                            <div>
                              <div className="font-bold text-slate-900 text-xs truncate" title={item.title}>
                                {item.title}
                              </div>
                              <div className="text-[10px] text-slate-500 truncate">{item.subtitle}</div>
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 text-right font-mono">
                          {editing ? (
                            <input
                              type="number"
                              step="0.01"
                              value={editProdForm.listPrice}
                              onChange={(e) => setEditProdForm({ ...editProdForm, listPrice: parseFloat(e.target.value) || 0 })}
                              className="w-20 px-1 py-0.5 border border-blue-500 rounded text-right font-bold"
                            />
                          ) : (
                            formatINR(item.listPrice)
                          )}
                        </td>
                        <td className="p-2.5 text-center">
                          {editing ? (
                            <input
                              type="number"
                              min="0"
                              max="90"
                              value={editProdForm.discount}
                              onChange={(e) => setEditProdForm({ ...editProdForm, discount: parseFloat(e.target.value) || 0 })}
                              className="w-14 px-1 py-0.5 border border-blue-500 rounded text-center font-bold text-red-600"
                            />
                          ) : (
                            <span className="font-extrabold text-red-600 bg-red-50 px-1.5 py-0.5 rounded text-[11px]">
                              {item.discount}%
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 text-right font-mono font-bold text-emerald-700">{formatINR(net)}</td>
                        <td className="p-2.5 text-center">
                          {editing ? (
                            <input
                              type="number"
                              value={editProdForm.moq}
                              onChange={(e) => setEditProdForm({ ...editProdForm, moq: parseInt(e.target.value, 10) || 1 })}
                              className="w-12 px-1 py-0.5 border border-blue-500 rounded text-center"
                            />
                          ) : (
                            item.moq
                          )}
                        </td>
                        <td className="p-2.5 text-center">
                          {editing ? (
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateProduct?.(item.id, editProdForm);
                                  setEditingProdId(null);
                                }}
                                className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700 cursor-pointer shadow-2xs"
                                title="Save changes"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingProdId(null)}
                                className="p-1 bg-gray-300 text-slate-700 rounded hover:bg-gray-400 cursor-pointer"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProdId(item.id);
                                  setEditProdForm({ ...item });
                                }}
                                className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded cursor-pointer transition-colors"
                                title="Edit Product"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Are you sure you want to permanently delete product:\n"${item.title}" (ID: ${item.id})?\n\nThis will take effect immediately in the storefront!`
                                    )
                                  ) {
                                    onDeleteProduct?.(item.id);
                                  }
                                }}
                                className="p-1 text-red-600 hover:text-red-800 hover:bg-red-50 rounded cursor-pointer transition-colors"
                                title="Delete Product"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredProducts.length > displayedProducts.length && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 text-xs text-slate-500">
                <span className="leading-snug">
                  Showing {displayedProducts.length} of {filteredProducts.length} matching products (filter or search to narrow).
                </span>
                <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setRowLimit((n) => n + 250)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 font-bold text-slate-700 cursor-pointer whitespace-nowrap justify-center flex items-center"
                  >
                    Load 250 more
                  </button>
                  <button
                    type="button"
                    onClick={() => setRowLimit(filteredProducts.length)}
                    className={`btn-shine px-3.5 py-1.5 rounded-xl font-bold cursor-pointer whitespace-nowrap justify-center flex items-center ${activeBrandTheme.btn}`}
                  >
                    Show All ({filteredProducts.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="ecom-section bg-white border-[#dce4f2] p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0f172a]">Brand Navigation Categories</h3>
                <p className="text-xs text-[#64748b]">
                  Add, rename, or delete categories displayed in the brand left navigation bar.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div className="flex items-center gap-1 bg-[#f4f7fc] border border-[#dce4f2] p-1 rounded-xl text-[11.5px] sm:text-xs font-bold overflow-x-auto no-scrollbar w-full sm:w-auto">
                  {['lapp', 'eaton', 'partex', 'mennekes', 'allied'].map((b) => {
                    const bTheme = BRAND_DASH_THEMES[b];
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setCatBrand(b)}
                        className={`px-2.5 py-1 rounded-lg uppercase cursor-pointer transition-all whitespace-nowrap shrink-0 ${
                          catBrand === b ? bTheme.activePill : 'text-[#475569] hover:text-[#0f172a] hover:bg-white'
                        }`}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleExportCategories}
                    className="justify-center px-3 py-1.5 bg-[#ecfdf5] hover:bg-[#059669] text-[#047857] hover:text-white border border-[#a7f3d0] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all whitespace-nowrap"
                    title="Export categories table as CSV"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>Export CSV</span>
                  </button>
                  <label
                    className="justify-center px-3 py-1.5 bg-white hover:bg-[#334155] text-[#334155] hover:text-white border border-[#cbd5e1] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all whitespace-nowrap"
                    title="Import categories from CSV"
                  >
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span>Import CSV</span>
                    <input type="file" accept=".csv,text/csv" onChange={handleImportCategories} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowAddCatModal(true)}
                    className={`btn-shine col-span-2 sm:col-span-1 justify-center px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${catBrandTheme.btn}`}
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span>Add Category</span>
                  </button>
                </div>
              </div>
            </div>

            {(() => {
              const catList = categories[catBrand] || [];
              const catIds = catList.map((c) => c.id);
              const selIds = selectedCatIds.filter((id) => catIds.includes(id));
              const allSel = catIds.length > 0 && selIds.length === catIds.length;
              return renderBulkBar({
                total: catIds.length,
                selectedCount: selIds.length,
                allSelected: allSel,
                noun: 'category',
                onToggleAll: () => toggleAllIds(setSelectedCatIds, catIds, allSel),
                onClear: () => setSelectedCatIds([]),
                onDelete: () =>
                  runBulkDelete({
                    ids: selIds,
                    noun: 'category',
                    deleteFn: (cid) => onDeleteCategory?.(catBrand, cid),
                    clear: () => setSelectedCatIds([])
                  })
              });
            })()}

            <div className="overflow-x-auto border border-[#dce4f2] rounded-xl">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="bg-gradient-to-r from-[#f4f7fc] to-[#fff8f3] text-[#334155] font-bold border-b border-[#dce4f2]">
                  <tr>
                    <th className="p-3 w-10 text-center">
                      <input
                        type="checkbox"
                        aria-label="Select all categories"
                        checked={
                          (categories[catBrand] || []).length > 0 &&
                          (categories[catBrand] || []).every((c) => selectedCatIds.includes(c.id))
                        }
                        onChange={() => {
                          const list = categories[catBrand] || [];
                          toggleAllIds(
                            setSelectedCatIds,
                            list.map((c) => c.id),
                            list.length > 0 && list.every((c) => selectedCatIds.includes(c.id))
                          );
                        }}
                        className="w-4 h-4 accent-[#FF5900] cursor-pointer"
                      />
                    </th>
                    <th className="p-3">Image</th>
                    <th className="p-3">Category ID</th>
                    <th className="p-3">Category Name</th>
                    <th className="p-3">Banner Title</th>
                    <th className="p-3">Description</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {(categories[catBrand] || []).map((cat) => {
                    const editing = editingCatId === cat.id;
                    const checked = selectedCatIds.includes(cat.id);
                    return (
                      <tr key={cat.id} className={checked ? 'bg-[#fff5ef]' : 'hover:bg-slate-50'}>
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Select ${cat.name}`}
                            checked={checked}
                            onChange={() => toggleId(setSelectedCatIds, cat.id)}
                            className="w-4 h-4 accent-[#FF5900] cursor-pointer"
                          />
                        </td>
                        <td className="p-3">
                          {editing ? (
                            <div className="flex items-center gap-2 min-w-[220px]">
                              <SmartImage
                                src={resolveCategoryImage(catBrand, cat.id, editCatForm.image)}
                                alt={cat.name}
                                className="w-10 h-10 rounded-lg border border-gray-200 object-cover bg-white shrink-0"
                              />
                              <div className="flex flex-col gap-1 flex-1">
                                <input
                                  type="text"
                                  placeholder="Image URL or /assets/..."
                                  value={editCatForm.image || ''}
                                  onChange={(e) => setEditCatForm({ ...editCatForm, image: e.target.value })}
                                  className="w-full px-2 py-1 border border-blue-500 rounded text-[11px]"
                                />
                                <label className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 w-fit">
                                  <Upload className="w-3 h-3" />
                                  <span>Upload Image</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) =>
                                      resizeImageToPng(e.target.files?.[0], (url) =>
                                        setEditCatForm((prev) => ({ ...prev, image: url }))
                                      )
                                    }
                                    className="hidden"
                                  />
                                </label>
                              </div>
                            </div>
                          ) : (
                            <SmartImage
                              src={resolveCategoryImage(catBrand, cat)}
                              alt={cat.name}
                              className="w-10 h-10 rounded-lg border border-gray-200 object-cover bg-white shrink-0"
                            />
                          )}
                        </td>
                        <td className="p-3 font-mono font-bold text-slate-500">{cat.id}</td>
                        <td className="p-3 font-bold text-slate-900">
                          {editing ? (
                            <input
                              type="text"
                              value={editCatForm.name}
                              onChange={(e) => setEditCatForm({ ...editCatForm, name: e.target.value })}
                              className="w-full px-2 py-1 border border-blue-500 rounded text-xs font-bold"
                            />
                          ) : (
                            cat.name
                          )}
                        </td>
                        <td className="p-3 text-slate-700">
                          {editing ? (
                            <input
                              type="text"
                              value={editCatForm.title}
                              onChange={(e) => setEditCatForm({ ...editCatForm, title: e.target.value })}
                              className="w-full px-2 py-1 border border-blue-500 rounded text-xs"
                            />
                          ) : (
                            cat.title || cat.name
                          )}
                        </td>
                        <td className="p-3 text-slate-500 max-w-sm truncate">
                          {editing ? (
                            <input
                              type="text"
                              value={editCatForm.description}
                              onChange={(e) => setEditCatForm({ ...editCatForm, description: e.target.value })}
                              className="w-full px-2 py-1 border border-blue-500 rounded text-xs"
                            />
                          ) : (
                            cat.description
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {editing ? (
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateCategory?.(catBrand, cat.id, editCatForm);
                                  setEditingCatId(null);
                                }}
                                className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCatId(null)}
                                className="p-1 bg-gray-300 text-slate-700 rounded hover:bg-gray-400 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCatId(cat.id);
                                  setEditCatForm({ ...cat });
                                }}
                                className="text-blue-600 hover:text-blue-800 p-1 cursor-pointer"
                                title="Edit Category"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Delete category "${cat.name}" from ${catBrand.toUpperCase()}?\n\nThis will immediately remove it from the sidebar navigation.`
                                    )
                                  ) {
                                    onDeleteCategory?.(catBrand, cat.id);
                                  }
                                }}
                                className="text-red-600 hover:text-red-800 p-1 cursor-pointer"
                                title="Delete Category"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'quotations' && (
          <div className="ecom-section bg-white border-[#dce4f2] p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0f172a]">Customer Industrial Quotations (RFQs)</h3>
                <p className="text-xs text-[#64748b]">Review line items, modify quote statuses, and verify GST details.</p>
              </div>
              <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleExportQuotations}
                  className="justify-center px-3 py-1.5 bg-[#ecfdf5] hover:bg-[#059669] text-[#047857] hover:text-white border border-[#a7f3d0] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Export CSV</span>
                </button>
                <label className="justify-center px-3 py-1.5 bg-white hover:bg-[#334155] text-[#334155] hover:text-white border border-[#cbd5e1] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span>Import CSV</span>
                  <input type="file" accept=".csv,text/csv" onChange={handleImportQuotations} className="hidden" />
                </label>
              </div>
            </div>

            {(() => {
              const qNos = quotations.map((q) => q.quotationNo).filter(Boolean);
              const selNos = selectedQuoteNos.filter((id) => qNos.includes(id));
              const allSel = qNos.length > 0 && selNos.length === qNos.length;
              return renderBulkBar({
                total: qNos.length,
                selectedCount: selNos.length,
                allSelected: allSel,
                noun: 'quotation',
                onToggleAll: () => toggleAllIds(setSelectedQuoteNos, qNos, allSel),
                onClear: () => setSelectedQuoteNos([]),
                onDelete: () =>
                  runBulkDelete({
                    ids: selNos,
                    noun: 'quotation',
                    deleteFn: onDeleteQuotation,
                    clear: () => setSelectedQuoteNos([])
                  })
              });
            })()}

            <div className="space-y-3">
              {quotations.map((q, idx) => {
                const total = Number(q.grandTotal || 0) > 0
                  ? Number(q.grandTotal)
                  : q.items
                    ? q.items.reduce((acc, it) => acc + Number(it.price || 0) * Number(it.qty ?? it.req ?? 0), 0) * 1.18
                    : 0;
                const checked = q.quotationNo && selectedQuoteNos.includes(q.quotationNo);
                return (
                  <div
                    key={q.quotationNo || idx}
                    className={`border rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-2xs transition-colors ${
                      checked
                        ? 'border-[#FF5900] bg-[#fff5ef]'
                        : 'border-[#dce4f2] hover:border-[#fad2af] bg-gradient-to-r from-white to-[#fcfdff]'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {q.quotationNo && (
                        <input
                          type="checkbox"
                          aria-label={`Select quotation ${q.quotationNo}`}
                          checked={checked}
                          onChange={() => toggleId(setSelectedQuoteNos, q.quotationNo)}
                          className="w-4 h-4 mt-0.5 accent-[#FF5900] cursor-pointer shrink-0"
                        />
                      )}
                      <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-xs bg-white px-2.5 py-0.5 rounded border border-gray-300 text-slate-900">
                          {q.quotationNo}
                        </span>
                        <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                          STATUS: {q.status}
                        </span>
                        {q.sentVia && (
                          <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded border ${q.sentVia === 'WhatsApp' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-blue-50 text-blue-800 border-blue-200'}`}>
                            via {q.sentVia}
                          </span>
                        )}
                        <span className="text-xs text-slate-500">Date: {q.quotationDate}</span>
                      </div>
                      <p className="text-xs font-bold text-slate-800">{q.customer?.companyName || 'B2B Client'}</p>
                      <p className="text-[11px] text-slate-500">
                        Contact: {q.customer?.contactName} ({q.customer?.contactNo}) • GST:{' '}
                        {q.customer?.gstNo || 'Unregistered'}
                      </p>
                      <p className="text-[11px] text-slate-600">Items: {q.items ? q.items.length : 0} line items in quotation</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between md:justify-end gap-2.5 sm:gap-3 w-full md:w-auto pt-2.5 md:pt-0 border-t border-[#e8eef7] md:border-t-0 shrink-0">
                      <div className="text-left md:text-right">
                        <span className="text-[10px] text-gray-500 block">Total Value (incl. 18% GST)</span>
                        <span className="text-base font-black text-slate-900 font-mono">{formatINR(total)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={q.status}
                          onChange={(e) => onUpdateQuotationStatus?.(q.quotationNo, e.target.value)}
                          className="text-xs border border-gray-300 rounded-lg px-2.5 py-1.5 font-bold bg-white cursor-pointer shadow-2xs"
                        >
                          <option value="Open">Open</option>
                          <option value="Enquiry Sent">Enquiry Sent</option>
                          <option value="Approved">Approved</option>
                          <option value="PO Received">PO Received</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Closed">Closed</option>
                        </select>
                        {onDeleteQuotation && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete quotation ${q.quotationNo}?`)) {
                                onDeleteQuotation(q.quotationNo);
                              }
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer shrink-0"
                            title="Delete Quotation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'enquiries' && (
          <div className="ecom-section bg-white border-[#dce4f2] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0f172a]">Website Enquiries &amp; Bulk RFQs</h3>
                <p className="text-xs text-[#64748b]">
                  All submissions from Footer Quick Enquiry, Quotation Review &amp; Send Enquiry (Email/WhatsApp), and Bulk RFQ page.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={enquirySearch}
                  onChange={(e) => setEnquirySearch(e.target.value)}
                  placeholder="Search contact, company, part..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#dce4f2] rounded-xl focus:border-[#FF5900] focus:ring-2 focus:ring-[#FF5900]/15 focus:outline-hidden transition-all"
                />
              </div>
            </div>

            {(() => {
              const q = enquirySearch.trim().toLowerCase();
              const filtered = enquiries.filter((enq) => {
                if (!q) return true;
                const hay = [
                  enq.rfqNo || enq.id,
                  enq.source,
                  enq.companyName,
                  enq.contactName,
                  enq.contact,
                  enq.email,
                  enq.phone,
                  enq.quotationNo,
                  enq.notes
                ]
                  .filter(Boolean)
                  .join(' ')
                  .toLowerCase();
                return hay.includes(q);
              });

              if (filtered.length === 0) {
                return (
                  <div className="border border-dashed border-gray-300 rounded-xl p-8 text-center text-xs text-slate-500">
                    No website enquiries found yet. Submissions from Quick Enquiry, Quotation Review &amp; Send Enquiry, and Bulk RFQ will appear here automatically.
                  </div>
                );
              }

              const enqIds = filtered.map((e) => e.rfqNo || e.id).filter(Boolean);
              const selEnqIds = selectedEnqNos.filter((id) => enqIds.includes(id));
              const allEnqSel = enqIds.length > 0 && selEnqIds.length === enqIds.length;

              return (
                <div className="space-y-3">
                  {renderBulkBar({
                    total: enqIds.length,
                    selectedCount: selEnqIds.length,
                    allSelected: allEnqSel,
                    noun: 'enquiry',
                    onToggleAll: () => toggleAllIds(setSelectedEnqNos, enqIds, allEnqSel),
                    onClear: () => setSelectedEnqNos([]),
                    onDelete: () =>
                      runBulkDelete({
                        ids: selEnqIds,
                        noun: 'enquiry',
                        deleteFn: onDeleteEnquiry,
                        clear: () => setSelectedEnqNos([])
                      })
                  })}
                  {filtered.map((enq, idx) => {
                    const key = enq.rfqNo || enq.id || idx;
                    const refId = enq.rfqNo || enq.id;
                    const enqChecked = Boolean(refId && selectedEnqNos.includes(refId));
                    const createdLabel = enq.createdAt
                      ? new Date(enq.createdAt).toLocaleString('en-IN')
                      : '';
                    const isQuick = String(enq.source || '').toLowerCase().includes('quick');
                    const isEmail = String(enq.source || '').toLowerCase().includes('email');
                    const isWa = String(enq.source || '').toLowerCase().includes('whatsapp');
                    const badgeCls = isQuick
                      ? 'bg-amber-100 text-amber-900 border-amber-200'
                      : isWa
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
                        : isEmail
                          ? 'bg-blue-100 text-blue-900 border-blue-200'
                          : 'bg-slate-100 text-slate-800 border-slate-200';
                    const contactDisplay =
                      [enq.contactName, enq.phone || enq.contact, enq.email].filter(Boolean).join(' · ') || '—';

                    return (
                      <div
                        key={key}
                        className={`border rounded-xl p-4 space-y-2.5 shadow-2xs transition-colors ${
                          enqChecked
                            ? 'border-[#FF5900] bg-[#fff5ef]'
                            : 'border-[#dce4f2] hover:border-[#fad2af] bg-gradient-to-r from-white to-[#fcfdff]'
                        }`}
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                          <div className="flex items-start gap-3 min-w-0">
                            {refId && (
                              <input
                                type="checkbox"
                                aria-label={`Select enquiry ${refId}`}
                                checked={enqChecked}
                                onChange={() => toggleId(setSelectedEnqNos, refId)}
                                className="w-4 h-4 mt-0.5 accent-[#FF5900] cursor-pointer shrink-0"
                              />
                            )}
                            <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-bold text-xs bg-white px-2.5 py-0.5 rounded border border-gray-300 text-slate-900">
                                {enq.rfqNo || enq.id}
                              </span>
                              <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded border ${badgeCls}`}>
                                {enq.source || 'Bulk RFQ'}
                              </span>
                              {enq.quotationNo && (
                                <span className="text-[10.5px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-gray-200">
                                  Ref: {enq.quotationNo}
                                </span>
                              )}
                              {createdLabel && <span className="text-[11px] text-slate-500">{createdLabel}</span>}
                            </div>
                            <p className="text-xs font-bold text-slate-900 break-words">
                              {enq.companyName || 'Website Visitor'}
                            </p>
                            <p className="text-[11px] text-slate-600 break-words">Contact: {contactDisplay}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between md:justify-end gap-2 w-full md:w-auto pt-2 md:pt-0 border-t border-[#e8eef7] md:border-t-0 shrink-0">
                            {Number(enq.grandTotal || 0) > 0 && (
                              <span className="text-sm font-black text-slate-900 font-mono mr-1">
                                {formatINR(Number(enq.grandTotal))}
                              </span>
                            )}
                            <div className="flex items-center gap-2 ml-auto sm:ml-0">
                              <select
                                value={enq.status || 'New'}
                                onChange={(e) => onUpdateEnquiryStatus?.(enq.rfqNo || enq.id, e.target.value)}
                                className="text-xs border border-gray-300 rounded-lg px-2.5 py-1.5 font-bold bg-white cursor-pointer shadow-2xs"
                              >
                                <option value="New">New</option>
                                <option value="Contacted">Contacted</option>
                                <option value="Quoted">Quoted</option>
                                <option value="Closed">Closed</option>
                              </select>
                              {onDeleteEnquiry && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const refId = enq.rfqNo || enq.id;
                                    if (window.confirm(`Delete enquiry ${refId}?`)) {
                                      onDeleteEnquiry(refId);
                                    }
                                  }}
                                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer shrink-0"
                                  title="Delete Enquiry"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {enq.notes && (
                          <div className="bg-white border border-gray-200 rounded-lg p-2.5 text-[11.5px] text-slate-700 whitespace-pre-wrap break-words max-h-36 overflow-y-auto">
                            {enq.notes}
                          </div>
                        )}

                        {Array.isArray(enq.items) && enq.items.length > 0 && (
                          <div className="bg-white border border-gray-200 rounded-lg overflow-x-auto">
                            <table className="w-full min-w-[520px] text-[11px] text-left">
                              <thead className="bg-slate-100 text-slate-700 font-bold">
                                <tr>
                                  <th className="p-2">Part No</th>
                                  <th className="p-2">Description</th>
                                  <th className="p-2 text-right">Qty</th>
                                  <th className="p-2 text-right">Price</th>
                                  <th className="p-2 text-right">Amount</th>
                                  <th className="p-2">Details</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {enq.items.map((it, i) => (
                                  <tr key={`${it.partNo || i}-${i}`}>
                                    <td className="p-2 font-mono font-bold text-slate-900 whitespace-nowrap">{it.partNo || '—'}</td>
                                    <td className="p-2 text-slate-700 break-words">{it.description || '—'}</td>
                                    <td className="p-2 text-right font-mono">{it.qty ?? it.req ?? '—'}</td>
                                    <td className="p-2 text-right font-mono">{it.price ? formatINR(Number(it.price)) : '—'}</td>
                                    <td className="p-2 text-right font-mono font-bold">{it.amount ? formatINR(Number(it.amount)) : '—'}</td>
                                    <td className="p-2 text-slate-600 break-words">{it.details || '—'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {activeTab === 'customers' && (
          <div className="ecom-section bg-white border-[#dce4f2] p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0f172a]">B2B Customer Directory</h3>
                <p className="text-xs text-[#64748b]">Registered businesses with verified GST &amp; delivery addresses.</p>
              </div>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  placeholder="Search customer, GST, city..."
                  value={custSearch}
                  onChange={(e) => setCustSearch(e.target.value)}
                  className="col-span-2 w-full sm:w-52 px-3 py-1.5 text-xs border border-[#dce4f2] rounded-xl focus:border-[#FF5900] focus:ring-2 focus:ring-[#FF5900]/15 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleExportCustomers}
                  className="justify-center px-3 py-1.5 bg-[#ecfdf5] hover:bg-[#059669] text-[#047857] hover:text-white border border-[#a7f3d0] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Export CSV</span>
                </button>
                <label className="justify-center px-3 py-1.5 bg-white hover:bg-[#334155] text-[#334155] hover:text-white border border-[#cbd5e1] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span>Import CSV</span>
                  <input type="file" accept=".csv,text/csv" onChange={handleImportCustomers} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => setShowAddCustModal(true)}
                  className="btn-shine col-span-2 sm:col-span-1 justify-center px-3.5 py-1.5 bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] hover:from-[#ea580c] hover:to-[#c2410c] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>Add Customer</span>
                </button>
              </div>
            </div>

            {(() => {
              const filteredCusts = customers.filter(
                (c) =>
                  custSearch === '' ||
                  c.companyName.toLowerCase().includes(custSearch.toLowerCase()) ||
                  (c.gstNo && c.gstNo.toLowerCase().includes(custSearch.toLowerCase())) ||
                  c.email.toLowerCase().includes(custSearch.toLowerCase()) ||
                  (c.city && c.city.toLowerCase().includes(custSearch.toLowerCase()))
              );
              const custIds = filteredCusts.map((c) => c.id);
              const selIds = selectedCustIds.filter((id) => custIds.includes(id));
              const allSel = custIds.length > 0 && selIds.length === custIds.length;
              return (
                <>
                  {renderBulkBar({
                    total: custIds.length,
                    selectedCount: selIds.length,
                    allSelected: allSel,
                    noun: 'customer',
                    onToggleAll: () => toggleAllIds(setSelectedCustIds, custIds, allSel),
                    onClear: () => setSelectedCustIds([]),
                    onDelete: () =>
                      runBulkDelete({
                        ids: selIds,
                        noun: 'customer',
                        deleteFn: onDeleteCustomer,
                        clear: () => setSelectedCustIds([])
                      })
                  })}
                  <div className="overflow-x-auto border border-[#dce4f2] rounded-xl">
                    <table className="w-full min-w-[760px] text-left text-xs">
                      <thead className="bg-gradient-to-r from-[#f4f7fc] to-[#fff8f3] text-[#334155] font-bold border-b border-[#dce4f2]">
                        <tr>
                          <th className="p-3 w-10 text-center">
                            <input
                              type="checkbox"
                              aria-label="Select all customers"
                              checked={allSel}
                              onChange={() => toggleAllIds(setSelectedCustIds, custIds, allSel)}
                              className="w-4 h-4 accent-[#FF5900] cursor-pointer"
                            />
                          </th>
                          <th className="p-3">Customer ID</th>
                          <th className="p-3">Company Name</th>
                          <th className="p-3">GST Number</th>
                          <th className="p-3">Contact Person</th>
                          <th className="p-3">Email &amp; Phone</th>
                          <th className="p-3">Location</th>
                          <th className="p-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {filteredCusts.map((cust) => {
                          const editing = editingCustId === cust.id;
                          const checked = selectedCustIds.includes(cust.id);
                          return (
                            <tr key={cust.id} className={checked ? 'bg-[#fff5ef]' : 'hover:bg-slate-50'}>
                              <td className="p-3 text-center">
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${cust.companyName}`}
                                  checked={checked}
                                  onChange={() => toggleId(setSelectedCustIds, cust.id)}
                                  className="w-4 h-4 accent-[#FF5900] cursor-pointer"
                                />
                              </td>
                              <td className="p-3 font-mono font-bold text-[#C9252C]">{cust.id}</td>
                          <td className="p-3 font-bold text-slate-900">
                            {editing ? (
                              <input
                                type="text"
                                value={editCustForm.companyName}
                                onChange={(e) => setEditCustForm({ ...editCustForm, companyName: e.target.value })}
                                className="w-full px-2 py-1 border border-blue-500 rounded text-xs font-bold"
                              />
                            ) : (
                              cust.companyName
                            )}
                          </td>
                          <td className="p-3 font-mono">
                            {editing ? (
                              <input
                                type="text"
                                value={editCustForm.gstNo}
                                onChange={(e) => setEditCustForm({ ...editCustForm, gstNo: e.target.value })}
                                className="w-full px-2 py-1 border border-blue-500 rounded text-xs font-mono"
                              />
                            ) : (
                              cust.gstNo || 'Not Provided'
                            )}
                          </td>
                          <td className="p-3">
                            {editing ? (
                              <input
                                type="text"
                                value={editCustForm.contactPerson}
                                onChange={(e) => setEditCustForm({ ...editCustForm, contactPerson: e.target.value })}
                                className="w-full px-2 py-1 border border-blue-500 rounded text-xs"
                              />
                            ) : (
                              cust.contactPerson || cust.contactName
                            )}
                          </td>
                          <td className="p-3 text-slate-600">
                            {editing ? (
                              <div className="space-y-1">
                                <input
                                  type="email"
                                  value={editCustForm.email}
                                  onChange={(e) => setEditCustForm({ ...editCustForm, email: e.target.value })}
                                  className="w-full px-1 py-0.5 border border-blue-500 rounded text-xs"
                                />
                                <input
                                  type="text"
                                  value={editCustForm.contactNumber}
                                  onChange={(e) => setEditCustForm({ ...editCustForm, contactNumber: e.target.value })}
                                  className="w-full px-1 py-0.5 border border-blue-500 rounded text-xs"
                                />
                              </div>
                            ) : (
                              <div>
                                <div>{cust.email}</div>
                                <div className="text-[11px] text-slate-500">{cust.contactNumber || cust.phone}</div>
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-slate-600">
                            {editing ? (
                              <input
                                type="text"
                                value={editCustForm.city}
                                onChange={(e) => setEditCustForm({ ...editCustForm, city: e.target.value })}
                                className="w-full px-2 py-1 border border-blue-500 rounded text-xs"
                              />
                            ) : (
                              `${cust.city || ''}${cust.city && cust.state ? ', ' : ''}${cust.state || ''}`
                            )}
                          </td>
                          <td className="p-3 text-center">
                            {editing ? (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateCustomer?.(cust.id, editCustForm);
                                    setEditingCustId(null);
                                  }}
                                  className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCustId(null)}
                                  className="p-1 bg-gray-300 text-slate-700 rounded hover:bg-gray-400 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCustId(cust.id);
                                    setEditCustForm({ ...cust });
                                  }}
                                  className="text-blue-600 hover:text-blue-800 p-1 cursor-pointer"
                                  title="Edit Customer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm(`Delete customer "${cust.companyName}" (${cust.id})?`)) {
                                      onDeleteCustomer?.(cust.id);
                                    }
                                  }}
                                  className="text-red-600 hover:text-red-800 p-1 cursor-pointer"
                                  title="Delete Customer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                      </tbody>
                    </table>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {activeTab === 'company' && (
          <div className="ecom-section bg-white border-[#dce4f2] p-4 sm:p-6 space-y-4 sm:space-y-5">
            <div>
              <h3 className="text-base font-bold text-[#0f172a]">Storefront Company &amp; Contact Settings</h3>
              <p className="text-xs text-[#64748b]">
                Updating these details immediately updates the Header, Footer, and RFQ PDFs across the website.
              </p>
            </div>
            {companySaved && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Company contact details updated and saved successfully!</span>
              </div>
            )}
            <form onSubmit={handleSaveCompany} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Primary Sales Phone (+91)</label>
                  <input
                    type="text"
                    value={companyForm.phone1}
                    onChange={(e) => setCompanyForm({ ...companyForm, phone1: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Secondary Support Phone (+91)</label>
                  <input
                    type="text"
                    value={companyForm.phone2}
                    onChange={(e) => setCompanyForm({ ...companyForm, phone2: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Official Sales Email</label>
                  <input
                    type="email"
                    value={companyForm.email1}
                    onChange={(e) => setCompanyForm({ ...companyForm, email1: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">General Inquiries Email</label>
                  <input
                    type="email"
                    value={companyForm.email2}
                    onChange={(e) => setCompanyForm({ ...companyForm, email2: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-bold"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Office &amp; Warehouse Address</label>
                  <input
                    type="text"
                    value={companyForm.address}
                    onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Working Hours (Mon - Fri)</label>
                  <input
                    type="text"
                    value={companyForm.hoursMonFri}
                    onChange={(e) => setCompanyForm({ ...companyForm, hoursMonFri: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Working Hours (Sat)</label>
                  <input
                    type="text"
                    value={companyForm.hoursSat}
                    onChange={(e) => setCompanyForm({ ...companyForm, hoursSat: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Registered GSTIN Number</label>
                  <input
                    type="text"
                    value={companyForm.gstin}
                    onChange={(e) => setCompanyForm({ ...companyForm, gstin: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono font-bold"
                  />
                </div>
              </div>
              <div className="pt-2">
                <button
                  type="submit"
                  className="btn-shine w-full sm:w-auto justify-center px-5 py-2.5 bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] hover:from-[#ea580c] hover:to-[#c2410c] text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs transition-all"
                >
                  <Save className="w-4 h-4" />
                  <span>Save &amp; Update Storefront</span>
                </button>
              </div>
            </form>

            <div className="pt-5 border-t border-[#e8eef7] space-y-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#FF5900]" />
                <div>
                  <h4 className="text-sm font-bold text-[#0f172a]">Change My Admin Password</h4>
                  <p className="text-xs text-[#64748b]">Replace the starter password with your own private password (minimum 8 characters).</p>
                </div>
              </div>
              {pwdChangeMsg.text && (
                <div
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold border ${
                    pwdChangeMsg.type === 'error'
                      ? 'bg-[#fff1f2] border-[#fecdd3] text-[#be123c]'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  {pwdChangeMsg.text}
                </div>
              )}
              <form onSubmit={handleChangeOwnPassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="font-bold text-[#334155] block mb-1">Current Password *</label>
                  <input
                    type="password"
                    required
                    value={pwdChange.currentPassword}
                    onChange={(e) => setPwdChange({ ...pwdChange, currentPassword: e.target.value })}
                    className="w-full px-3 py-2 border border-[#dce4f2] rounded-xl focus:border-[#FF5900] focus:ring-2 focus:ring-[#FF5900]/15 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#334155] block mb-1">New Password (min 8) *</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={pwdChange.newPassword}
                    onChange={(e) => setPwdChange({ ...pwdChange, newPassword: e.target.value })}
                    className="w-full px-3 py-2 border border-[#dce4f2] rounded-xl focus:border-[#FF5900] focus:ring-2 focus:ring-[#FF5900]/15 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#334155] block mb-1">Confirm New Password *</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={pwdChange.confirmPassword}
                    onChange={(e) => setPwdChange({ ...pwdChange, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 border border-[#dce4f2] rounded-xl focus:border-[#FF5900] focus:ring-2 focus:ring-[#FF5900]/15 focus:outline-hidden"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={pwdChangeSaving}
                    className="btn-shine w-full sm:w-auto justify-center px-5 py-2.5 bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] hover:from-[#ea580c] hover:to-[#c2410c] text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>{pwdChangeSaving ? 'Updating Password...' : 'Update My Password'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {showAddProdModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-red-600" />
                <h3 className="text-base font-black text-slate-900">Add New Product to Live Catalog</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddProdModal(false)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Make / Brand *</label>
                  <select
                    value={newProdForm.make}
                    onChange={(e) => setNewProdForm({ ...newProdForm, make: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg font-bold"
                  >
                    <option value="Lapp">Lapp</option>
                    <option value="Eaton">Eaton</option>
                    <option value="Partex">Partex</option>
                    <option value="Mennekes">Mennekes</option>
                    <option value="Allied Products">Allied Products</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Part Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1119153, DILM32, MEN-1385"
                    value={newProdForm.partNo}
                    onChange={(e) => setNewProdForm({ ...newProdForm, partNo: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Make Group / Category *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Power and control cables"
                    value={newProdForm.makeGroup}
                    onChange={(e) => setNewProdForm({ ...newProdForm, makeGroup: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Product Subgroup / Series</label>
                  <input
                    type="text"
                    placeholder="e.g. ÖLFLEX® CLASSIC 110"
                    value={newProdForm.productGroup}
                    onChange={(e) => setNewProdForm({ ...newProdForm, productGroup: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Product Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ÖLFLEX® CLASSIC 110 3G 1.5"
                    value={newProdForm.title}
                    onChange={(e) => setNewProdForm({ ...newProdForm, title: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg font-bold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Subtitle / Short Description</label>
                  <input
                    type="text"
                    placeholder="e.g. Flexible unshielded PVC control cable"
                    value={newProdForm.subtitle}
                    onChange={(e) => setNewProdForm({ ...newProdForm, subtitle: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">List Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newProdForm.listPrice}
                    onChange={(e) => setNewProdForm({ ...newProdForm, listPrice: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">OEM Discount (%) *</label>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    required
                    value={newProdForm.discount}
                    onChange={(e) => setNewProdForm({ ...newProdForm, discount: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg font-bold text-red-600"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Minimum Order Qty (MOQ)</label>
                  <input
                    type="number"
                    min="1"
                    value={newProdForm.moq}
                    onChange={(e) => setNewProdForm({ ...newProdForm, moq: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Stock Status</label>
                  <select
                    value={newProdForm.stockStatus}
                    onChange={(e) => setNewProdForm({ ...newProdForm, stockStatus: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg font-bold"
                  >
                    <option value="Ex-Stock">Ex-Stock</option>
                    <option value="2-3 weeks">2-3 weeks</option>
                    <option value="8-10 days">8-10 days</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Product Image URL</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newProdForm.image}
                      onChange={(e) => setNewProdForm({ ...newProdForm, image: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs"
                    />
                    <select
                      onChange={(e) => e.target.value && setNewProdForm({ ...newProdForm, image: e.target.value })}
                      className="px-2 py-1.5 border border-gray-300 rounded-lg text-xs bg-gray-50"
                    >
                      <option value="">Presets</option>
                      <option value="/assets/products/lapp_1.png">Lapp Cable 1</option>
                      <option value="/assets/products/lapp_2.png">Lapp Cable 2</option>
                      <option value="/assets/products/lapp_3.png">Lapp Glands</option>
                      <option value="/assets/products/lapp_4.png">Lapp Conduit</option>
                      <option value="/assets/products/lapp_5.png">Lapp Single Core</option>
                      <option value="/assets/products/lapp_6.png">Lapp Building Wire</option>
                      <option value="/assets/products/eaton_1.png">Eaton Contactor</option>
                      <option value="/assets/products/eaton_2.png">Eaton MPCB</option>
                      <option value="/assets/products/partex_1.png">Partex Printer</option>
                      <option value="/assets/products/mennekes_1.png">Mennekes Socket</option>
                      <option value="/assets/products/allied_1.png">Allied Cable</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowAddProdModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-xl font-bold text-slate-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`btn-shine px-5 py-2 rounded-xl font-bold cursor-pointer ${modalBrandTheme.btn}`}
                >
                  Save &amp; Publish Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddCatModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h3 className="text-base font-black text-slate-900">Add Brand Category</h3>
              <button
                type="button"
                onClick={() => setShowAddCatModal(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCategory} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Brand</label>
                <select
                  value={newCatForm.brand}
                  onChange={(e) => setNewCatForm({ ...newCatForm, brand: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg font-bold"
                >
                  <option value="lapp">Lapp</option>
                  <option value="eaton">Eaton</option>
                  <option value="partex">Partex</option>
                  <option value="mennekes">Mennekes</option>
                  <option value="allied">Allied Products</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Solar Photovoltaic Cables"
                  value={newCatForm.name}
                  onChange={(e) => setNewCatForm({ ...newCatForm, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Page Banner Title</label>
                <input
                  type="text"
                  placeholder="e.g. ÖLFLEX® SOLAR Cables"
                  value={newCatForm.title}
                  onChange={(e) => setNewCatForm({ ...newCatForm, title: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Description</label>
                <textarea
                  rows="2"
                  placeholder="Category description..."
                  value={newCatForm.description}
                  onChange={(e) => setNewCatForm({ ...newCatForm, description: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Category Image URL</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="/assets/products/lapp_1.png or https://..."
                    value={newCatForm.image}
                    onChange={(e) => setNewCatForm({ ...newCatForm, image: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                  />
                  {newCatForm.image && (
                    <SmartImage
                      src={newCatForm.image}
                      alt="Preview"
                      className="w-9 h-9 rounded border border-gray-200 object-contain bg-white shrink-0"
                    />
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowAddCatModal(false)}
                  className="px-3.5 py-1.5 border border-gray-300 rounded-lg font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`btn-shine px-4 py-1.5 rounded-xl font-bold cursor-pointer ${modalCatTheme.btn}`}
                >
                  Add Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddCustModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h3 className="text-base font-black text-slate-900">Add B2B Customer Account</h3>
              <button
                type="button"
                onClick={() => setShowAddCustModal(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCustomer} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Company Legal Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Siemens Healthcare Pvt Ltd"
                  value={newCustForm.companyName}
                  onChange={(e) => setNewCustForm({ ...newCustForm, companyName: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={newCustForm.contactPerson}
                    onChange={(e) => setNewCustForm({ ...newCustForm, contactPerson: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={newCustForm.contactNumber}
                    onChange={(e) => setNewCustForm({ ...newCustForm, contactNumber: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    value={newCustForm.email}
                    onChange={(e) => setNewCustForm({ ...newCustForm, email: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">GSTIN Number</label>
                  <input
                    type="text"
                    placeholder="29AABCS1234F1Z5"
                    value={newCustForm.gstNo}
                    onChange={(e) => setNewCustForm({ ...newCustForm, gstNo: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">City</label>
                  <input
                    type="text"
                    value={newCustForm.city}
                    onChange={(e) => setNewCustForm({ ...newCustForm, city: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">State</label>
                  <input
                    type="text"
                    value={newCustForm.state}
                    onChange={(e) => setNewCustForm({ ...newCustForm, state: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowAddCustModal(false)}
                  className="px-3.5 py-1.5 border border-gray-300 rounded-lg font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-shine px-4 py-1.5 bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] hover:from-[#ea580c] hover:to-[#c2410c] text-white rounded-xl font-bold cursor-pointer shadow-xs"
                >
                  Register Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {bulkPreview && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-preview-title"
            className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-gray-200 pb-3">
              <div>
                <h3 id="bulk-preview-title" className="text-base font-black text-slate-900">
                  Review {bulkPreview.mode === 'price' ? 'price updates' : 'product images'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">{bulkPreview.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setBulkPreview(null)}
                disabled={applyingBulk}
                aria-label="Close preview"
                className="p-1 text-gray-400 hover:text-gray-700 rounded-lg disabled:opacity-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-blue-50 border border-blue-100 px-3 py-2.5">
              <p className="text-xs font-bold text-blue-900">
                {bulkPreview.updates.length} product{bulkPreview.updates.length === 1 ? '' : 's'} ready to update
              </p>
              <p className="text-[11px] text-blue-800 mt-0.5">
                {bulkPreview.mode === 'price'
                  ? 'Only the price fields you filled in will change. Blank fields are left as they are.'
                  : 'Images are matched using their filename and resized before upload.'}
              </p>
            </div>

            {bulkPreview.updates.length > 0 ? (
              <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-100">
                {bulkPreview.updates.map(({ product, changes, fileName }) => (
                  <div key={product.id} className="p-3 flex items-center gap-3">
                    {bulkPreview.mode === 'images' && (
                      <img src={changes.image} alt="" className="w-12 h-12 rounded-lg object-cover border border-gray-200 bg-white shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">{product.title}</p>
                      <p className="text-[11px] font-mono text-slate-500">{product.partNo}</p>
                      {fileName && <p className="text-[10px] text-slate-400 truncate">{fileName}</p>}
                      {bulkPreview.mode === 'price' && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                          {Object.entries(changes).map(([k, v]) => {
                            const label = k === 'listPrice' ? 'List price' : k === 'discount' ? 'Discount' : 'Price on request';
                            const valText = k === 'listPrice' ? formatINR(v) : k === 'discount' ? `${v}%` : v ? 'Yes' : 'No';
                            return (
                              <span key={k} className="text-[10px] text-slate-600">
                                <span className="font-semibold">{label}:</span> {valText}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                No valid changes were found. Fix the issues below and upload the file again.
              </p>
            )}

            {bulkPreview.issues.length > 0 && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                <h4 className="text-xs font-bold text-red-900 mb-1">
                  {bulkPreview.issues.length} item{bulkPreview.issues.length === 1 ? '' : 's'} need attention
                </h4>
                <ul className="max-h-28 overflow-y-auto space-y-1 text-[11px] text-red-800">
                  {bulkPreview.issues.slice(0, 15).map((issue, i) => (
                    <li key={`${i}-${issue}`}>{issue}</li>
                  ))}
                  {bulkPreview.issues.length > 15 && (
                    <li>
                      And {bulkPreview.issues.length - 15} more issue{bulkPreview.issues.length - 15 === 1 ? '' : 's'}.
                    </li>
                  )}
                </ul>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1 border-t border-gray-200">
              <button
                type="button"
                onClick={() => setBulkPreview(null)}
                disabled={applyingBulk}
                className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyBulkUpdates}
                disabled={bulkPreview.updates.length === 0 || applyingBulk}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {applyingBulk && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {applyingBulk
                  ? 'Saving updates…'
                  : `Apply ${bulkPreview.updates.length} update${bulkPreview.updates.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
