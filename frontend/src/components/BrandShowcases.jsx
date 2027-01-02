import React, { useEffect, useMemo, useState, memo } from 'react';
import { ChevronLeft, ChevronRight, Award } from 'lucide-react';
import {
  BRAND_META,
  resolveBrandId,
  resolveProductImage,
  doesProductMatchCategory,
  resolveCategoryImage
} from '../utils/productHelpers';
import SmartImage from './SmartImage';
import ProductCard from './ProductCard';
import useReveal from '../hooks/useReveal';

const CATEGORY_SERIES_LABELS = {
  lapp: {
    'power-and-control-cables': 'ÖLFLEX®',
    'data-communication-systems': 'UNITRONIC®',
    'cable-glands-and-nuts': 'SKINTOP®',
    'cable-protective': 'SILVYN®',
    'cabinet-single-core': 'ÖLFLEX® UNIPLUS',
    'domestic-housing-wire': 'ÖLFLEX® UNIPLUS INFRA'
  },
  eaton: {
    contactors: { top: 'Contactors', bottom: 'Motor and load switching' },
    'mcb-mpcb-mccb': { top: 'MCB, MPCB and MCCB', bottom: 'Circuit breakers' },
    acb: { top: 'ACB', bottom: 'Air circuit breakers' },
    vcb: { top: 'VCB', bottom: 'Vacuum circuit breakers' },
    'bussmann-fuse': { top: 'Bussmann® Fuses', bottom: 'Fuses and fuse holders' },
    ups: { top: 'Single / 3-Phase UPS', bottom: 'Uninterruptible power supply' }
  },
  partex: {
    'marking-machines': { top: 'Marking Machines', bottom: 'Printers for markers and labels' },
    'cable-wire-markers': { top: 'Cable and Wire Markers', bottom: 'PM, PTM, PY, PZ markers' },
    'cable-ties': { top: 'Cable Ties and Fixings', bottom: 'Ties, clips and mounts' },
    accessories: { top: 'Cable Accessories', bottom: 'Mounts, tools and fixings' },
    'customised-labels': { top: 'Component Markers', bottom: 'Markers for devices and panels' },
    'heat-shrink-tubes': { top: 'Cable Accessories & Heat Shrink', bottom: 'Protection and insulation' }
  },
  mennekes: {
    'cee-panel-receptacles': { top: 'CEE Panel Mounted Receptacles', bottom: 'Sockets for panels and machines' },
    'cee-plugs': { top: 'CEE Plugs', bottom: 'Industrial plugs' },
    'cee-connectors': { top: 'CEE Plugs and Connectors', bottom: 'Plugs with matching connectors' },
    'fused-switched-receptacles': {
      top: 'CEE Receptacles – Fused & Switched',
      bottom: 'Receptacles with built-in protection'
    },
    'panel-inlets': { top: 'CEE Panel Mounted Inlets', bottom: 'Inlets for equipment' },
    'amaxx-boards': { top: 'AMAXX Modular Distribution Boards', bottom: 'Modular distribution boards' }
  },
  allied: {
    'armoured-cables': 'XLPE / PVC',
    'earthing-kits': 'EARTHING',
    'repair-tools': '1000V VDE',
    'office-lighting': 'LED LIGHTING'
  }
};

const MAX_SHOWCASE_SKUS = 20;

// Toggle to `true` to show 2 product cards per slide on mobile (<640px).
const MOBILE_TWO_CARDS_PER_SLIDE = false;

function getProductsPerSlide() {
  if (typeof window === 'undefined') return 4;
  if (window.innerWidth >= 1280) return 4;
  if (window.innerWidth >= 640) return 2;
  return MOBILE_TWO_CARDS_PER_SLIDE ? 2 : 1;
}

function useProductsPerSlide() {
  const [perSlide, setPerSlide] = useState(getProductsPerSlide);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mqDesktop = window.matchMedia('(min-width: 1280px)');
    const mqTablet = window.matchMedia('(min-width: 640px)');
    const sync = () => setPerSlide(getProductsPerSlide());
    sync();
    mqDesktop.addEventListener?.('change', sync);
    mqTablet.addEventListener?.('change', sync);
    return () => {
      mqDesktop.removeEventListener?.('change', sync);
      mqTablet.removeEventListener?.('change', sync);
    };
  }, []);

  return perSlide;
}

const BRAND_ACCENT_COLORS = {
  lapp: '#f97316',
  eaton: '#005eb8',
  partex: '#334155',
  mennekes: '#d9232d'
};

function RevealBrandSection({ id, className, children }) {
  const [ref, revealed] = useReveal(0.08);
  return (
    <section
      ref={ref}
      id={id}
      className={`${className} reveal-section ${revealed ? 'is-revealed' : ''}`}
    >
      {children}
    </section>
  );
}

function BrandSkuCounter({ target, active, durationMs = 1050 }) {
  const [val, setVal] = useState(active ? target : 0);

  useEffect(() => {
    if (!active) return undefined;
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setVal(target);
      return undefined;
    }
    let rafId = null;
    const startTs = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [target, active, durationMs]);

  return <>{val.toLocaleString('en-IN')} SKUs</>;
}

const BRAND_PASTEL_THEMES = {
  lapp: {
    sectionBg: 'bg-gradient-to-br from-[#fff7f0] via-[#fffdfb] to-[#ffefe2] border-[#f7dac2]',
    sidebarBg: 'bg-[#fff2e6]/90 border-[#f6d5b8]',
    logoBorder: 'border-[#fad0ab]'
  },
  eaton: {
    sectionBg: 'bg-gradient-to-br from-[#f1f7ff] via-[#fafcff] to-[#e6f0ff] border-[#cddff7]',
    sidebarBg: 'bg-[#e8f1ff]/90 border-[#c7dcfa]',
    logoBorder: 'border-[#bcd5fb]'
  },
  partex: {
    sectionBg: 'bg-gradient-to-br from-[#fffdf0] via-[#fffef8] to-[#fef6d6] border-[#f3e29f]',
    sidebarBg: 'bg-[#fef7d8]/85 border-[#f1dc8a]',
    logoBorder: 'border-[#ecd16e]'
  },
  mennekes: {
    sectionBg: 'bg-gradient-to-br from-[#fff2f3] via-[#fffafa] to-[#ffe5e8] border-[#f4cbd0]',
    sidebarBg: 'bg-[#ffe8eb]/90 border-[#f4c2c9]',
    logoBorder: 'border-[#f4b6be]'
  }
};

const SPOTLIGHT_SECTIONS = [
  {
    brandId: 'lapp',
    heading: 'LAPP POWER, CONTROL, DATA CABLES & GLANDS',
    aboutLabel: 'ABOUT LAPP:',
    aboutText:
      'Lapp is a global manufacturer of industrial cables, connectors and cable accessories, headquartered in Stuttgart, Germany, founded in 1959 after inventing the ÖLFLEX® control cable. It supplies engineered connectivity solutions for automation, machinery and infrastructure, covering power and control cables, data communication, cable glands, protective conduits and control-cabinet wiring.',
    viewAllLabel: 'VIEW ALL LAPP',
    featuredCats: [
      'power-and-control-cables',
      'data-communication-systems',
      'cable-glands-and-nuts',
      'cable-protective',
      'cabinet-single-core',
      'domestic-housing-wire'
    ]
  },
  {
    brandId: 'eaton',
    heading: 'EATON SWITCHGEAR, BREAKERS, FUSES & UPS',
    aboutLabel: 'ABOUT EATON:',
    aboutText:
      'Eaton is a global intelligent power management company, headquartered in Dublin, Ireland, with roots going back to 1911. It makes electrical, industrial and mobility products that help people use power more safely, reliably and efficiently. Its electrical range covers switching, protection, backup power and distribution, from a single motor starter to a full substation.',
    viewAllLabel: 'VIEW ALL EATON',
    featuredCats: ['contactors', 'mcb-mpcb-mccb', 'acb', 'vcb', 'bussmann-fuse', 'ups']
  },
  {
    brandId: 'partex',
    heading: 'PARTEX WIRE MARKERS, TIES & PRINTING SYSTEMS',
    aboutLabel: 'ABOUT PARTEX:',
    aboutText:
      'Partex Marking Systems is a global specialist in industrial identification, headquartered in Gullspång, Sweden, with roots going back to 1948. It designs marking and fixing products that keep wiring, cables and components clearly labeled and organized. Its range covers marking machines, wire and cable markers, cable ties, customised labels, heat shrink tubing and panel accessories.',
    viewAllLabel: 'VIEW ALL PARTEX',
    featuredCats: [
      'marking-machines',
      'cable-wire-markers',
      'cable-ties',
      'accessories',
      'customised-labels',
      'heat-shrink-tubes'
    ]
  },
  {
    brandId: 'mennekes',
    heading: 'MENNEKES CEE PLUGS, RECEPTACLES & INLETS',
    aboutLabel: 'ABOUT MENNEKES:',
    aboutText:
      'Mennekes is a German manufacturer of industrial plugs, sockets and connectivity systems, headquartered in Kirchhundem, Germany, founded in 1935. It builds rugged, standardized CEE electrical connectors engineered for safe power distribution in demanding environments. Its range covers panel-mounted receptacles, plugs, couplers, fused and switched sockets, panel inlets and AMAXX® distribution boards.',
    viewAllLabel: 'VIEW ALL MENNEKES',
    featuredCats: [
      'cee-panel-receptacles',
      'cee-plugs',
      'cee-connectors',
      'fused-switched-receptacles',
      'panel-inlets',
      'amaxx-boards'
    ]
  }
];

function orderDiverseBrandProducts(brandProducts, limit = MAX_SHOWCASE_SKUS) {
  if (!brandProducts || brandProducts.length === 0) return [];
  const picked = [];
  const seenIds = new Set();
  const seenGroups = new Set();
  const seenImages = new Set();

  // Prefer priced items with diverse series/productGroup first
  const sorted = [...brandProducts].sort((a, b) => {
    const aHasPrice = Number(a.listPrice || 0) > 0 && !a.priceOnRequest ? 1 : 0;
    const bHasPrice = Number(b.listPrice || 0) > 0 && !b.priceOnRequest ? 1 : 0;
    if (bHasPrice !== aHasPrice) return bHasPrice - aHasPrice;
    return 0;
  });

  // Pass 1: unique group AND unique image
  for (const item of sorted) {
    const key = `${item.makeGroup || ''}::${item.productGroup || ''}`;
    const img = resolveProductImage(item);
    if (!seenGroups.has(key) && !seenImages.has(img)) {
      seenIds.add(item.id);
      seenGroups.add(key);
      seenImages.add(img);
      picked.push(item);
      if (picked.length >= limit) return picked;
    }
  }

  // Pass 2: unique group (even if fallback image repeats when limited assets exist)
  for (const item of sorted) {
    if (seenIds.has(item.id)) continue;
    const key = `${item.makeGroup || ''}::${item.productGroup || ''}`;
    if (!seenGroups.has(key)) {
      seenIds.add(item.id);
      seenGroups.add(key);
      picked.push(item);
      if (picked.length >= limit) return picked;
    }
  }

  // Pass 3: remaining products up to showcase limit
  for (const item of sorted) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      picked.push(item);
      if (picked.length >= limit) break;
    }
  }
  return picked;
}

function BrandShowcases({
  products = [],
  brandCategories = {},
  wishlistIds = [],
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
  onSelectBrand,
  onSelectCategory
}) {
  const [brandsRevealRef, brandsRevealed] = useReveal();
  const productsPerSlide = useProductsPerSlide();
  const [selectedCatByBrand, setSelectedCatByBrand] = useState({
    lapp: 'power-and-control-cables',
    eaton: 'contactors',
    partex: 'marking-machines',
    mennekes: 'cee-panel-receptacles'
  });
  const [pageByBrand, setPageByBrand] = useState({});
  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);

  const brandData = useMemo(() => {
    const map = {};
    ['lapp', 'eaton', 'partex', 'mennekes'].forEach((bId) => {
      const bProducts = products.filter((p) => resolveBrandId(p.make) === bId);
      const bCats = brandCategories?.[bId] || [];
      const catCounts = {};
      const catProductsMap = {};
      bCats.forEach((cat) => {
        const matched = bProducts.filter((p) => doesProductMatchCategory(p, bId, cat));
        catCounts[cat.id] = matched.length;
        catProductsMap[cat.id] = orderDiverseBrandProducts(matched);
      });
      map[bId] = {
        totalSkus: bProducts.length,
        featuredSkus: orderDiverseBrandProducts(bProducts),
        categories: bCats,
        catCounts,
        catProductsMap
      };
    });
    return map;
  }, [products, brandCategories]);

  return (
    <div className="max-w-[1440px] mx-auto w-full px-3 md:px-5 pt-2 pb-4 space-y-4">
      {/* Original Two-Pane Category & Brand Spotlight Sections (No Auto-Scroll, Load More +4) */}
      {SPOTLIGHT_SECTIONS.map((sec, brandIdx) => {
        const bMeta = BRAND_META[sec.brandId];
        const data = brandData[sec.brandId] || {
          totalSkus: 0,
          featuredSkus: [],
          categories: [],
          catCounts: {},
          catProductsMap: {}
        };
        const orderedCats = [
          ...sec.featuredCats.map((catId) => data.categories.find((c) => c.id === catId)).filter(Boolean),
          ...data.categories.filter((c) => !sec.featuredCats.includes(c.id))
        ];
        const relatedCats = orderedCats.slice(0, 6);

        const defaultCatId = relatedCats[0]?.id || data.categories[0]?.id || null;
        const activeCatId = selectedCatByBrand[sec.brandId] || defaultCatId;
        const activeCatObj =
          relatedCats.find((c) => c.id === activeCatId) ||
          data.categories.find((c) => c.id === activeCatId) ||
          relatedCats[0] ||
          null;
        const allCategorySkus = activeCatObj
          ? data.catProductsMap?.[activeCatObj.id] || []
          : data.featuredSkus;

        const totalProducts = allCategorySkus.length;
        const totalPages = Math.max(1, Math.ceil(totalProducts / productsPerSlide));
        const currentPage = Math.min(pageByBrand[sec.brandId] || 0, totalPages - 1);
        const startIdx = currentPage * productsPerSlide;
        const endIdx = Math.min(startIdx + productsPerSlide, totalProducts);
        const slides = [];
        for (let i = 0; i < totalProducts; i += productsPerSlide) {
          slides.push(allCategorySkus.slice(i, i + productsPerSlide));
        }
        const canPrev = currentPage > 0;
        const canNext = currentPage < totalPages - 1;
        const slideGridCols =
          productsPerSlide === 4
            ? 'grid-cols-4'
            : productsPerSlide === 2
              ? 'grid-cols-2'
              : 'grid-cols-1';
        const rangeLabel =
          startIdx + 1 === endIdx ? `${startIdx + 1}` : `${startIdx + 1}–${endIdx}`;

        const accentColor = BRAND_ACCENT_COLORS[sec.brandId] || '#d9232d';
        const theme = BRAND_PASTEL_THEMES[sec.brandId] || BRAND_PASTEL_THEMES.lapp;

        return (
          <RevealBrandSection
            key={sec.brandId}
            id={`brand-${sec.brandId}`}
            className={`ecom-section ${theme.sectionBg} relative overflow-hidden p-3.5 sm:p-4 md:p-5 scroll-mt-24`}
          >
            {/* Top 3px OEM Brand Accent Stripe (draws across smoothly) */}
            <div
              className="absolute top-0 left-0 right-0 h-[3px] fx-stripe-draw"
              style={{ backgroundColor: accentColor, '--fx-delay': '0ms' }}
            />

            {/* Section Header (original brand logo + title un-blurs smoothly) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/70">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  style={{ '--fx-delay': '70ms' }}
                  className={`fx-icon-pop h-9 px-2.5 rounded-[8px] bg-white border flex items-center justify-center shrink-0 shadow-2xs ${theme.logoBorder}`}
                >
                  <SmartImage
                    src={bMeta.originalLogoImg || bMeta.logoImg}
                    fallbackSrc={bMeta.logoImg}
                    alt={bMeta.makeName}
                    className="h-5 w-auto max-w-[92px] object-contain"
                  />
                </div>
                <h2
                  style={{ '--fx-delay': '100ms' }}
                  className="fx-blur-up text-[16px] sm:text-[18px] font-bold uppercase tracking-wide text-[#1e293b]"
                >
                  {sec.heading}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectBrand?.(sec.brandId)}
                style={{ '--fx-delay': '140ms' }}
                className="fx-stagger-right btn-shine px-4 py-1.5 rounded-[6px] bg-white hover:bg-[#d9232d] border border-[#f5c2c7] text-[#d9232d] hover:text-white text-[12px] font-bold uppercase transition-all duration-200 hover:shadow-sm shrink-0 cursor-pointer"
              >
                VIEW ALL
              </button>
            </div>

            {/* About the Brand Strip (smooth curtain clip-path wipe) */}
            {sec.aboutText && (
              <div
                className="bg-white/75 border-b border-slate-200/70 px-3 sm:px-3.5 py-2.5 mb-3.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2.5 rounded-b-[6px] fx-clip-reveal"
                style={{ '--fx-delay': '160ms' }}
              >
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#1e293b] shrink-0">
                  {sec.aboutLabel || `ABOUT ${bMeta.makeName.toUpperCase()}:`}
                </span>
                <p className="text-[12px] sm:text-[12.5px] leading-relaxed text-[#475569]">
                  {sec.aboutText}
                </p>
              </div>
            )}

            {/* Two-Pane Body: Left Brand + Related Categories Sidebar | Right Horizontal 4-Card Slider (Manual Arrows, No Auto-Scroll) */}
            <div className="flex flex-col lg:flex-row items-stretch gap-3.5 lg:gap-4">
              <div
                style={{ '--fx-delay': '140ms' }}
                className={`fx-stagger-left w-full lg:w-[320px] xl:w-[360px] 2xl:w-[400px] shrink-0 rounded-[10px] border p-3 flex flex-col gap-2.5 ${theme.sidebarBg}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[12.5px] sm:text-[13px] font-bold text-[#1e293b]">
                    Authorized Brand &amp; Subcategories
                  </h3>
                </div>

                {/* Brand Store Card */}
                <button
                  type="button"
                  onClick={() => onSelectBrand?.(sec.brandId)}
                  className="w-full bg-white rounded-[8px] border border-white/90 hover:border-[#d9232d]/60 hover:-translate-y-0.5 shadow-2xs hover:shadow-sm p-2.5 flex items-center justify-between gap-2 text-left transition-all duration-200 cursor-pointer group shrink-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-8 w-14 sm:w-16 rounded-[6px] bg-[#f8fafc] border border-[#e8edf5] p-1 flex items-center justify-center shrink-0">
                      <SmartImage
                        src={bMeta.originalLogoImg || bMeta.logoImg}
                        fallbackSrc={bMeta.logoImg}
                        alt={bMeta.makeName}
                        className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11.5px] sm:text-[12.5px] font-bold text-[#1e293b] group-hover:text-[#d9232d] transition-colors whitespace-normal break-words leading-tight">
                        {bMeta.makeName} Store
                      </div>
                      <div className="text-[10px] sm:text-[10.5px] text-[#64748b] leading-tight mt-0.5">{data.totalSkus} Genuine SKUs</div>
                    </div>
                  </div>
                  <span className="text-[10.5px] sm:text-[11px] font-bold text-[#086ac9] group-hover:translate-x-0.5 transition-transform shrink-0 whitespace-nowrap">
                    Browse range →
                  </span>
                </button>

                {/* Related Subcategory Tiles (2x3 / 2x2 original sidebar grid) */}
                <div
                  className={`flex-1 min-w-0 grid ${relatedCats.length <= 4 ? 'grid-cols-2' : 'grid-cols-3'
                    } lg:grid-rows-2 gap-2`}
                >
                  {relatedCats.map((cat, catIdx) => {
                    const catImg = resolveCategoryImage(sec.brandId, cat);
                    const catCount = data.catCounts?.[cat.id] ?? 0;
                    const seriesMeta = CATEGORY_SERIES_LABELS[sec.brandId]?.[cat.id];
                    const isCustomPair = typeof seriesMeta === 'object' && seriesMeta !== null;
                    const seriesLabel = isCustomPair ? seriesMeta.top : seriesMeta;
                    const tileTitle = isCustomPair && seriesMeta.bottom ? seriesMeta.bottom : cat.name;
                    const isActiveCat = activeCatObj?.id === cat.id;
                    const tileCols = relatedCats.length <= 4 ? 2 : 3;
                    const diagWave = Math.floor(catIdx / tileCols) + (catIdx % tileCols);
                    return (
                      <div
                        key={cat.id}
                        style={{ '--fx-delay': `${210 + diagWave * 65}ms` }}
                        className="fx-zoom-pop h-full min-w-0"
                      >
                        <button
                          type="button"
                          aria-pressed={isActiveCat}
                          onClick={() => {
                            if (activeCatObj?.id === cat.id) return;
                            setSelectedCatByBrand((prev) => ({
                              ...prev,
                              [sec.brandId]: cat.id
                            }));
                            setPageByBrand((prev) => ({
                              ...prev,
                              [sec.brandId]: 0
                            }));
                          }}
                          style={
                            isActiveCat
                              ? {
                                borderColor: accentColor,
                                boxShadow: `0 0 0 1.5px ${accentColor}, 0 6px 16px -4px rgba(15,23,42,0.14)`
                              }
                              : undefined
                          }
                          className={`w-full h-full min-w-0 relative rounded-[8px] border px-1.5 py-2 flex flex-col items-center justify-start text-center transition-all duration-200 group cursor-pointer ${isActiveCat
                            ? 'bg-white'
                            : 'bg-white/95 hover:bg-white border-white/90 hover:border-[#d9232d]/60 shadow-2xs hover:shadow-sm'
                            }`}
                        >
                          {isActiveCat && (
                            <span
                              className="absolute top-0 left-2 right-2 h-[2.5px] rounded-b-full"
                              style={{ backgroundColor: accentColor }}
                            />
                          )}
                          <div className="relative w-full h-[72px] sm:h-[78px] xl:h-[84px] shrink-0 rounded-[6px] bg-white border border-[#edf1f7] p-1 flex items-center justify-center mb-1.5 overflow-hidden">
                            <SmartImage
                              src={catImg}
                              alt={cat.name}
                              loading="lazy"
                              className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <div className="w-full min-w-0 flex-1 flex flex-col items-center justify-start gap-0.5">
                            {seriesLabel && (
                              <div className="w-full min-w-0 min-h-[22px] sm:min-h-[24px] flex items-center justify-center">
                                <span
                                  className={`text-[8.5px] sm:text-[9px] font-extrabold leading-[1.2] whitespace-normal break-words [overflow-wrap:anywhere] ${isCustomPair ? '' : 'uppercase tracking-wide'
                                    }`}
                                  style={{ color: accentColor }}
                                >
                                  {seriesLabel}
                                </span>
                              </div>
                            )}
                            <div className="w-full min-w-0 min-h-[22px] sm:min-h-[24px] flex items-start justify-center">
                              <span
                                className={`text-[9px] sm:text-[9.5px] leading-[1.2] whitespace-normal break-words [overflow-wrap:anywhere] transition-colors ${isActiveCat
                                  ? 'font-bold text-[#0f172a]'
                                  : 'font-semibold text-[#1e293b] group-hover:text-[#d9232d]'
                                  }`}
                              >
                                {tileTitle}
                              </span>
                            </div>
                            {!seriesLabel && (
                              <span className="text-[9px] sm:text-[9.5px] text-[#64748b] mt-0.5">{catCount} SKUs</span>
                            )}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Live Product Cards (No Auto-Scroll, Sideways 4-Card Paging with Arrows) */}
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                {totalProducts > 0 ? (
                  <>
                    <div className="relative flex-1 flex items-stretch group/slider">
                      {totalPages > 1 && (
                        <button
                          type="button"
                          disabled={!canPrev}
                          onClick={() =>
                            setPageByBrand((prev) => ({
                              ...prev,
                              [sec.brandId]: Math.max(0, currentPage - 1)
                            }))
                          }
                          aria-label={`Previous products in ${bMeta.makeName}`}
                          className={`absolute ${
                            MOBILE_TWO_CARDS_PER_SLIDE
                              ? 'left-1 sm:left-1.5 top-[64px] sm:top-[104px] w-7 h-9 sm:w-8 sm:h-10'
                              : 'left-1.5 top-[92px] sm:top-[104px] w-8 h-10'
                          } -translate-y-1/2 z-20 md:w-9 md:h-11 rounded-[8px] bg-white/90 hover:bg-[#d9232d] text-[#1e293b] hover:text-white border border-slate-300 hover:border-[#d9232d] shadow-md flex items-center justify-center transition-all duration-200 opacity-90 md:opacity-0 md:pointer-events-none md:group-hover/slider:opacity-95 md:group-hover/slider:pointer-events-auto md:focus-visible:opacity-95 md:focus-visible:pointer-events-auto disabled:!opacity-0 disabled:!pointer-events-none cursor-pointer`}
                        >
                          <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" />
                        </button>
                      )}

                      <div className="w-full overflow-hidden">
                        <div
                          className="flex items-stretch h-full transition-transform duration-400 ease-out"
                          style={{ transform: `translate3d(-${currentPage * 100}%, 0, 0)` }}
                        >
                          {slides.map((slideItems, slideIdx) => {
                            const shouldMount = Math.abs(slideIdx - currentPage) <= 1;
                            if (!shouldMount) {
                              return (
                                <div
                                  key={`${sec.brandId}-${activeCatObj?.id || 'default'}-${productsPerSlide}-slide-${slideIdx}`}
                                  aria-hidden="true"
                                  className="w-full shrink-0"
                                />
                              );
                            }
                            return (
                              <div
                                key={`${sec.brandId}-${activeCatObj?.id || 'default'}-${productsPerSlide}-slide-${slideIdx}`}
                                className={`w-full shrink-0 grid ${slideGridCols} ${
                                  MOBILE_TWO_CARDS_PER_SLIDE ? 'gap-2 sm:gap-3' : 'gap-3'
                                } items-stretch px-0.5 py-0.5`}
                              >
                                {slideItems.map((prod, itemIdx) => {
                                  const cardFx = brandIdx % 2 === 0 ? 'fx-tilt-in' : 'fx-stagger-right';
                                  return (
                                    <div
                                      key={`${prod.id || prod.partNo}-${slideIdx}-${itemIdx}`}
                                      style={
                                        slideIdx === 0
                                          ? { '--fx-delay': `${200 + itemIdx * 85}ms` }
                                          : undefined
                                      }
                                      className={slideIdx === 0 ? `${cardFx} h-full` : 'h-full'}
                                    >
                                      <ProductCard
                                        product={prod}
                                        accentColor={accentColor}
                                        eagerImage={slideIdx === 0}
                                        isWishlisted={wishlistSet.has(prod.partNo || prod.id)}
                                        onToggleWishlist={onToggleWishlist}
                                        onSelectProduct={onSelectProduct}
                                        onAddToCart={onAddToCart}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {totalPages > 1 && (
                        <button
                          type="button"
                          disabled={!canNext}
                          onClick={() =>
                            setPageByBrand((prev) => ({
                              ...prev,
                              [sec.brandId]: Math.min(totalPages - 1, currentPage + 1)
                            }))
                          }
                          aria-label={`Next ${productsPerSlide === 1 ? 'product' : `${productsPerSlide} products`} in ${bMeta.makeName}`}
                          className={`absolute ${
                            MOBILE_TWO_CARDS_PER_SLIDE
                              ? 'right-1 sm:right-1.5 top-[64px] sm:top-[104px] w-7 h-9 sm:w-8 sm:h-10'
                              : 'right-1.5 top-[92px] sm:top-[104px] w-8 h-10'
                          } -translate-y-1/2 z-20 md:w-9 md:h-11 rounded-[8px] bg-white/90 hover:bg-[#d9232d] text-[#1e293b] hover:text-white border border-slate-300 hover:border-[#d9232d] shadow-md flex items-center justify-center transition-all duration-200 opacity-90 md:opacity-0 md:pointer-events-none md:group-hover/slider:opacity-95 md:group-hover/slider:pointer-events-auto md:focus-visible:opacity-95 md:focus-visible:pointer-events-auto disabled:!opacity-0 disabled:!pointer-events-none cursor-pointer`}
                        >
                          <ChevronRight className="w-4 h-4 md:w-5 md:h-5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 px-0.5 text-[12px]">
                      <span className="font-semibold text-[#475569]">
                        Showing {rangeLabel} of {totalProducts} products
                      </span>
                      {totalPages > 1 &&
                        (totalPages <= 6 ? (
                          <div className="flex items-center gap-1.5">
                            {slides.map((_, dotIdx) => (
                              <button
                                key={dotIdx}
                                type="button"
                                onClick={() =>
                                  setPageByBrand((prev) => ({
                                    ...prev,
                                    [sec.brandId]: dotIdx
                                  }))
                                }
                                aria-label={`Show products ${dotIdx * productsPerSlide + 1} to ${Math.min(
                                  (dotIdx + 1) * productsPerSlide,
                                  totalProducts
                                )}`}
                                className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${dotIdx === currentPage
                                  ? 'w-6 bg-[#d9232d]'
                                  : 'w-2 bg-slate-300 hover:bg-slate-400'
                                  }`}
                              />
                            ))}
                          </div>
                        ) : (
                          <span className="font-mono font-bold text-[#1e293b] bg-white border border-slate-200 px-2.5 py-0.5 rounded-full text-[11px]">
                            {currentPage + 1} / {totalPages}
                          </span>
                        ))}
                    </div>
                  </>
                ) : (
                  <div className="flex-1 min-h-[260px] rounded-[10px] bg-white/90 border border-slate-200 p-6 flex flex-col items-center justify-center text-center">
                    <div className="text-[14px] font-bold text-[#1e293b] mb-1">
                      {activeCatObj?.name || bMeta.makeName}
                    </div>
                    <p className="text-[12px] text-[#64748b] max-w-md mb-4">
                      No standard catalog SKUs are listed under this category yet. View details in the brand catalog or select another category.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {defaultCatId && defaultCatId !== activeCatObj?.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCatByBrand((prev) => ({ ...prev, [sec.brandId]: defaultCatId }));
                            setPageByBrand((prev) => ({ ...prev, [sec.brandId]: 0 }));
                          }}
                          className="px-3.5 py-1.5 rounded-[6px] bg-slate-100 hover:bg-slate-200 text-[#1e293b] text-[11.5px] font-bold cursor-pointer"
                        >
                          Show {relatedCats[0]?.name || `${bMeta.makeName} Default`}
                        </button>
                      )}
                      {activeCatObj && (
                        <button
                          type="button"
                          onClick={() => onSelectCategory?.(sec.brandId, activeCatObj.id)}
                          className="px-3.5 py-1.5 rounded-[6px] bg-[#086ac9] hover:bg-[#0654a1] text-white text-[11.5px] font-bold cursor-pointer"
                        >
                          Open Category Page →
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </RevealBrandSection>
        );
      })}

      {/* Featured OEM Brands Strip — 3D Vault Fan-Out + Color-Matched Spotlight */}
      <section
        ref={brandsRevealRef}
        className={`ecom-section bg-gradient-to-br from-[#f3f6fc] via-[#fafbfe] to-[#eef2fb] bg-tech-grid border-[#d8e1f1] relative overflow-hidden p-4 md:p-5 reveal-section ${brandsRevealed ? 'is-revealed' : ''
          }`}
      >
        <div className="absolute top-0 left-0 right-0 h-[3px] spectrum-ribbon fx-stripe-draw" style={{ '--fx-delay': '0ms' }} />
        <div className="flex items-center justify-between pb-3.5 border-b border-[#dde5f2] mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span style={{ '--fx-delay': '70ms' }} className="fx-icon-pop w-9 h-9 rounded-[10px] bg-[#ffe7ea] border border-[#f8c8ce] text-[#d9232d] flex items-center justify-center shrink-0 shadow-2xs">
              <Award className="w-4.5 h-4.5" />
            </span>
            <h2 style={{ '--fx-delay': '100ms' }} className="fx-blur-up text-[16px] sm:text-[18px] font-bold uppercase tracking-wide text-[#1e293b]">
              TOP AUTHORIZED INDUSTRIAL BRANDS
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSelectBrand?.('catalogue')}
            style={{ '--fx-delay': '140ms' }}
            className="fx-stagger-right btn-shine px-4 py-1.5 rounded-[6px] bg-white hover:bg-[#d9232d] border border-[#f5c2c7] text-[#d9232d] hover:text-white text-[12px] font-bold uppercase transition-all duration-200 hover:shadow-sm cursor-pointer shrink-0 shadow-2xs"
          >
            VIEW ALL
          </button>
        </div>

        <div className="brand-vault-grid grid grid-cols-2 sm:grid-cols-4 gap-3">
          {['lapp', 'eaton', 'partex', 'mennekes'].map((bId, idx) => {
            const bMeta = BRAND_META[bId];
            const skuCount = brandData[bId]?.totalSkus || 0;
            const accent = BRAND_ACCENT_COLORS[bId] || '#d9232d';
            const centerDist = Math.abs(idx - 1.5);
            const fanClass =
              idx < 2 ? 'fx-vault-left' : 'fx-vault-right';
            return (
              <div
                key={bId}
                style={{ '--fx-delay': `${110 + centerDist * 105}ms` }}
                className={`${fanClass} brand-vault-item h-full`}
              >
                <button
                  type="button"
                  onClick={() => onSelectBrand?.(bId)}
                  style={{ '--brand-accent': accent }}
                  className="brand-vault-card w-full h-full bg-white/95 hover:bg-white border border-[#e3e9f3] rounded-[12px] relative overflow-hidden p-4 flex flex-col items-center justify-center text-center cursor-pointer group hover:-translate-y-1.5 hover:scale-[1.02]"
                >
                  <div
                    className="absolute top-0 left-0 right-0 h-[3px] opacity-85 group-hover:opacity-100 transition-opacity"
                    style={{ backgroundColor: accent }}
                  />
                  <div className="relative h-16 w-full rounded-[8px] bg-white border border-[#e7edf7] flex items-center justify-center p-2 mb-2.5 overflow-hidden group-hover:shadow-inner transition-shadow duration-300">
                    <span
                      aria-hidden="true"
                      className="fx-vault-sheen"
                      style={{ '--sheen-delay': `${520 + idx * 120}ms` }}
                    />
                    <SmartImage
                      src={bMeta.originalLogoImg || bMeta.logoImg}
                      fallbackSrc={bMeta.logoImg}
                      alt={bMeta.makeName}
                      className="relative z-10 max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-110"
                    />
                  </div>
                  <span className="text-[13.5px] font-bold text-[#1e293b] group-hover:text-[var(--brand-accent)] transition-colors">
                    {bMeta.makeName}
                  </span>
                  <span className="text-[11px] text-[#64748b] whitespace-normal break-words leading-snug mt-0.5">{bMeta.tagline}</span>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                    <span className="tabular-nums text-[10.5px] font-semibold text-[#086ac9] bg-[#e6f1ff] group-hover:bg-[var(--brand-accent)] group-hover:text-white px-2.5 py-0.5 rounded-full transition-colors whitespace-nowrap">
                      <BrandSkuCounter target={skuCount} active={brandsRevealed} durationMs={1050 + idx * 90} />
                    </span>
                    <span className="text-[10.5px] font-bold text-[var(--brand-accent)] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 whitespace-nowrap">
                      Browse range →
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[3px] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out origin-center"
                    style={{ backgroundColor: accent }}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default memo(BrandShowcases);
