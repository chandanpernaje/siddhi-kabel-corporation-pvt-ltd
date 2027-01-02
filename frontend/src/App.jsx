import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { MessageCircle, ClipboardList, FileText, ArrowRight } from 'lucide-react';
import { companyInfo as defaultCompanyInfo, initialBrandCategories } from './data/brandCategories';
import { defaultCustomers, defaultAdmins, defaultQuotation } from './data/defaults';
import { masterCatalog, isExcludedProduct } from './data/catalog';
import {
  isApiConfigured,
  fetchAllProducts,
  fetchCategories,
  fetchCompanyInfo,
  upsertProduct,
  updateProductByPartNo,
  bulkUpdateProducts,
  deleteProductByPartNo,
  upsertCategory,
  updateCategoryBySlug,
  deleteCategoryBySlug,
  registerCustomerAccount,
  setCustomerAccountPassword,
  saveQuotationRecord,
  submitQuotationEnquiry,
  updateQuotationRecord,
  submitRfqRecord,
  fetchRfqs,
  updateRfqStatus,
  deleteRfqRecord,
  fetchCurrentSession,
  fetchCustomers,
  deleteCustomerRecord,
  fetchQuotations,
  deleteQuotationRecord,
  fetchAdmins,
  createAdminUser,
  getAuthToken,
  setAuthToken
} from './services/apiClient';
import {
  resolveProductImage,
  doesProductMatchCategory,
  isStaleCategoryImage,
  resolveCategoryImage
} from './utils/productHelpers';
import Header from './components/Header';
import Navbar from './components/Navbar';
import HeroCarousel from './components/HeroCarousel';
import HomePromoCards from './components/HomePromoCards';
import TrustStrip from './components/TrustStrip';
import ShopByCategory from './components/ShopByCategory';
import FeaturedProductsStrip from './components/FeaturedProductsStrip';
import BrandShowcases from './components/BrandShowcases';
import BrandCatalogPage from './components/BrandCatalogPage';
import CatalogListingPage from './components/CatalogListingPage';
import ProductDetailPage from './components/ProductDetailPage';
import QuotationCartPage from './components/QuotationCartPage';
import WishlistPage from './components/WishlistPage';
import RfqPage from './components/RfqPage';
import CustomerAccountPage from './components/CustomerAccountPage';
import AboutPage from './components/AboutPage';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import AIChatWidget from './components/AIChatWidget';
import AdminPortal from './components/AdminPortal';
import SuperAdminPortal from './components/SuperAdminPortal';
import ToastContainer from './components/ToastContainer';

const BRAND_DISPLAY_NAMES = {
  lapp: 'Lapp',
  eaton: 'Eaton',
  partex: 'Partex',
  mennekes: 'Mennekes',
  allied: 'Allied Products'
};

const resolveBrandKeyFromName = (makeName = '') => {
  const lower = makeName.toLowerCase();
  if (lower.includes('lapp')) return 'lapp';
  if (lower.includes('eaton')) return 'eaton';
  if (lower.includes('partex')) return 'partex';
  if (lower.includes('mennekes')) return 'mennekes';
  if (lower.includes('allied')) return 'allied';
  return null;
};

const detectAdminRoute = () => {
  if (typeof window === 'undefined') return null;
  const path = String(window.location.pathname || '').toLowerCase();
  const hash = String(window.location.hash || '').toLowerCase();
  if (/^\/super-?admin(\/|$)/.test(path) || /^#\/?super-?admin\b/.test(hash)) return 'superadmin';
  if (/^\/admin(-login)?(\/|$)/.test(path) || /^#\/?admin(-login)?\b/.test(hash)) return 'admin';
  return null;
};

// Set to true to re-enable the homepage Recently Viewed products strip.
const ENABLE_RECENTLY_VIEWED = false;
// Set to true to re-enable the homepage 3-card utility banner strip (WhatsApp / Bulk RFQ / Active Quotation).
const ENABLE_HOME_UTILITY_STRIP = false;

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [activeBrandCategory, setActiveBrandCategory] = useState(null);
  const [activeBrandSeries, setActiveBrandSeries] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isQuotationCartOpen, setIsQuotationCartOpen] = useState(false);
  const [adminRoute, setAdminRoute] = useState(() => detectAdminRoute());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authInitialView, setAuthInitialView] = useState('register');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [customers, setCustomers] = useState(() => {
    const raw = localStorage.getItem('skc_customers');
    return raw ? JSON.parse(raw) : defaultCustomers;
  });

  const [admins, setAdmins] = useState(() => {
    const raw = localStorage.getItem('skc_admins');
    return raw ? JSON.parse(raw) : defaultAdmins;
  });

  const [currentUser, setCurrentUser] = useState(() => {
    const raw = localStorage.getItem('skc_current_user');
    return raw ? JSON.parse(raw) : defaultCustomers[0];
  });

  const [currentAdmin, setCurrentAdmin] = useState(() => {
    const raw = localStorage.getItem('skc_current_admin');
    return raw ? JSON.parse(raw) : null;
  });

  const [products, setProducts] = useState(() => {
    const raw = localStorage.getItem('skc_products');
    if (raw) {
      try {
        const parsed = JSON.parse(raw).filter((p) => !isExcludedProduct(p));
        const hasEatonV11 = parsed.some((p) => p.id === 'eaton-v11-1');
        const hasLappSpecs = parsed.some((p) => p.partNo === '1119003' && p.od === '5.1 mm');
        if (
          !parsed.some((p) => p.image && p.image.includes('unsplash')) &&
          parsed.length >= masterCatalog.length &&
          hasEatonV11 &&
          hasLappSpecs
        ) {
          return parsed;
        }
      } catch {
        // fallback to bundled catalog
      }
    }
    return masterCatalog;
  });

  const [brandCategories, setBrandCategories] = useState(() => {
    const raw = localStorage.getItem('skc_brand_categories');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        Object.keys(parsed).forEach((bKey) => {
          if (!Array.isArray(parsed[bKey])) return;
          parsed[bKey] = parsed[bKey].map((c) => {
            let nextCat = c;
            if (isStaleCategoryImage(bKey, c.id, c.image)) {
              const { image: _staleImg, ...rest } = c;
              nextCat = rest;
            }
            if (bKey === 'lapp') {
              if (nextCat.id === 'data-communication-systems') return { ...nextCat, name: 'Data & Communication' };
              if (nextCat.id === 'domestic-housing-wire') {
                return { ...nextCat, description: 'ISI-marked, PVC-insulated with up to 1100V voltage with Flame Retardant Low Smoke.' };
              }
              if (nextCat.id === 'power-and-control-cables') return { ...nextCat, productsCount: 24 };
            }
            if (bKey === 'eaton') {
              const canonical = initialBrandCategories.eaton.find((ec) => ec.id === nextCat.id);
              if (canonical) return { ...nextCat, title: canonical.title, description: canonical.description, productsCount: canonical.productsCount };
            }
            return nextCat;
          });
          if (bKey === 'eaton') {
            const existingIds = new Set(parsed[bKey].map((c) => c.id));
            initialBrandCategories.eaton.forEach((ec) => {
              if (!existingIds.has(ec.id)) {
                const insertIdx = Math.min(2, parsed[bKey].length);
                parsed[bKey].splice(insertIdx, 0, ec);
              }
            });
          }
        });
        return parsed;
      } catch {
        // fallback
      }
    }
    return initialBrandCategories;
  });

  const [companyInfo, setCompanyInfo] = useState(() => {
    const raw = localStorage.getItem('skc_company_info');
    return raw ? JSON.parse(raw) : defaultCompanyInfo;
  });

  const [quotationData, setQuotationData] = useState(() => {
    const raw = localStorage.getItem('skc_quotation');
    return raw ? JSON.parse(raw) : defaultQuotation;
  });

  const [quotations, setQuotations] = useState(() => {
    const raw = localStorage.getItem('skc_quotations');
    return raw ? JSON.parse(raw) : [defaultQuotation];
  });

  const [wishlistIds, setWishlistIds] = useState(() => {
    try {
      const raw = localStorage.getItem('skc_wishlist');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewedIds, setRecentlyViewedIds] = useState(() => {
    try {
      const raw = localStorage.getItem('skc_recent');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [rfqs, setRfqs] = useState(() => {
    try {
      const raw = localStorage.getItem('skc_rfqs');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [rfqPrefill, setRfqPrefill] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [submittedSearchQuery, setSubmittedSearchQuery] = useState('');
  const [searchBrandScope, setSearchBrandScope] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((text, type = 'success', actionLabel = '') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, text, type, actionLabel }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const syncAdminRoute = () => {
      setAdminRoute(detectAdminRoute());
    };
    syncAdminRoute();
    window.addEventListener('hashchange', syncAdminRoute);
    window.addEventListener('popstate', syncAdminRoute);
    return () => {
      window.removeEventListener('hashchange', syncAdminRoute);
      window.removeEventListener('popstate', syncAdminRoute);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('skc_customers', JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('skc_admins', JSON.stringify(admins));
  }, [admins]);

  useEffect(() => {
    if (currentUser) localStorage.setItem('skc_current_user', JSON.stringify(currentUser));
    else localStorage.removeItem('skc_current_user');
  }, [currentUser]);

  useEffect(() => {
    if (currentAdmin) localStorage.setItem('skc_current_admin', JSON.stringify(currentAdmin));
    else localStorage.removeItem('skc_current_admin');
  }, [currentAdmin]);

  useEffect(() => {
    try {
      localStorage.setItem('skc_wishlist', JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem('skc_recent', JSON.stringify(recentlyViewedIds));
    } catch {
      // ignore
    }
  }, [recentlyViewedIds]);

  useEffect(() => {
    try {
      localStorage.setItem('skc_rfqs', JSON.stringify(rfqs));
    } catch {
      // ignore
    }
  }, [rfqs]);

  useEffect(() => {
    if (!(isApiConfigured || products.length > 500)) {
      try {
        localStorage.setItem('skc_products', JSON.stringify(products));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [products]);

  useEffect(() => {
    if (!isApiConfigured) return undefined;
    let cancelled = false;

    (async () => {
      try {
        const [fetchedProducts, fetchedCategories, fetchedCompany] = await Promise.all([
          fetchAllProducts(),
          fetchCategories(),
          fetchCompanyInfo()
        ]);
        if (!cancelled && fetchedProducts.length > 0) {
          setProducts(fetchedProducts.filter((p) => !isExcludedProduct(p)));
        }
        if (!cancelled && fetchedCategories && Object.keys(fetchedCategories).length > 0) {
          setBrandCategories((prev) => {
            const next = { ...prev };
            Object.entries(fetchedCategories).forEach(([brandKey, catList]) => {
              if (!Array.isArray(catList) || catList.length === 0) return;
              next[brandKey] = catList.map((cat) => {
                const nextImage =
                  cat.image && !isStaleCategoryImage(brandKey, cat.id, cat.image) ? cat.image : undefined;
                return { ...cat, image: nextImage };
              });
            });
            return next;
          });
        }
        if (!cancelled && fetchedCompany) {
          setCompanyInfo((prev) => ({ ...prev, ...fetchedCompany }));
        }
      } catch (err) {
        console.warn('MongoDB API load failed, using bundled local fallback:', err?.message || err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isApiConfigured || !getAuthToken()) return undefined;
    let cancelled = false;
    (async () => {
      const session = await fetchCurrentSession();
      if (cancelled) return;
      if (!session) {
        setCurrentAdmin(null);
        return;
      }
      if (session.admin) {
        setCurrentAdmin(session.admin);
        try {
          const [custList, qtnList, rfqList] = await Promise.all([fetchCustomers(), fetchQuotations(), fetchRfqs()]);
          if (!cancelled && Array.isArray(custList) && custList.length) setCustomers(custList);
          if (!cancelled && Array.isArray(qtnList) && qtnList.length) setQuotations(qtnList);
          if (!cancelled && Array.isArray(rfqList)) setRfqs(rfqList);
          if (session.admin.role === 'super_admin') {
            const admList = await fetchAdmins();
            if (!cancelled && Array.isArray(admList) && admList.length) setAdmins(admList);
          }
        } catch {
          // keep local state if fetch fails
        }
      } else if (session.user) {
        setCurrentUser(session.user);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem('skc_quotation', JSON.stringify(quotationData));
      } catch {
        // ignore quota errors
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [quotationData]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem('skc_quotations', JSON.stringify(quotations));
      } catch {
        // ignore quota errors
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [quotations]);

  useEffect(() => {
    localStorage.setItem('skc_brand_categories', JSON.stringify(brandCategories));
  }, [brandCategories]);

  useEffect(() => {
    localStorage.setItem('skc_company_info', JSON.stringify(companyInfo));
  }, [companyInfo]);

  const handleRegisterCustomer = async (newCust) => {
    if (isApiConfigured) {
      try {
        const data = await registerCustomerAccount(newCust);
        const saved = data?.customer || newCust;
        setCustomers((prev) => [...prev, saved]);
        setCurrentUser(saved);
        return { ok: true, customer: saved };
      } catch (err) {
        return { ok: false, error: err?.message || 'Could not register account.' };
      }
    }
    setCustomers((prev) => [...prev, newCust]);
    setCurrentUser(newCust);
    return { ok: true, customer: newCust };
  };

  const handleLoginCustomer = (cust) => {
    setCurrentUser(cust);
    showToast(`Signed in as ${cust.companyName}`, 'success');
  };

  const handleLoginAdmin = async (adm) => {
    setCurrentAdmin(adm);
    if (isApiConfigured && getAuthToken()) {
      try {
        const [custList, qtnList, rfqList] = await Promise.all([fetchCustomers(), fetchQuotations(), fetchRfqs()]);
        if (Array.isArray(custList) && custList.length) setCustomers(custList);
        if (Array.isArray(qtnList) && qtnList.length) setQuotations(qtnList);
        if (Array.isArray(rfqList)) setRfqs(rfqList);
        if (adm.role === 'super_admin') {
          const admList = await fetchAdmins();
          if (Array.isArray(admList) && admList.length) setAdmins(admList);
        }
      } catch {
        // ignore transient refresh failure
      }
    }
    if (adm.role === 'super_admin') {
      setAdminRoute('superadmin');
      if (typeof window !== 'undefined' && !/^\/super-?admin/i.test(window.location.pathname)) {
        window.history.pushState({}, '', '/superadmin');
      }
    } else {
      setAdminRoute('admin');
      if (typeof window !== 'undefined' && !/^\/admin/i.test(window.location.pathname)) {
        window.history.pushState({}, '', '/admin');
      }
    }
  };

  const handleLogoutCustomer = () => {
    setAuthToken('');
    setCurrentUser(null);
    showToast('Logged out', 'info');
  };

  const handleLogoutAdmin = () => {
    setAuthToken('');
    setCurrentAdmin(null);
    showToast('Admin signed out', 'info');
  };

  const exitAdminRoute = () => {
    setAdminRoute(null);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
    }
  };

  const handleSetPassword = async (custId, password) => {
    if (isApiConfigured) {
      try {
        const data = await setCustomerAccountPassword({ password });
        const saved = data?.customer;
        setCustomers((prev) => prev.map((c) => (c.id === (saved?.id || custId) ? { ...c, ...saved, hasPassword: true } : c)));
        if (saved) setCurrentUser(saved);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err?.message || 'Could not set password.' };
      }
    }
    setCustomers((prev) => prev.map((c) => (c.id === custId ? { ...c, hasPassword: true } : c)));
    return { ok: true };
  };

  const handleAddAdmin = async (adm) => {
    if (isApiConfigured) {
      try {
        const created = await createAdminUser(adm);
        setAdmins((prev) => [...prev, created]);
        showToast(`Staff account ${created.email} saved to MongoDB`, 'success');
        return;
      } catch (err) {
        showToast(err?.message || 'Failed to create staff user in MongoDB', 'error');
        return;
      }
    }
    setAdmins((prev) => [...prev, adm]);
  };

  const handleAddProduct = async (prod) => {
    setProducts((prev) => [prod, ...prev]);
    if (isApiConfigured) {
      const saved = await upsertProduct(prod);
      setProducts((prev) => prev.map((p) => (p.partNo === saved.partNo ? saved : p)));
    }
  };

  const handleUpdateProduct = async (prodId, changes) => {
    const existing = products.find((p) => p.id === prodId);
    setProducts((prev) => prev.map((p) => (p.id === prodId ? { ...p, ...changes } : p)));
    if (isApiConfigured && existing?.partNo) {
      const saved = await updateProductByPartNo(existing.partNo, changes);
      setProducts((prev) => prev.map((p) => (p.partNo === saved.partNo ? saved : p)));
    }
  };

  const handleBulkUpdateProducts = async (entries) => {
    if (isApiConfigured) {
      const prepared = entries.map(({ id, changes }) => {
        const target = products.find((p) => p.id === id);
        return { id, partNo: target?.partNo, changes };
      });
      const result = await bulkUpdateProducts(prepared);
      if (result.updatedProducts?.length > 0) {
        const byPart = new Map(result.updatedProducts.map((p) => [p.partNo, p]));
        setProducts((prev) => prev.map((p) => (byPart.has(p.partNo) ? byPart.get(p.partNo) : p)));
      }
      return result;
    }

    const patchMap = new Map(entries.map(({ id, changes }) => [id, changes]));
    setProducts((prev) => prev.map((p) => (patchMap.has(p.id) ? { ...p, ...patchMap.get(p.id) } : p)));
    return {
      updated: entries.length,
      failures: [],
      persisted: false
    };
  };

  const handleDeleteProduct = async (prodId) => {
    const existing = products.find((p) => p.id === prodId);
    setProducts((prev) => prev.filter((p) => p.id !== prodId));
    if (isApiConfigured && existing?.partNo) {
      await deleteProductByPartNo(existing.partNo);
    }
  };

  const handleAddCategory = async (brandKey, newCat) => {
    setBrandCategories((prev) => ({ ...prev, [brandKey]: [...(prev[brandKey] || []), newCat] }));
    if (isApiConfigured) {
      await upsertCategory(brandKey, { ...newCat, image: resolveCategoryImage(brandKey, newCat) });
    }
  };

  const handleUpdateCategory = async (brandKey, catId, changes) => {
    setBrandCategories((prev) => ({
      ...prev,
      [brandKey]: (prev[brandKey] || []).map((c) => (c.id === catId ? { ...c, ...changes } : c))
    }));
    if (isApiConfigured) {
      await updateCategoryBySlug(brandKey, catId, changes);
    }
  };

  const handleDeleteCategory = async (brandKey, catId) => {
    setBrandCategories((prev) => ({
      ...prev,
      [brandKey]: (prev[brandKey] || []).filter((c) => c.id !== catId)
    }));
    if (isApiConfigured) {
      await deleteCategoryBySlug(brandKey, catId);
    }
  };

  const handleAddCustomer = (cust) => setCustomers((prev) => [...prev, cust]);
  const handleUpdateCustomer = (custId, changes) =>
    setCustomers((prev) => prev.map((c) => (c.id === custId ? { ...c, ...changes } : c)));
  const handleDeleteCustomer = (custId) => {
    setCustomers((prev) => prev.filter((c) => c.id !== custId));
    if (isApiConfigured) {
      deleteCustomerRecord(custId).catch((err) => showToast(err?.message || 'Failed to delete customer', 'error'));
    }
  };

  const handleAddQuotation = (q) => {
    setQuotations((prev) => [q, ...prev]);
    if (isApiConfigured) {
      saveQuotationRecord(q).catch(() => {});
    }
  };
  const handleSaveSentQuotation = (q) => {
    setQuotations((prev) =>
      prev.some((x) => x.quotationNo === q.quotationNo)
        ? prev.map((x) => (x.quotationNo === q.quotationNo ? { ...x, ...q } : x))
        : [q, ...prev]
    );
    if (isApiConfigured) {
      submitQuotationEnquiry(q)
        .then((saved) => {
          if (saved?.quotationNo) {
            setQuotations((prev) => prev.map((x) => (x.quotationNo === q.quotationNo ? saved : x)));
          }
          if (!q.updateExisting) {
            showToast(`Quotation ${saved?.quotationNo || q.quotationNo} saved to Admin Dashboard`, 'success');
          }
        })
        .catch((err) => showToast(err?.message || 'Failed to save quotation to dashboard', 'error'));
    } else if (!q.updateExisting) {
      showToast(`Quotation ${q.quotationNo} saved`, 'success');
    }
  };
  const handleUpdateQuotationStatus = (qNo, status) => {
    setQuotationData((prev) => (prev.quotationNo === qNo ? { ...prev, status } : prev));
    setQuotations((prev) => prev.map((q) => (q.quotationNo === qNo ? { ...q, status } : q)));
    if (isApiConfigured) {
      updateQuotationRecord(qNo, { status }).catch(() => {});
    }
  };
  const handleDeleteQuotation = (qNo) => {
    setQuotations((prev) => prev.filter((q) => q.quotationNo !== qNo));
    if (isApiConfigured) {
      deleteQuotationRecord(qNo).catch((err) => showToast(err?.message || 'Failed to delete quotation', 'error'));
    }
  };
  const latestStateRef = useRef({ currentUser, quotationData, brandCategories });
  latestStateRef.current = { currentUser, quotationData, brandCategories };

  const handleUpdateQuotation = useCallback((updatedQuote) => {
    setQuotationData(updatedQuote);
    setQuotations((prev) =>
      prev.some((q) => q.quotationNo === updatedQuote.quotationNo)
        ? prev.map((q) => (q.quotationNo === updatedQuote.quotationNo ? updatedQuote : q))
        : [updatedQuote, ...prev]
    );
  }, []);
  const handleUpdateCompanyInfo = useCallback((changes) => setCompanyInfo((prev) => ({ ...prev, ...changes })), []);

  const handleAddToCart = useCallback((item, explicitQty) => {
    const { currentUser: user, quotationData: quote } = latestStateRef.current;
    if (!user) {
      setAuthInitialView('register');
      setIsAuthModalOpen(true);
      showToast('Please register or sign in to add items to your quotation.', 'info');
      return;
    }
    const qty = explicitQty || item.quantity || item.moq || 100;
    const discountPct = item.discount ?? 0;
    const price = item.listPrice;
    const existingIdx = quote.items.findIndex((x) => x.partNo === item.partNo);
    const nextItems = [...quote.items];
    if (existingIdx >= 0) {
      nextItems[existingIdx] = { ...nextItems[existingIdx], req: nextItems[existingIdx].req + qty };
    } else {
      nextItems.push({
        slNo: quote.items.length + 1,
        partNo: item.partNo,
        image: resolveProductImage(item),
        description: item.catalogTitle || item.title,
        moq: item.moq || 1,
        req: qty,
        price,
        discountPct,
        stockStatus: item.stockStatus || 'Ex-Stock',
        isAir: false,
        airPerUnit: 0,
        airFreightAmt: 0,
        airLeadTime: 'By air 3-4 week'
      });
    }
    handleUpdateQuotation({ ...quote, items: nextItems });
    showToast(`Added ${item.partNo} (${qty} ${item.uom || 'M'}) to Quotation`, 'success', 'Open Quotation');
  }, [handleUpdateQuotation, showToast]);

  const handleBuyNow = useCallback((item) => {
    handleAddToCart(item, item.quantity);
    if (latestStateRef.current.currentUser) {
      setIsQuotationCartOpen(true);
    }
  }, [handleAddToCart]);

  const handleToggleWishlist = useCallback((item) => {
    const key = item?.partNo || item?.id;
    if (!key) return;
    setWishlistIds((prev) => {
      if (prev.includes(key)) {
        showToast(`Removed ${key} from Wishlist`, 'info');
        return prev.filter((x) => x !== key);
      }
      showToast(`Saved ${key} to Wishlist`, 'success');
      return [key, ...prev];
    });
  }, [showToast]);

  const handleSubmitRfq = useCallback((payload) => {
    const refNo = `SKC-ENQ-${Math.floor(100000 + Math.random() * 900000)}`;
    const rec = {
      ...payload,
      id: refNo,
      rfqNo: refNo,
      status: payload.status || 'New',
      createdAt: new Date().toISOString()
    };
    setRfqs((prev) => [rec, ...prev]);
    if (isApiConfigured) {
      submitRfqRecord({
        rfqNo: rec.rfqNo,
        source: payload.source || 'Bulk RFQ',
        companyName: payload.companyName || payload.company || '',
        contactName: payload.contactName || payload.name || '',
        contact: payload.contact || '',
        email: payload.email || '',
        phone: payload.phone || '',
        brand: payload.brand || '',
        quotationNo: payload.quotationNo || '',
        grandTotal: Number(payload.grandTotal || 0),
        notes: payload.notes || payload.message || '',
        items: Array.isArray(payload.items) ? payload.items : [],
        status: rec.status
      }).catch((err) => console.warn('MongoDB enquiry sync skipped:', err?.message || err));
    }
    showToast(`${payload.source ? 'Enquiry' : 'Bulk RFQ'} ${rec.rfqNo} saved to dashboard`, 'success');
    return rec;
  }, [showToast]);

  const handleUpdateEnquiryStatus = useCallback((rfqNo, status) => {
    setRfqs((prev) => prev.map((r) => ((r.rfqNo || r.id) === rfqNo ? { ...r, status } : r)));
    if (isApiConfigured) {
      updateRfqStatus(rfqNo, status).catch((err) => showToast(err?.message || 'Failed to update enquiry status', 'error'));
    }
  }, [showToast]);

  const handleDeleteEnquiry = useCallback((rfqNo) => {
    setRfqs((prev) => prev.filter((r) => (r.rfqNo || r.id) !== rfqNo));
    if (isApiConfigured) {
      deleteRfqRecord(rfqNo).catch((err) => showToast(err?.message || 'Failed to delete enquiry', 'error'));
    }
  }, [showToast]);

  const handleSelectTab = useCallback((tabId) => {
    setActiveTab(tabId);
    setActiveBrandCategory(null);
    setActiveBrandSeries(null);
    setSelectedProduct(null);
    setIsQuotationCartOpen(false);
    if (tabId === 'catalogue') {
      setSubmittedSearchQuery('');
      setSearchBrandScope('all');
    }
    window.scrollTo(0, 0);
  }, []);

  const handleSelectCategory = useCallback((brandId, catIdOrName, seriesName = null) => {
    const cats = latestStateRef.current.brandCategories?.[brandId] || [];
    const matchedCat =
      cats.find((c) => c.id === catIdOrName) ||
      cats.find((c) => c.name?.toLowerCase() === String(catIdOrName || '').toLowerCase());
    setActiveTab(brandId);
    setActiveBrandCategory(matchedCat?.id || catIdOrName || null);
    setActiveBrandSeries(seriesName || null);
    setSelectedProduct(null);
    setIsQuotationCartOpen(false);
    window.scrollTo(0, 0);
  }, []);

  const handleSelectProduct = useCallback((prod) => {
    setSelectedProduct(prod);
    setIsQuotationCartOpen(false);
    if (prod?.partNo || prod?.id) {
      const key = prod.partNo || prod.id;
      setRecentlyViewedIds((prev) => [key, ...prev.filter((k) => k !== key)].slice(0, 12));
    }
    window.scrollTo(0, 0);
  }, []);

  const handleSubmitSearch = useCallback((query, brandScope = 'all') => {
    setSubmittedSearchQuery(query || '');
    setSearchBrandScope(brandScope || 'all');
    setActiveTab('catalogue');
    setSelectedProduct(null);
    setIsQuotationCartOpen(false);
    window.scrollTo(0, 0);
  }, []);

  const handleOpenRfq = useCallback((prefillData = null) => {
    setRfqPrefill(prefillData);
    setActiveTab('rfq');
    setSelectedProduct(null);
    setIsQuotationCartOpen(false);
    window.scrollTo(0, 0);
  }, []);

  const handleOpenCatalogue = useCallback(() => handleSelectTab('catalogue'), [handleSelectTab]);
  const handleOpenHome = useCallback(() => handleSelectTab('home'), [handleSelectTab]);
  const handleOpenCart = useCallback(() => setIsQuotationCartOpen(true), []);
  const handleOpenDashboard = useCallback(() => {
    if (latestStateRef.current.currentUser) {
      handleSelectTab('account');
    } else {
      setAuthInitialView('login');
      setIsAuthModalOpen(true);
    }
  }, [handleSelectTab]);

  const isPoppingRef = useRef(false);
  const didMountRef = useRef(false);
  const productsRef = useRef(products);
  productsRef.current = products;

  useEffect(() => {
    const onPopState = (e) => {
      const state = e.state || {
        activeTab: 'home',
        activeBrandCategory: null,
        selectedProductId: null,
        isQuotationCartOpen: false,
        submittedSearchQuery: ''
      };
      isPoppingRef.current = true;
      setIsQuotationCartOpen(Boolean(state.isQuotationCartOpen));
      setSelectedProduct((state.selectedProductId && productsRef.current.find((p) => p.id === state.selectedProductId)) || null);
      setActiveBrandCategory(state.activeBrandCategory || null);
      setSubmittedSearchQuery(state.submittedSearchQuery || '');
      setActiveTab(state.activeTab || 'home');
      window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const navState = {
      activeTab,
      activeBrandCategory,
      selectedProductId: selectedProduct?.id || null,
      isQuotationCartOpen,
      submittedSearchQuery
    };
    if (!didMountRef.current) {
      didMountRef.current = true;
      window.history.replaceState(navState, '');
      return;
    }
    if (isPoppingRef.current) {
      isPoppingRef.current = false;
      return;
    }
    const curr = window.history.state;
    if (
      curr &&
      curr.activeTab === navState.activeTab &&
      curr.activeBrandCategory === navState.activeBrandCategory &&
      curr.selectedProductId === navState.selectedProductId &&
      curr.isQuotationCartOpen === navState.isQuotationCartOpen &&
      curr.submittedSearchQuery === navState.submittedSearchQuery
    ) {
      return;
    }
    window.history.pushState(navState, '');
  }, [activeTab, activeBrandCategory, selectedProduct, isQuotationCartOpen, submittedSearchQuery]);

  // Featured & recently viewed real catalog products for Homepage carousels
  const featuredProducts = useMemo(() => {
    const picks = [];
    const seen = new Set();
    const targetQuotas = [
      ['lapp', 4],
      ['eaton', 3],
      ['partex', 4],
      ['mennekes', 4]
    ];
    for (const [bId, quota] of targetQuotas) {
      const bItems = products.filter((p) => resolveBrandKeyFromName(p.make) === bId);
      let added = 0;
      for (const item of bItems) {
        if (!seen.has(item.partNo) && added < quota) {
          seen.add(item.partNo);
          picks.push(item);
          added++;
        }
      }
    }
    return picks;
  }, [products]);

  const productByKey = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      if (p.partNo) map.set(p.partNo, p);
      if (p.id) map.set(p.id, p);
    }
    return map;
  }, [products]);

  const wishlistProducts = useMemo(
    () => wishlistIds.map((id) => productByKey.get(id)).filter(Boolean),
    [wishlistIds, productByKey]
  );

  const recentlyViewedProducts = useMemo(
    () => recentlyViewedIds.map((id) => productByKey.get(id)).filter(Boolean),
    [recentlyViewedIds, productByKey]
  );

  const cartCount = quotationData.items.length;
  const cartTotal =
    quotationData.items.reduce(
      (acc, item) => acc + Number(item.price || 0) * Math.max(0, Number(item.req ?? 1)),
      0
    ) * 1.18;

  const primaryPhone = companyInfo?.phones?.[0] || '9886058511';
  const whatsappSupportUrl = `https://wa.me/91${primaryPhone}?text=${encodeURIComponent(
    'Hello Siddhi Kabel, I need assistance selecting industrial cables / switchgear.'
  )}`;

  if (adminRoute === 'superadmin') {
    return (
      <>
        <SuperAdminPortal
          superAdminUser={currentAdmin?.role === 'super_admin' ? currentAdmin : null}
          onLoginAdmin={handleLoginAdmin}
          admins={admins}
          onAddAdmin={handleAddAdmin}
          customers={customers}
          products={products}
          quotations={quotations}
          onClose={exitAdminRoute}
          onLogout={handleLogoutAdmin}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} onOpenQuotation={() => {}} />
      </>
    );
  }

  if (adminRoute === 'admin') {
    return (
      <>
        <AdminPortal
          adminUser={currentAdmin}
          onLoginAdmin={handleLoginAdmin}
          admins={admins}
          products={products}
          onAddProduct={handleAddProduct}
          onUpdateProduct={handleUpdateProduct}
          onBulkUpdateProducts={handleBulkUpdateProducts}
          onDeleteProduct={handleDeleteProduct}
          categories={brandCategories}
          onAddCategory={handleAddCategory}
          onUpdateCategory={handleUpdateCategory}
          onDeleteCategory={handleDeleteCategory}
          customers={customers}
          onAddCustomer={handleAddCustomer}
          onUpdateCustomer={handleUpdateCustomer}
          onDeleteCustomer={handleDeleteCustomer}
          quotations={quotations}
          onAddQuotation={handleAddQuotation}
          onUpdateQuotationStatus={handleUpdateQuotationStatus}
          onDeleteQuotation={handleDeleteQuotation}
          enquiries={rfqs}
          onUpdateEnquiryStatus={handleUpdateEnquiryStatus}
          onDeleteEnquiry={handleDeleteEnquiry}
          companyInfo={companyInfo}
          onUpdateCompanyInfo={handleUpdateCompanyInfo}
          onClose={exitAdminRoute}
          onLogout={handleLogoutAdmin}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} onOpenQuotation={() => {}} />
      </>
    );
  }

  let mainView;
  if (isQuotationCartOpen) {
    mainView = (
      <QuotationCartPage
        quotationData={quotationData}
        products={products}
        onUpdateQuotation={handleUpdateQuotation}
        onBackToShopping={() => setIsQuotationCartOpen(false)}
        onSelectProduct={handleSelectProduct}
        currentUser={currentUser}
        onOpenAuth={(v) => {
          setAuthInitialView(v);
          setIsAuthModalOpen(true);
        }}
        onNotify={showToast}
        onSaveQuotation={handleSaveSentQuotation}
        companyInfo={companyInfo}
      />
    );
  } else if (selectedProduct) {
    mainView = (
      <ProductDetailPage
        product={selectedProduct}
        products={products}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        onBackToCatalog={() => setSelectedProduct(null)}
        onNavigateHome={() => handleSelectTab('home')}
        onNavigateBrand={(bId) => handleSelectTab(bId)}
        onNavigateCategory={(bId, catName) => handleSelectCategory(bId, catName)}
        onSelectProduct={handleSelectProduct}
        onOpenRfq={handleOpenRfq}
        wishlistIds={wishlistIds}
        onToggleWishlist={handleToggleWishlist}
        onNotify={showToast}
      />
    );
  } else if (activeTab === 'catalogue') {
    mainView = (
      <CatalogListingPage
        products={products}
        initialQuery={submittedSearchQuery}
        initialBrandFilter={searchBrandScope}
        onBackHome={() => handleSelectTab('home')}
        onSelectBrand={(bId) => handleSelectTab(bId)}
        onSelectProduct={handleSelectProduct}
        onAddToCart={handleAddToCart}
        wishlistIds={wishlistIds}
        onToggleWishlist={handleToggleWishlist}
      />
    );
  } else if (['lapp', 'eaton', 'partex', 'mennekes', 'allied'].includes(activeTab)) {
    mainView = (
      <BrandCatalogPage
        brandId={activeTab}
        activeCategory={activeBrandCategory}
        initialSeries={activeBrandSeries}
        onSelectCategory={(catId) => {
          setActiveBrandCategory(catId);
          setActiveBrandSeries(null);
        }}
        onAddToCart={handleAddToCart}
        onSelectProduct={handleSelectProduct}
        wishlistIds={wishlistIds}
        onToggleWishlist={handleToggleWishlist}
        onNotify={showToast}
        products={products}
        brandCategories={brandCategories}
      />
    );
  } else if (activeTab === 'wishlist') {
    mainView = (
      <WishlistPage
        wishlistProducts={wishlistProducts}
        onSelectProduct={handleSelectProduct}
        onAddToCart={handleAddToCart}
        onToggleWishlist={handleToggleWishlist}
        onBrowseCatalog={() => handleSelectTab('catalogue')}
      />
    );
  } else if (activeTab === 'rfq') {
    mainView = (
      <RfqPage
        prefill={rfqPrefill}
        currentUser={currentUser}
        rfqs={rfqs}
        onSubmitRfq={handleSubmitRfq}
        onBackHome={() => handleSelectTab('home')}
        companyInfo={companyInfo}
      />
    );
  } else if (activeTab === 'account') {
    mainView = (
      <CustomerAccountPage
        currentUser={currentUser}
        quotations={quotations}
        rfqs={rfqs}
        wishlistCount={wishlistProducts.length}
        onOpenAuth={(v) => {
          setAuthInitialView(v);
          setIsAuthModalOpen(true);
        }}
        onOpenQuotation={() => setIsQuotationCartOpen(true)}
        onSelectQuotation={(q) => {
          setQuotationData(q);
          setIsQuotationCartOpen(true);
        }}
        onOpenWishlist={() => handleSelectTab('wishlist')}
        onOpenRfq={() => handleOpenRfq()}
      />
    );
  } else if (activeTab === 'about') {
    mainView = <AboutPage />;
  } else {
    mainView = (
      <div className="space-y-2 bg-[#efeff4] pb-4">
        <HeroCarousel
          brandCategories={brandCategories}
          products={products}
          onExploreBrand={handleSelectTab}
          onSelectCategory={handleSelectCategory}
          onOpenQuote={handleOpenCart}
        />

        <HomePromoCards
          onExplore={handleOpenCatalogue}
          onBuyNow={handleOpenRfq}
          onOpenDashboard={handleOpenDashboard}
        />

        {/* Three-Column Siddhi Kabel B2B Utility Banner Strip (disabled) */}
        {ENABLE_HOME_UTILITY_STRIP && (
          <div className="max-w-[1440px] mx-auto w-full px-3 md:px-5 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <a
                href={whatsappSupportUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ '--fx-delay': '40ms' }}
                className="fx-mount-left ecom-card card-sheen bg-gradient-to-br from-[#effdf2] via-[#fafffb] to-[#e5f9ea] border-[#c4eccb] border-t-[3px] border-t-[#16a34a] px-4 py-3.5 flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-11 h-11 rounded-full bg-white group-hover:bg-[#16a34a] border border-[#bde8c5] group-hover:border-[#16a34a] ring-4 ring-white/75 text-[#0a7205] group-hover:text-white flex items-center justify-center shrink-0 shadow-2xs transition-all duration-200 group-hover:scale-110 group-hover:-rotate-6">
                    <MessageCircle className="w-5 h-5" />
                    <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16a34a] opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#16a34a] border border-white" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="font-heading text-[13.5px] font-bold text-[#1e293b] group-hover:text-[#0a7205] transition-colors truncate">
                      WhatsApp Technical Support
                    </div>
                    <div className="text-[11.5px] text-[#475569] truncate">
                      Live engineer desk · +91 {primaryPhone}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#64748b] group-hover:text-[#0a7205] group-hover:translate-x-1 transition-all duration-200 shrink-0" />
              </a>

              <button
                type="button"
                onClick={() => handleOpenRfq()}
                style={{ '--fx-delay': '140ms' }}
                className="fx-mount-up ecom-card card-sheen bg-gradient-to-br from-[#fff3f4] via-[#fffafa] to-[#ffe6e8] border-[#f6c8ce] border-t-[3px] border-t-[#d9232d] px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-white group-hover:bg-[#d9232d] border border-[#f5c2c7] group-hover:border-[#d9232d] ring-4 ring-white/75 text-[#d9232d] group-hover:text-white flex items-center justify-center shrink-0 shadow-2xs transition-all duration-200 group-hover:scale-110 group-hover:-rotate-6">
                    <ClipboardList className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-heading text-[13.5px] font-bold text-[#1e293b] group-hover:text-[#d9232d] transition-colors truncate">
                      Submit Bulk Project BOM (RFQ)
                    </div>
                    <div className="text-[11.5px] text-[#475569] truncate">
                      Drum lengths, panel schedules &amp; trade quotes
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#64748b] group-hover:text-[#d9232d] group-hover:translate-x-1 transition-all duration-200 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setIsQuotationCartOpen(true)}
                style={{ '--fx-delay': '240ms' }}
                className="fx-mount-right ecom-card card-sheen bg-gradient-to-br from-[#eff6ff] via-[#f9fcff] to-[#e3efff] border-[#c4defa] border-t-[3px] border-t-[#086ac9] px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-11 h-11 rounded-full bg-white group-hover:bg-[#086ac9] border border-[#bcd8f8] group-hover:border-[#086ac9] ring-4 ring-white/75 text-[#086ac9] group-hover:text-white flex items-center justify-center shrink-0 shadow-2xs transition-all duration-200 group-hover:scale-110 group-hover:-rotate-6">
                    <FileText className="w-5 h-5" />
                    {cartCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#086ac9] opacity-75" />
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#086ac9] border border-white" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-heading text-[13.5px] font-bold text-[#1e293b] group-hover:text-[#086ac9] transition-colors truncate">
                      Active Quotation ({cartCount} Items)
                    </div>
                    <div className="text-[11.5px] text-[#475569] truncate">
                      Review prices, save revisions &amp; print GST quote
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#64748b] group-hover:text-[#086ac9] group-hover:translate-x-1 transition-all duration-200 shrink-0" />
              </button>
            </div>
          </div>
        )}

        <ShopByCategory
          onSelectBrand={handleSelectTab}
          onSelectCategory={handleSelectCategory}
          onViewAllProducts={handleOpenCatalogue}
        />

        <FeaturedProductsStrip
          title="FAST-MOVING ELECTRICALS"
          subtitle="Genuine cables, switchgear, wire markers & industrial connectors across all 4 authorized brands"
          products={featuredProducts}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          onSelectProduct={handleSelectProduct}
          onAddToCart={handleAddToCart}
          onViewAll={handleOpenCatalogue}
          viewAllLabel="VIEW ALL"
        />

        {ENABLE_RECENTLY_VIEWED && recentlyViewedProducts.length > 0 && (
          <FeaturedProductsStrip
            title="RECENTLY VIEWED"
            subtitle="Continue comparing technical specifications and adding to your active quotation"
            products={recentlyViewedProducts}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
          />
        )}

        <BrandShowcases
          products={products}
          brandCategories={brandCategories}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          onSelectProduct={handleSelectProduct}
          onAddToCart={handleAddToCart}
          onSelectBrand={handleSelectTab}
          onSelectCategory={handleSelectCategory}
        />

        <TrustStrip />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[linear-gradient(180deg,#f1f5fb_0%,#f8f2f5_48%,#f0f6fb_100%)]">
      <Header
        cartCount={cartCount}
        cartTotal={cartTotal}
        wishlistCount={wishlistProducts.length}
        onOpenCart={() => setIsQuotationCartOpen(true)}
        onOpenWishlist={() => handleSelectTab('wishlist')}
        onOpenRfq={() => handleOpenRfq()}
        onOpenAccount={() => handleSelectTab('account')}
        onOpenAuth={(v) => {
          setAuthInitialView(v || 'register');
          setIsAuthModalOpen(true);
        }}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogoutCustomer}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onSubmitSearch={handleSubmitSearch}
        selectedCategory={selectedCategory}
        setSelectedCategory={(cat) => {
          setSelectedCategory(cat);
          if (['lapp', 'eaton', 'partex', 'mennekes', 'allied'].includes(cat)) handleSelectTab(cat);
          else if (cat === 'home') handleSelectTab('home');
        }}
        onSelectBrandCategory={(bId, catId) => handleSelectCategory(bId, catId)}
        onSelectProduct={handleSelectProduct}
        products={products}
        brandCategories={brandCategories}
        companyInfo={companyInfo}
      />
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onSelectCategory={(b, catId, seriesName) => handleSelectCategory(b, catId, seriesName)}
        brandCategories={brandCategories}
        products={products}
        currentUser={currentUser}
        cartCount={cartCount}
        wishlistCount={wishlistProducts.length}
        mobileMenuOpen={mobileMenuOpen}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
        onOpenCart={() => setIsQuotationCartOpen(true)}
        onOpenWishlist={() => handleSelectTab('wishlist')}
        onOpenAuth={(v) => {
          setAuthInitialView(v || 'register');
          setIsAuthModalOpen(true);
        }}
        companyInfo={companyInfo}
      />
      <div
        key={
          isQuotationCartOpen
            ? 'quotation'
            : selectedProduct
              ? `product-${selectedProduct.id}`
              : `${activeTab}-${activeBrandCategory || 'all'}`
        }
        className="flex-1 fx-page-enter"
      >
        {mainView}
      </div>
      <Footer
        onSelectBrand={handleSelectTab}
        onSelectCategory={handleSelectCategory}
        onSubmitEnquiry={handleSubmitRfq}
        companyInfo={companyInfo}
      />
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialView={authInitialView}
        customers={customers}
        onRegisterCustomer={handleRegisterCustomer}
        onLoginCustomer={handleLoginCustomer}
        onSetPassword={handleSetPassword}
      />
      <AIChatWidget
        products={products}
        onSelectProduct={handleSelectProduct}
        onAddToCart={handleAddToCart}
        whatsappUrl={whatsappSupportUrl}
      />
      <ToastContainer
        toasts={toasts}
        onDismiss={dismissToast}
        onOpenQuotation={() => setIsQuotationCartOpen(true)}
      />
    </div>
  );
}
