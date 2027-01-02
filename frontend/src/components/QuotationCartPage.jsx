import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Download,
  Printer,
  Send,
  RefreshCw,
  Search,
  Trash2,
  X,
  MessageCircle,
  Mail,
  Plus,
  History,
  FileText,
  RotateCcw,
  Building2,
  CheckCircle2
} from 'lucide-react';
import { companyInfo as defaultCompanyInfo } from '../data/brandCategories';
import { formatINR } from '../utils/formatters';
import {
  resolveProductImage,
  matchesEnhancedQuery,
  scoreProductSearch
} from '../utils/productHelpers';
import { downloadQuotationXlsx } from '../utils/exportQuotationXlsx';
import SmartImage from './SmartImage';

function normalizeKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

export default function QuotationCartPage({
  quotationData,
  products = [],
  onUpdateQuotation,
  onBackToShopping,
  onSelectProduct,
  currentUser,
  onOpenAuth,
  onNotify,
  onSaveQuotation,
  companyInfo = defaultCompanyInfo
}) {
  const [quote, setQuote] = useState(quotationData);
  const [rechecking, setRechecking] = useState(false);
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [showRevisionsModal, setShowRevisionsModal] = useState(false);
  const [replaceIndex, setReplaceIndex] = useState(null);
  const [replaceQuery, setReplaceQuery] = useState('');
  const [replaceQty, setReplaceQty] = useState('1');
  const [bannerMsg, setBannerMsg] = useState('');
  const [activeSavedQNo, setActiveSavedQNo] = useState('');
  const [enquirySubmitted, setEnquirySubmitted] = useState(false);
  const [quickAddQuery, setQuickAddQuery] = useState('');
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  useEffect(() => {
    setQuote(quotationData);
  }, [quotationData]);

  const productByPartNo = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      if (p.partNo) map.set(normalizeKey(p.partNo), p);
    }
    return map;
  }, [products]);

  const quickAddMatches = useMemo(() => {
    const q = quickAddQuery.trim();
    if (q.length < 2) return [];
    return products
      .filter((p) => matchesEnhancedQuery(p, q))
      .sort((a, b) => scoreProductSearch(b, q) - scoreProductSearch(a, q))
      .slice(0, 8);
  }, [quickAddQuery, products]);

  const replaceMatches = useMemo(() => {
    if (replaceIndex === null) return [];
    const q = replaceQuery.trim();
    if (q.length < 2) {
      return products.slice(0, 8);
    }
    return products
      .filter((p) => matchesEnhancedQuery(p, q))
      .sort((a, b) => scoreProductSearch(b, q) - scoreProductSearch(a, q))
      .slice(0, 10);
  }, [replaceIndex, replaceQuery, products]);

  const commitUpdate = (updated) => {
    setQuote(updated);
    if (onUpdateQuotation) onUpdateQuotation(updated);
  };

  const resolveLineImage = (item) => {
    const prod = item?.partNo ? productByPartNo.get(normalizeKey(item.partNo)) : null;
    if (prod) return resolveProductImage(prod);
    if (item?.image && !String(item.image).includes('unsplash.com')) return item.image;
    return '/assets/products/lapp_1.png';
  };

  const getFullDescription = (item, matchedProd) => {
    const raw = String(item?.description || '').trim();
    if ((!raw || raw.endsWith('...')) && (matchedProd?.catalogTitle || matchedProd?.title)) {
      return matchedProd.catalogTitle || matchedProd.title;
    }
    if (raw === 'ETHERLINE® LAN Cat.6 U/UTP 4x2xAWG24 LS...') {
      return 'ETHERLINE® LAN Cat.6 U/UTP 4x2xAWG24 LSZH';
    }
    return raw;
  };

  const handleQtyChange = (idx, rawVal) => {
    const parsed = rawVal === '' ? 0 : Math.max(0, Number(rawVal));
    const req = Number.isFinite(parsed) ? parsed : 0;
    const items = quote.items.map((item, i) => (i === idx ? { ...item, req } : item));
    commitUpdate({ ...quote, items });
  };

  const handlePriceChange = (idx, rawVal) => {
    const parsed = rawVal === '' ? 0 : Math.max(0, Number(rawVal));
    const price = Number.isFinite(parsed) ? parsed : 0;
    const items = quote.items.map((item, i) => (i === idx ? { ...item, price } : item));
    commitUpdate({ ...quote, items });
  };

  const handleDetailsChange = (idx, details) => {
    const items = quote.items.map((item, i) => (i === idx ? { ...item, details } : item));
    commitUpdate({ ...quote, items });
  };

  const handleDeleteLine = (idx) => {
    const removed = quote.items[idx];
    const items = quote.items.filter((_, i) => i !== idx);
    commitUpdate({ ...quote, items });
    if (removed) onNotify?.(`Removed ${removed.partNo} from quotation`, 'info');
  };

  const handleOpenReplace = (idx) => {
    const current = quote.items[idx];
    setReplaceIndex(idx);
    setReplaceQuery('');
    setReplaceQty(String(Math.max(1, Number(current?.req ?? 1))));
  };

  const handleReplaceProduct = (prod) => {
    if (replaceIndex === null || !quote.items[replaceIndex]) return;
    const prev = quote.items[replaceIndex];
    const selectedQty = Math.max(1, parseInt(replaceQty, 10) || Number(prev?.req || 1) || 1);
    const items = quote.items.map((item, i) => {
      if (i !== replaceIndex) return item;
      return {
        ...item,
        slNo: i + 1,
        partNo: prod.partNo,
        image: resolveProductImage(prod),
        description: prod.catalogTitle || prod.title,
        req: selectedQty,
        price: Number(prod.listPrice || 0),
        discountPct: 0,
        stockStatus: prod.stockStatus || 'Ex-Stock',
        details: item.details || ''
      };
    });
    commitUpdate({ ...quote, items });
    onNotify?.(`Replaced ${prev.partNo} with ${prod.partNo}`, 'success');
    setBannerMsg(`Quotation updated: replaced ${prev.partNo} with ${prod.partNo}.`);
    setReplaceIndex(null);
    setReplaceQuery('');
  };

  const handleQuickAddItem = (prod) => {
    const existingIdx = quote.items.findIndex(
      (x) => normalizeKey(x.partNo) === normalizeKey(prod.partNo)
    );
    const addQty = Math.max(1, Number(prod.moq || 1));
    const nextItems = [...quote.items];
    if (existingIdx >= 0) {
      nextItems[existingIdx] = {
        ...nextItems[existingIdx],
        price: Number(prod.listPrice || nextItems[existingIdx].price || 0),
        req: Math.max(1, Number(nextItems[existingIdx].req || 0)) + addQty
      };
    } else {
      nextItems.push({
        slNo: nextItems.length + 1,
        partNo: prod.partNo,
        image: resolveProductImage(prod),
        description: prod.catalogTitle || prod.title,
        moq: prod.moq || 1,
        req: addQty,
        price: Number(prod.listPrice || 0),
        discountPct: 0,
        stockStatus: prod.stockStatus || 'Ex-Stock',
        details: ''
      });
    }
    commitUpdate({ ...quote, items: nextItems });
    setQuickAddQuery('');
    setQuickAddOpen(false);
    onNotify?.(`Added ${prod.partNo} to quotation`, 'success');
    setBannerMsg(`Quotation updated with ${prod.partNo}.`);
  };

  const handleRecheckPrices = () => {
    setRechecking(true);
    setTimeout(() => {
      let updatedCount = 0;
      const refreshedItems = quote.items.map((item) => {
        const master = item.partNo ? productByPartNo.get(normalizeKey(item.partNo)) : null;
        if (!master) return item;
        const nextPrice = Number(master.listPrice || item.price);
        const nextStock = master.stockStatus || item.stockStatus;
        if (nextPrice !== item.price || nextStock !== item.stockStatus) {
          updatedCount += 1;
        }
        return {
          ...item,
          price: nextPrice,
          stockStatus: nextStock
        };
      });
      if (updatedCount > 0) {
        commitUpdate({ ...quote, items: refreshedItems });
      }
      setRechecking(false);
      const msg =
        updatedCount > 0
          ? `Pricebook sync complete: updated ${updatedCount} item${updatedCount === 1 ? '' : 's'} with latest master rates.`
          : 'Prices verified against Siddhi Kabel master pricebook. All rates are up to date.';
      setBannerMsg(msg);
      onNotify?.(msg, 'success');
    }, 450);
  };

  // Total Amount = Price × Selected Quantity (no discount deduction)
  const netAmount = quote.items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Math.max(0, Number(item.req ?? 1)),
    0
  );
  const gstAmount = netAmount * 0.18;
  const rawTotal = netAmount + gstAmount;
  const grandTotal = Math.round(rawTotal);
  const roundOff = grandTotal - rawTotal;

  const companyName = currentUser?.companyName || quote.customer?.companyName || 'Not provided';
  const contactName = currentUser?.contactPerson || quote.customer?.contactName || 'Not provided';
  const contactPhone = currentUser?.contactNumber || quote.customer?.contactNo || 'Not provided';
  const customerAddress = currentUser
    ? `${currentUser.address}, ${currentUser.city}, ${currentUser.state} - ${currentUser.pincode}`
    : quote.customer?.address || '';
  const customerGst = currentUser?.gstNo || quote.customer?.gstNo || '';

  const handleDownloadExcel = () => {
    try {
      const normalizedQuote = {
        ...quote,
        items: quote.items.map((item) => {
          const matchedProd = item?.partNo ? productByPartNo.get(normalizeKey(item.partNo)) : null;
          return {
            ...item,
            description: getFullDescription(item, matchedProd)
          };
        })
      };
      const filename = downloadQuotationXlsx({
        quote: normalizedQuote,
        companyInfo,
        customerName: companyName,
        customerGst,
        contactName,
        contactPhone,
        customerAddress
      });
      onNotify?.(`Downloaded ${filename}`, 'success');
    } catch {
      onNotify?.('Unable to export Excel file. Please try again.', 'error');
    }
  };

  const enquiryLines = quote.items.map((item, idx) => {
    const qty = Math.max(0, Number(item.req ?? 1));
    const unitPrice = Number(item.price || 0);
    const lineAmt = unitPrice * qty;
    const matchedProd = item?.partNo ? productByPartNo.get(normalizeKey(item.partNo)) : null;
    const fullDesc = getFullDescription(item, matchedProd);
    const detailsSuffix = item.details?.trim() ? `\n   Details: ${item.details.trim()}` : '';
    return `${idx + 1}. ${item.partNo} — ${fullDesc}\n   Qty: ${qty} | Price: ${formatINR(unitPrice)} | Total Amount: ${formatINR(lineAmt)}${detailsSuffix}`;
  });
  const enquiryText = [
    'Hello Siddhi Kabel Sales Team,',
    `Please provide a quotation for these ${quote.items.length} ${quote.items.length === 1 ? 'product' : 'products'}:`,
    `Reference: ${quote.quotationNo} (Rev ${quote.revision || 1})`,
    `Brand: ${quote.productsBrand}`,
    `Company: ${companyName}`,
    customerGst ? `GSTIN: ${customerGst}` : '',
    `Contact: ${contactName}`,
    `Phone: ${contactPhone}`,
    '',
    ...enquiryLines,
    '',
    `Subtotal: ${formatINR(netAmount)}`,
    `Estimated Grand Total (incl. 18% GST): ${formatINR(grandTotal)}`,
    'Please confirm availability and delivery lead time. Thank you.'
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');

  const digitsPhone = String(companyInfo?.phones?.[0] || '9886058511').replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${digitsPhone.startsWith('91') ? digitsPhone : `91${digitsPhone}`}?text=${encodeURIComponent(
    enquiryText
  )}`;
  const targetEnquiryEmail = companyInfo?.emails?.[1] || 'enquiry@siddhikabel.com';
  const enquirySubject = `Quotation enquiry ${quote.quotationNo} (Rev ${quote.revision || 1})`;
  const mailtoUrl = `mailto:${targetEnquiryEmail}?subject=${encodeURIComponent(enquirySubject)}&body=${encodeURIComponent(enquiryText)}`;
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(targetEnquiryEmail)}&su=${encodeURIComponent(enquirySubject)}&body=${encodeURIComponent(enquiryText)}`;

  const handleSaveRevision = () => {
    const rev = quote.revision || 1;
    const nextRev = rev + 1;
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${now.getFullYear()}`;
    const snapshot = {
      revision: rev,
      savedAt: now.toISOString(),
      quotationDate: quote.quotationDate,
      items: quote.items.map((item) => ({ ...item })),
      netAmount,
      grossTotal: grandTotal,
      otherTerms: quote.otherTerms,
      payment: quote.payment,
      productsBrand: quote.productsBrand
    };
    const updated = {
      ...quote,
      revision: nextRev,
      quotationDate: formattedDate,
      revisions: [...(quote.revisions || []), snapshot]
    };
    commitUpdate(updated);
    const msg = `Saved Rev ${rev} snapshot. Active quotation updated to Rev ${nextRev}.`;
    setBannerMsg(msg);
    onNotify?.(msg, 'success');
  };

  const handleRestoreRevision = (revSnapshot) => {
    commitUpdate({
      ...quote,
      items: revSnapshot.items.map((it) => ({ ...it })),
      otherTerms: revSnapshot.otherTerms ?? quote.otherTerms,
      payment: revSnapshot.payment ?? quote.payment,
      productsBrand: revSnapshot.productsBrand ?? quote.productsBrand
    });
    setShowRevisionsModal(false);
    const msg = `Loaded items from saved Rev ${revSnapshot.revision} into active quotation.`;
    setBannerMsg(msg);
    onNotify?.(msg, 'info');
  };

  const buildQuotationPayload = (qNo, sentVia = '', updateExisting = false) => {
    const mappedItems = quote.items.map((item, idx) => {
      const qty = Math.max(0, Number(item.req ?? 1));
      const matchedProd = item?.partNo ? productByPartNo.get(normalizeKey(item.partNo)) : null;
      const unitPrice = Number(item.price || 0);
      return {
        slNo: idx + 1,
        partNo: item.partNo,
        image: item.image || '',
        description: getFullDescription(item, matchedProd),
        qty,
        req: qty,
        moq: Number(item.moq || 1),
        uom: item.uom || matchedProd?.uom || 'M',
        price: unitPrice,
        discountPct: Number(item.discountPct || 0),
        amount: Math.round(unitPrice * qty * 100) / 100,
        details: item.details?.trim() || ''
      };
    });
    const sub = Math.round(mappedItems.reduce((a, x) => a + x.amount, 0) * 100) / 100;
    const gst = Math.round(sub * 0.18 * 100) / 100;
    const gt = Math.round(sub + gst);
    return {
      ...quote,
      quotationNo: qNo,
      customer: {
        ...(quote.customer || {}),
        code: currentUser?.id || quote.customer?.code || '',
        companyName,
        contactName,
        contactNo: contactPhone,
        email: currentUser?.email || quote.customer?.email || ''
      },
      items: mappedItems,
      subtotal: sub,
      gstAmount: gst,
      roundOff: Math.round((gt - (sub + gst)) * 100) / 100,
      grandTotal: gt,
      status: 'Enquiry Sent',
      sentVia,
      ...(updateExisting ? { updateExisting: true } : {})
    };
  };

  const handleOpenReviewAndSave = () => {
    const qNo = `${quote.quotationNo}-${String(Date.now()).slice(-4)}`;
    setActiveSavedQNo(qNo);
    setEnquirySubmitted(false);
    setShowEnquiryModal(true);
  };

  const handleConfirmSendEnquiry = () => {
    if (quote.items.length === 0) return;
    const qNo = activeSavedQNo || `${quote.quotationNo}-${String(Date.now()).slice(-4)}`;
    setActiveSavedQNo(qNo);
    onSaveQuotation?.(buildQuotationPayload(qNo, 'Dashboard', false));
    setEnquirySubmitted(true);
  };

  const savedRevisions = quote.revisions || [];

  return (
    <div className="w-full bg-[#efeff4] min-h-screen py-5 px-3 md:px-5 print:bg-white print:min-h-0 print:py-0 print:px-0">
      <div className="max-w-[1440px] mx-auto space-y-4">
        {/* Printable Formal Quotation Header (only visible on Print) */}
        <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <img src="/assets/siddhi_logo.png" alt="Siddhi Kabel" className="h-12 w-auto object-contain mb-2" />
              <div className="text-xs text-slate-700 leading-snug max-w-md">
                <strong>{companyInfo?.name || 'Siddhi Kabel Corporation Pvt Ltd'}</strong>
                <br />
                {typeof companyInfo?.address === 'object' ? companyInfo.address?.full : companyInfo?.address}
                <br />
                GSTIN: {companyInfo?.gstin || '29AAKCS4821B1Z4'} · Ph: +91 {companyInfo?.phones?.[0] || '9886058511'}
              </div>
            </div>
            <div className="text-right text-xs">
              <div className="text-lg font-black text-slate-950 uppercase tracking-wide">QUOTATION</div>
              <div>
                No: <strong>{quote.quotationNo}</strong> (Rev {quote.revision || 1})
              </div>
              <div>Date: {quote.quotationDate}</div>
              <div>Enquiry Date: {quote.enquiryDate}</div>
            </div>
          </div>
        </div>

        {/* Top Navigation & Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 no-print">
          <button
            type="button"
            onClick={onBackToShopping}
            className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Continue Browsing Catalogue</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {savedRevisions.length > 0 && (
              <button
                type="button"
                onClick={() => setShowRevisionsModal(true)}
                className="flex items-center gap-1.5 text-xs font-bold bg-white text-slate-800 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 shadow-2xs cursor-pointer"
              >
                <History className="w-3.5 h-3.5 text-blue-600" />
                <span>Revisions ({savedRevisions.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRecheckPrices}
              className="flex items-center gap-1.5 text-xs font-bold bg-white text-slate-800 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 shadow-2xs cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${rechecking ? 'animate-spin' : ''}`} />
              <span>Recheck Prices</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadExcel}
              disabled={quote.items.length === 0}
              className="flex items-center gap-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Excel</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 text-xs font-bold bg-white text-slate-800 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 shadow-2xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span>Print Quotation</span>
            </button>

            <button
              type="button"
              onClick={handleOpenReviewAndSave}
              disabled={quote.items.length === 0}
              className="btn-shine flex items-center gap-1.5 text-[12px] font-bold bg-[#d9232d] text-white px-4 py-2 rounded-[4px] hover:bg-[#be1d26] hover:shadow-md active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer uppercase"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Enquiry</span>
            </button>
          </div>
        </div>

        {bannerMsg && (
          <div className="bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#1e40af] text-white px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-3 shadow-md no-print animate-fadeIn">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{bannerMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => setBannerMsg('')}
              className="text-slate-300 hover:text-white text-xs font-bold cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Quotation Reference & Customer Details Card */}
        <div className="fx-mount-up bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-2xs relative overflow-hidden" style={{ '--fx-delay': '0ms' }}>
          <div className="absolute top-0 left-0 right-0 h-[3px] spectrum-ribbon fx-mount-stripe" style={{ '--fx-delay': '0ms' }} />
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3.5 border-b border-slate-100">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-8 h-8 rounded-lg bg-red-50 text-[#C9252C] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-base font-black text-slate-950 tracking-tight">
                  Industrial Quotation Workspace
                </h1>
                <p className="text-[11px] text-slate-500">
                  Review part numbers, pricing, details, change products, and download your final Excel quotation
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full font-extrabold text-[11px] uppercase tracking-wider">
                Status: {quote.status}
              </span>
              <button
                type="button"
                onClick={handleSaveRevision}
                title="Save current revision and create next revision"
                className="bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#1e40af] hover:brightness-110 text-white font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer transition-all no-print"
              >
                + Save Rev {quote.revision || 1}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block">
                Quotation Number
              </label>
              <input
                type="text"
                readOnly
                value={`${quote.quotationNo} (Rev ${quote.revision || 1})`}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-900 w-full text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block">
                Quotation &amp; Enquiry Date
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={quote.quotationDate}
                  readOnly
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-slate-800 w-full text-xs"
                  title="Quotation Date"
                />
                <input
                  type="text"
                  value={quote.enquiryDate}
                  readOnly
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-slate-800 w-full text-xs"
                  title="Enquiry Date"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block">
                Products Brand
              </label>
              <select
                value={quote.productsBrand}
                onChange={(e) => commitUpdate({ ...quote, productsBrand: e.target.value })}
                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 w-full text-xs focus:border-[#C9252C] focus:outline-hidden"
              >
                <option value="Lapp">Lapp</option>
                <option value="Eaton">Eaton</option>
                <option value="Partex">Partex</option>
                <option value="Mennekes">Mennekes</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block">
                Other Terms
              </label>
              <input
                type="text"
                value={quote.otherTerms}
                onChange={(e) => commitUpdate({ ...quote, otherTerms: e.target.value })}
                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 w-full text-xs font-medium focus:border-[#C9252C] focus:outline-hidden"
              />
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block">
                Customer Account &amp; Delivery Address
              </label>
              <div className="flex items-center gap-1.5">
                <div className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 flex items-center gap-2 min-w-0">
                  <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="font-bold text-slate-900 whitespace-normal break-words">{companyName}</span>
                  {customerGst && (
                    <span className="text-[10px] font-mono bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-600 shrink-0 hidden sm:inline">
                      GST: {customerGst}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth?.('register')}
                  className="bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#1e40af] hover:brightness-110 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-all no-print"
                >
                  <Search className="w-3 h-3" />
                  <span>Switch / Register</span>
                </button>
              </div>
              {customerAddress && (
                <p className="text-[11px] text-slate-500 whitespace-normal break-words px-1">{customerAddress}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block">
                Contact Person &amp; Phone
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={currentUser ? currentUser.contactPerson : quote.customer.contactName}
                  onChange={(e) =>
                    commitUpdate({ ...quote, customer: { ...quote.customer, contactName: e.target.value } })
                  }
                  placeholder="Contact Name"
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 w-full text-xs focus:border-[#C9252C] focus:outline-hidden"
                />
                <input
                  type="text"
                  value={currentUser ? currentUser.contactNumber : quote.customer.contactNo}
                  onChange={(e) =>
                    commitUpdate({ ...quote, customer: { ...quote.customer, contactNo: e.target.value } })
                  }
                  placeholder="Phone"
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono text-slate-800 w-full text-xs focus:border-[#C9252C] focus:outline-hidden"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block">
                Payment Terms
              </label>
              <input
                type="text"
                value={quote.payment}
                onChange={(e) => commitUpdate({ ...quote, payment: e.target.value })}
                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 w-full text-xs focus:border-[#C9252C] focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        {/* Quick Add Product Bar */}
        {products.length > 0 && (
          <div className="fx-mount-left bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs relative no-print" style={{ '--fx-delay': '70ms' }}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <span className="text-xs font-extrabold text-slate-800 shrink-0 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#C9252C]" />
                <span>Quick Add SKU to Quotation:</span>
              </span>
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={quickAddQuery}
                  onFocus={() => setQuickAddOpen(true)}
                  onBlur={() => setTimeout(() => setQuickAddOpen(false), 200)}
                  onChange={(e) => {
                    setQuickAddQuery(e.target.value);
                    setQuickAddOpen(true);
                  }}
                  placeholder="Type Part No or product name (e.g. 1119404, DILM32, 38007054)..."
                  className="w-full h-9 pl-8 pr-8 text-xs bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#C9252C] rounded-lg focus:outline-hidden"
                />
                {quickAddQuery && (
                  <button
                    type="button"
                    onClick={() => setQuickAddQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {quickAddOpen && quickAddQuery.trim().length >= 2 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl z-40 divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {quickAddMatches.length > 0 ? (
                      quickAddMatches.map((prod) => (
                        <button
                          key={prod.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleQuickAddItem(prod);
                          }}
                          className="w-full text-left px-3 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <SmartImage
                              src={resolveProductImage(prod)}
                              alt={prod.title}
                              className="w-8 h-8 object-contain rounded border border-slate-100 bg-white shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-[11px]">
                                <span className="font-bold text-slate-700">{prod.make}</span>
                                <span className="font-mono font-bold text-slate-900">#{prod.partNo}</span>
                              </div>
                              <p className="text-xs font-semibold text-slate-800 whitespace-normal break-words leading-snug">{prod.catalogTitle || prod.title}</p>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-[#C9252C] text-white text-[11px] font-bold shrink-0">
                            + Add
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-3 text-xs text-slate-500">
                        No catalogue products found for &quot;{quickAddQuery}&quot;.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Line Items Section */}
        {quote.items.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3 shadow-2xs">
            <FileText className="w-12 h-12 text-slate-300 mx-auto" />
            <h2 className="text-base font-extrabold text-slate-900">Your Quotation Cart is Empty</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Add electrical cables, switchgear, connectors, or wire markers from our catalogue or use the Quick Add
              search above.
            </p>
            <button
              type="button"
              onClick={onBackToShopping}
              className="px-5 py-2.5 bg-[#C9252C] hover:bg-[#A31B21] text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              Browse Product Catalogue
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* Full-Width Desktop Table + Mobile Cards */}
            <div className="w-full space-y-3">
              {/* Desktop Table (8 columns) */}
              <div className="fx-mount-up hidden md:block bg-white border border-slate-200/90 rounded-xl shadow-2xs overflow-x-auto" style={{ '--fx-delay': '110ms' }}>
                <table className="w-full min-w-[920px] table-fixed border-collapse text-xs">
                  <colgroup>
                    <col className="w-[5%]" />
                    <col className="w-[13.5%]" />
                    <col className="w-[24.5%]" />
                    <col className="w-[7.5%]" />
                    <col className="w-[9.5%]" />
                    <col className="w-[11.5%]" />
                    <col className="w-[21%]" />
                    <col className="w-[7.5%] print:hidden" />
                  </colgroup>
                  <thead className="bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#1e40af] text-white text-[10.5px] uppercase tracking-wide font-extrabold print:bg-none print:bg-slate-100 print:text-slate-950">
                    <tr>
                      <th className="py-3 px-2 text-center whitespace-nowrap align-middle">SL NO</th>
                      <th className="py-3 px-2.5 text-left whitespace-nowrap align-middle">PART NUMBER</th>
                      <th className="py-3 px-2.5 text-left whitespace-nowrap align-middle">DESCRIPTION</th>
                      <th className="py-3 px-2 text-center whitespace-nowrap align-middle">QTY</th>
                      <th className="py-3 px-2.5 text-right whitespace-nowrap align-middle">PRICE (₹)</th>
                      <th className="py-3 px-3 text-right whitespace-nowrap align-middle">AMOUNT (₹)</th>
                      <th className="py-3 px-2.5 text-left whitespace-nowrap align-middle">DETAILS</th>
                      <th className="py-3 px-2 text-center whitespace-nowrap align-middle no-print">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {quote.items.map((item, idx) => {
                      const unitPrice = Number(item.price || 0);
                      const selectedQty = Math.max(0, Number(item.req ?? 1));
                      const lineAmt = unitPrice * selectedQty;
                      const matchedProd = item.partNo
                        ? productByPartNo.get(normalizeKey(item.partNo))
                        : null;
                      const fullDescription = getFullDescription(item, matchedProd);

                      return (
                        <tr
                          key={`${item.partNo}-${idx}`}
                          className="hover:bg-slate-50/80 transition-colors align-middle"
                        >
                          <td className="py-2.5 px-2 text-center font-bold text-slate-600 whitespace-nowrap align-middle tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-2.5 text-left align-middle">
                            <div className="flex items-center gap-2 min-w-0">
                              <SmartImage
                                src={resolveLineImage(item)}
                                alt={fullDescription}
                                className="w-9 h-9 object-contain rounded-lg bg-white border border-slate-200 p-0.5 shrink-0"
                              />
                              {matchedProd ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectProduct?.(matchedProd)}
                                  title="View product details"
                                  className="font-mono font-extrabold text-[11.5px] text-[#086ac9] hover:text-[#1e3a8a] hover:underline text-left cursor-pointer break-all min-w-0"
                                >
                                  {item.partNo}
                                </button>
                              ) : (
                                <span className="font-mono font-extrabold text-[11.5px] text-slate-900 break-all min-w-0">
                                  {item.partNo}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 text-left align-middle">
                            <span className="text-[12px] font-medium text-slate-800 leading-relaxed whitespace-normal break-words block">
                              {fullDescription}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-center align-middle">
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={item.req ?? 0}
                              onChange={(e) => handleQtyChange(idx, e.target.value)}
                              aria-label={`Quantity for ${item.partNo}`}
                              className="w-full max-w-[68px] mx-auto block h-9 px-1.5 text-xs font-bold font-mono text-center bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#C9252C] rounded-lg text-slate-900 focus:outline-hidden tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none no-print"
                            />
                            <span className="hidden print:inline font-mono font-bold text-slate-900">
                              {selectedQty}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 text-right align-middle">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.price ?? 0}
                              onChange={(e) => handlePriceChange(idx, e.target.value)}
                              aria-label={`Price for ${item.partNo}`}
                              className="w-full max-w-[92px] ml-auto block h-9 px-2 text-xs font-semibold font-mono text-right bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#C9252C] rounded-lg text-slate-900 focus:outline-hidden tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none no-print"
                            />
                            <span className="hidden print:inline font-mono font-semibold text-slate-900 whitespace-nowrap">
                              {formatINR(unitPrice)}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap align-middle">
                            <div className="font-mono font-black text-slate-950 tabular-nums">
                              {formatINR(lineAmt)}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 mt-0.5 tabular-nums">
                              {formatINR(unitPrice)} × {selectedQty}
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 text-left align-middle">
                            <textarea
                              rows={2}
                              value={item.details || ''}
                              onChange={(e) => handleDetailsChange(idx, e.target.value)}
                              placeholder="Type your requirement here"
                              aria-label={`Details for ${item.partNo}`}
                              className="w-full block px-2.5 py-1.5 text-[11.5px] bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#C9252C] rounded-lg text-slate-800 resize-y focus:outline-hidden no-print"
                            />
                            <span className="hidden print:inline text-[11px] text-slate-800 whitespace-pre-wrap break-words">
                              {item.details || '-'}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-center align-middle whitespace-nowrap no-print">
                            <div className="inline-flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenReplace(idx)}
                                className="w-7 h-7 inline-flex items-center justify-center text-[#086ac9] hover:text-white bg-[#e6f1ff] hover:bg-[#086ac9] border border-[#bcd8f8] rounded-lg transition-colors cursor-pointer"
                                title="Change product"
                                aria-label={`Change ${item.partNo}`}
                              >
                                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteLine(idx)}
                                className="w-7 h-7 inline-flex items-center justify-center text-slate-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 rounded-lg transition-colors cursor-pointer"
                                title="Delete product"
                                aria-label={`Delete ${item.partNo}`}
                              >
                                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="md:hidden space-y-3">
                {quote.items.map((item, idx) => {
                  const unitPrice = Number(item.price || 0);
                  const selectedQty = Math.max(0, Number(item.req ?? 1));
                  const lineAmt = unitPrice * selectedQty;
                  const matchedProd = item.partNo
                    ? productByPartNo.get(normalizeKey(item.partNo))
                    : null;
                  const fullDescription = getFullDescription(item, matchedProd);

                  return (
                    <div
                      key={`${item.partNo}-mob-${idx}`}
                      className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3 shadow-2xs"
                    >
                      <div className="flex items-start gap-3">
                        <SmartImage
                          src={resolveLineImage(item)}
                          alt={fullDescription}
                          className="w-14 h-14 object-contain rounded-lg border border-slate-200 bg-white p-1 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-[11px] font-bold text-slate-500">#{idx + 1}</span>
                              {matchedProd ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectProduct?.(matchedProd)}
                                  className="font-mono font-black text-xs text-[#C9252C] hover:underline text-left break-all cursor-pointer"
                                >
                                  {item.partNo}
                                </button>
                              ) : (
                                <span className="font-mono font-black text-xs text-slate-900 break-all">
                                  {item.partNo}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteLine(idx)}
                              className="text-slate-400 hover:text-red-600 p-1 cursor-pointer shrink-0"
                              aria-label={`Delete ${item.partNo}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs font-semibold text-slate-900 mt-1 leading-relaxed whitespace-normal break-words">
                            {fullDescription}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-slate-100 text-xs">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                            Quantity
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={item.req ?? 0}
                            onChange={(e) => handleQtyChange(idx, e.target.value)}
                            aria-label={`Quantity for ${item.partNo}`}
                            className="w-full h-9 px-2.5 text-xs font-bold font-mono bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#C9252C] rounded-lg text-slate-900 focus:outline-hidden tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                            Price (INR)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.price ?? 0}
                            onChange={(e) => handlePriceChange(idx, e.target.value)}
                            aria-label={`Price for ${item.partNo}`}
                            className="w-full h-9 px-2.5 text-xs font-semibold font-mono bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#C9252C] rounded-lg text-slate-900 focus:outline-hidden tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                        <span className="text-[10.5px] font-bold text-slate-500 uppercase">Total Amount</span>
                        <div className="text-right">
                          <span className="text-sm font-black text-slate-950 font-mono block">
                            {formatINR(lineAmt)}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {formatINR(unitPrice)} × {selectedQty}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">
                          Details
                        </label>
                        <textarea
                          rows={2}
                          value={item.details || ''}
                          onChange={(e) => handleDetailsChange(idx, e.target.value)}
                          placeholder="Type your requirement here"
                          aria-label={`Details for ${item.partNo}`}
                          className="w-full px-2.5 py-1.5 text-xs bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#C9252C] rounded-lg text-slate-800 resize-y focus:outline-hidden"
                        />
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2 no-print">
                        <button
                          type="button"
                          onClick={() => handleOpenReplace(idx)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#086ac9] bg-[#e6f1ff] border border-[#bcd8f8] cursor-pointer"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span>Change Product</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Full-Width Totals Bar Below Table */}
            <div className="fx-mount-up bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#1e40af] text-white rounded-xl px-4 sm:px-5 py-3 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3 print:bg-none print:bg-slate-100 print:text-slate-950 print:border print:border-slate-300" style={{ '--fx-delay': '160ms' }}>
              <div className="font-mono text-xs sm:text-[13px] font-extrabold uppercase tracking-wider shrink-0">
                ITEMS: {quote.items.length}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-[12.5px]">
                <span className="whitespace-nowrap">
                  <span className="text-blue-100 print:text-slate-600 font-medium">Subtotal: </span>
                  <strong className="font-mono font-extrabold">{formatINR(netAmount)}</strong>
                </span>
                <span className="whitespace-nowrap">
                  <span className="text-blue-100 print:text-slate-600 font-medium">GST (18%): </span>
                  <strong className="font-mono font-extrabold">{formatINR(gstAmount)}</strong>
                </span>
                <span className="whitespace-nowrap">
                  <span className="text-blue-100 print:text-slate-600 font-medium">Round Off: </span>
                  <strong className="font-mono font-extrabold">{roundOff.toFixed(2)}</strong>
                </span>
                <div className="bg-[#d9232d] text-white px-4 py-2 rounded-lg font-mono text-xs sm:text-[13.5px] font-black uppercase tracking-wide shadow-sm whitespace-nowrap print:bg-slate-900">
                  GRAND TOTAL: {formatINR(grandTotal)}
                </div>
              </div>
            </div>

            {/* Full-Width Actions Bar Directly Below Totals */}
            <div className="fx-mount-up bg-white border border-slate-200/90 rounded-xl px-4 sm:px-5 py-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 no-print" style={{ '--fx-delay': '210ms' }}>
              <div className="min-w-0">
                <h2 className="text-[13.5px] sm:text-sm font-black text-slate-950 leading-snug">
                  Ready to request a quotation?
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  We&apos;ll include {quote.items.length} {quote.items.length === 1 ? 'product' : 'products'} and your details.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveRevision}
                  className="py-2.5 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg cursor-pointer transition-colors"
                >
                  Save Rev {quote.revision || 1}
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-2.5 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadExcel}
                  className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Excel (.xlsx)</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenReviewAndSave}
                  className="btn-shine py-2.5 px-5 bg-[#d9232d] hover:bg-[#be1d26] text-white text-xs sm:text-[12.5px] font-bold rounded-lg inline-flex items-center justify-center gap-2 shadow-sm hover:shadow-md active:scale-[0.98] cursor-pointer transition-all duration-200"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Review &amp; Send Enquiry</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Replace / Change Product Modal */}
      {replaceIndex !== null && quote.items[replaceIndex] && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/60 p-3 flex items-center justify-center no-print"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setReplaceIndex(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="replace-product-title"
            className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 p-4 border-b border-slate-100">
              <div>
                <h2 id="replace-product-title" className="text-base font-black text-slate-900">
                  Change Selected Product
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Replacing <strong className="font-mono">{quote.items[replaceIndex].partNo}</strong> —{' '}
                  {quote.items[replaceIndex].description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplaceIndex(null)}
                aria-label="Close replace product dialog"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  placeholder="Search replacement by Part No, brand or product name..."
                  autoFocus
                  className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-slate-300 focus:border-[#C9252C] rounded-lg focus:outline-hidden"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label htmlFor="replace-qty" className="text-xs font-bold text-slate-700">
                  Qty:
                </label>
                <input
                  id="replace-qty"
                  type="number"
                  min="1"
                  value={replaceQty}
                  onChange={(e) => setReplaceQty(e.target.value)}
                  className="w-20 h-9 px-2 text-xs font-bold text-center bg-white border border-slate-300 focus:border-[#C9252C] rounded-lg focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {replaceMatches.length > 0 ? (
                replaceMatches.map((prod) => (
                  <div
                    key={prod.id}
                    className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SmartImage
                        src={resolveProductImage(prod)}
                        alt={prod.title}
                        className="w-10 h-10 object-contain rounded-lg border border-slate-200 bg-white p-0.5 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="font-bold text-slate-700">{prod.make}</span>
                          <span className="font-mono font-bold text-slate-900">#{prod.partNo}</span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 whitespace-normal break-words leading-snug">{prod.catalogTitle || prod.title}</p>
                        <div className="text-[11px] font-mono font-bold text-slate-700 mt-0.5">
                          {formatINR(Number(prod.listPrice || 0))}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleReplaceProduct(prod)}
                      className="px-3 py-1.5 rounded-lg bg-[#d9232d] hover:bg-[#be1d26] text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Select
                    </button>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-500">
                  No matching products found for &quot;{replaceQuery}&quot;.
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Saved Revisions History Modal */}
      {showRevisionsModal && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/60 p-3 flex items-center justify-center no-print"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowRevisionsModal(false);
          }}
        >
          <section className="w-full max-w-lg max-h-[85vh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-black text-slate-900">Saved Quotation Revisions</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowRevisionsModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-2.5">
              {savedRevisions.map((rev, rIdx) => (
                <div
                  key={`${rev.revision}-${rIdx}`}
                  className="p-3.5 border border-slate-200 rounded-xl bg-slate-50 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">
                      Revision {rev.revision} · {rev.quotationDate}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {rev.items?.length || 0} items · Grand Total: <strong>{formatINR(rev.grossTotal || 0)}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreRevision(rev)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#1e40af] hover:brightness-110 text-white text-xs font-bold cursor-pointer transition-all"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Load</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Enquiry Modal (WhatsApp & Email) */}
      {showEnquiryModal && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/60 p-3 flex items-center justify-center no-print"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowEnquiryModal(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="send-enquiry-title"
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-100">
              <div>
                <h2 id="send-enquiry-title" className="text-lg font-black text-slate-900">
                  Review your quotation enquiry
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Your product list is ready. Choose how you’d like to send this to Siddhi Kabel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEnquiryModal(false)}
                aria-label="Close enquiry dialog"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
                  <span className="block text-slate-500">Company</span>
                  <strong className="block text-slate-900 mt-1 break-words">{companyName}</strong>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
                  <span className="block text-slate-500">Contact</span>
                  <strong className="block text-slate-900 mt-1 break-words">{contactName}</strong>
                  <span className="block text-slate-600 mt-0.5 break-words">{contactPhone}</span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-52 overflow-y-auto">
                {quote.items.map((item, idx) => {
                  const qty = Math.max(0, Number(item.req ?? 1));
                  const lineAmt = Number(item.price || 0) * qty;
                  const matchedProd = item?.partNo ? productByPartNo.get(normalizeKey(item.partNo)) : null;
                  const fullDescription = getFullDescription(item, matchedProd);
                  return (
                    <div key={`${item.partNo}-${idx}`} className="p-3 flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0 flex-1">
                        <strong className="block font-mono text-slate-900 break-all">{item.partNo}</strong>
                        <span className="block text-slate-600 mt-0.5 whitespace-normal break-words leading-snug">
                          {fullDescription}
                        </span>
                        <span className="block text-[11px] font-mono text-slate-500 mt-0.5">
                          Qty: {qty} × {formatINR(Number(item.price || 0))}
                        </span>
                        {item.details?.trim() && (
                          <span className="block text-[11px] text-slate-500 mt-0.5 whitespace-pre-wrap break-words">
                            Details: {item.details.trim()}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 font-mono font-bold text-slate-900">
                        {formatINR(lineAmt)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {enquirySubmitted ? (
                <div className="p-3.5 rounded-xl bg-[#f6fff5] border border-[#d6f5d4] text-xs text-[#0a7205] space-y-3">
                  <div className="flex items-start gap-2 font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <div>Enquiry submitted to Siddhi Kabel Sales Desk!</div>
                      <div className="text-[11px] font-medium text-[#1e293b] mt-0.5">
                        Saved under Quotation <span className="font-mono font-bold">{activeSavedQNo}</span>. You can also send via:
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={mailtoUrl}
                      onClick={() => {
                        if (activeSavedQNo) {
                          onSaveQuotation?.(buildQuotationPayload(activeSavedQNo, 'Email', true));
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#bde8c5] text-[#0a7205] hover:bg-[#ecfdf3] text-xs font-bold"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Mail App</span>
                    </a>
                    <a
                      href={gmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (activeSavedQNo) {
                          onSaveQuotation?.(buildQuotationPayload(activeSavedQNo, 'Email', true));
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#c8dcfb] text-[#086ac9] hover:bg-[#eff6ff] text-xs font-bold"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Gmail</span>
                    </a>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (activeSavedQNo) {
                          onSaveQuotation?.(buildQuotationPayload(activeSavedQNo, 'WhatsApp', true));
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0a7205] text-white hover:bg-[#085c04] text-xs font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowEnquiryModal(false)}
                    className="w-full py-2 rounded-lg border border-[#bde8c5] bg-white hover:bg-[#ecfdf3] text-[#14532d] text-xs font-bold cursor-pointer"
                  >
                    Done / Close
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    Click <strong>Send Enquiry</strong> to save this quotation directly to Siddhi Kabel Sales Desk. Afterward, you can optionally share a copy via Email or WhatsApp.
                  </p>
                  <button
                    type="button"
                    onClick={handleConfirmSendEnquiry}
                    disabled={quote.items.length === 0}
                    className="btn-shine w-full py-3 rounded-xl bg-[#d9232d] hover:bg-[#be1d26] disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Enquiry</span>
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
