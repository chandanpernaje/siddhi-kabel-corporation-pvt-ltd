import React, { memo } from 'react';
import { Heart, ShoppingCart } from 'lucide-react';
import { formatINR } from '../utils/formatters';
import {
  BRAND_META,
  resolveBrandId,
  resolveProductImage,
  getNetPrice,
  isPriceOnRequest,
  normalizeColourDisplay
} from '../utils/productHelpers';
import SmartImage from './SmartImage';

function ProductCard({
  product,
  compact = false,
  layout = 'grid',
  eagerImage = false,
  isWishlisted = false,
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
  accentColor
}) {
  if (!product) return null;

  const brandId = resolveBrandId(product.make);
  const brandMeta = BRAND_META[brandId] || BRAND_META.lapp;
  const resolvedAccent = accentColor || brandMeta.primaryColor || '#d9232d';
  const cardImage = resolveProductImage(product);
  const por = isPriceOnRequest(product);
  const discountPct = Number(product.discount || 0);
  const netPrice = getNetPrice(product);
  const colourLabel = normalizeColourDisplay(product.colour);
  const uomLabel = product.uom || 'M';
  const displayPartNo = product.catalogMarkerGroup ? product.manufacturerVariantName : product.partNo;

  const specChips = [
    product.core && String(product.core).trim(),
    product.crossSection &&
      !String(product.core || '').includes(String(product.crossSection)) &&
      (/^\d/.test(String(product.crossSection).trim()) ? `${product.crossSection} Sqmm` : product.crossSection),
    colourLabel
  ]
    .filter(Boolean)
    .slice(0, 2);

  // Horizontal card layout (Amazon-style side-by-side on mobile, tablet, desktop & TV)
  if (layout === 'list') {
    return (
      <div
        onClick={() => onSelectProduct?.(product)}
        className="ecom-card bg-white p-0 flex flex-row items-stretch cursor-pointer group overflow-hidden"
      >
        <div className="relative w-[124px] sm:w-44 lg:w-48 shrink-0 bg-[#f8fafc] border-r border-[#edf1f7] flex items-center justify-center p-2.5 sm:p-3 overflow-hidden">
          <SmartImage
            src={cardImage}
            fallbackSrc={product.imageSource}
            alt={product.catalogTitle || product.title}
            loading={eagerImage ? 'eager' : 'lazy'}
            decoding="async"
            className="ecom-card-img w-full h-full max-h-[168px] object-contain"
          />
          {discountPct > 0 && !por && (
            <span className="absolute top-2 left-2 px-1.5 py-0.5 bg-[#0a7205] text-white text-[9.5px] font-bold rounded-[4px] shadow-2xs pointer-events-none">
              {discountPct}% OFF
            </span>
          )}
          {onToggleWishlist && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist(product);
              }}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className={`absolute bottom-2 right-2 w-7 h-7 rounded-full border flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                isWishlisted
                  ? 'bg-[#fae0e1] border-[#d9232d]/50 text-[#d9232d]'
                  : 'bg-white/95 border-[#e2e8f2] text-[#94a3b8] hover:text-[#d9232d]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-[#d9232d]' : ''}`} />
            </button>
          )}
        </div>

        <div className="flex-1 min-w-0 p-2.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex-1 min-w-0 space-y-1.5">
            <h3 className="text-[12.5px] sm:text-[14.5px] 2xl:text-[15.5px] font-semibold text-[#0f172a] group-hover:text-[#086ac9] transition-colors leading-[1.32] whitespace-normal break-words">
              {product.catalogTitle || product.title}
            </h3>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] sm:text-[11.5px] text-[#475569]">
              <SmartImage
                src={brandMeta.originalLogoImg || brandMeta.logoImg}
                fallbackSrc={brandMeta.logoImg}
                alt={product.make}
                className="h-3 sm:h-3.5 w-auto max-w-[54px] object-contain shrink-0 mix-blend-multiply"
              />
              <span className="font-sans font-medium tabular-nums text-[#334155] whitespace-normal break-words">
                Part No: {displayPartNo}
              </span>
              {product.makeGroup && (
                <span className="hidden sm:inline text-[#64748b] whitespace-normal break-words">
                  · {product.makeGroup}
                </span>
              )}
            </div>

            {specChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                {specChips.map((chip) => (
                  <span
                    key={chip}
                    className="text-[10px] sm:text-[10.5px] font-medium px-1.5 py-0.5 rounded-[4px] bg-[#f1f5f9] text-[#334155] whitespace-normal break-words leading-tight"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            )}

            {(product.subtitle || product.description) && (
              <p className="hidden sm:block text-[12px] text-[#64748b] whitespace-normal break-words leading-relaxed pt-0.5">
                {product.description || product.subtitle}
              </p>
            )}
          </div>

          <div className="sm:w-48 lg:w-52 shrink-0 sm:border-l sm:border-[#edf1f7] sm:pl-4 flex flex-col justify-center gap-2">
            {por ? (
              <div className="leading-tight">
                <div className="text-[13.5px] sm:text-[15px] font-bold text-[#0f172a]">Price on Request</div>
                <div className="text-[10.5px] text-[#64748b] mt-0.5">Request quote per {uomLabel}</div>
              </div>
            ) : (
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 leading-none">
                  <span className="font-price text-[16px] sm:text-[19px] font-extrabold text-[#0f172a] tabular-nums">
                    {formatINR(netPrice)}
                  </span>
                  <span className="text-[11px] font-semibold text-[#475569]">/ {uomLabel}</span>
                </div>
                {discountPct > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] leading-tight pt-0.5">
                    <span className="text-[#94a3b8] line-through tabular-nums">{formatINR(product.listPrice)}</span>
                    <span className="text-[#0a7205] font-bold">({discountPct}% off)</span>
                  </div>
                )}
                <div className="text-[10.5px] text-[#64748b] leading-tight">+ 18% GST</div>
              </div>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (product.catalogMarkerGroup) onSelectProduct?.(product);
                else onAddToCart?.(product, product.moq || 1);
              }}
              style={{ '--card-accent': resolvedAccent }}
              className="w-full h-[34px] sm:h-[36px] px-3 rounded-[7px] border border-[var(--card-accent)] text-[var(--card-accent)] bg-white group-hover:bg-[var(--card-accent)] group-hover:text-white active:scale-[0.98] text-[11.5px] sm:text-[12px] font-bold uppercase flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shadow-2xs"
            >
              <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
              <span>{product.catalogMarkerGroup ? 'Choose Character' : 'Add to Cart'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Vertical grid/carousel card (tight Amazon-style density, readable text, zero dead vertical gap)
  return (
    <div
      onClick={() => onSelectProduct?.(product)}
      className={`ecom-card bg-white h-full flex flex-col p-0 relative group cursor-pointer overflow-hidden ${
        compact ? 'w-[172px] sm:w-[205px] shrink-0 snap-start' : 'w-full'
      }`}
    >
      {/* Top-Left Choice / Offer Badge */}
      {(product.catalogMarkerCharacterCount > 0 || (discountPct > 0 && !por)) && (
        <div className="absolute top-2 left-2 z-10 flex flex-col gap-1 pointer-events-none">
          {product.catalogMarkerCharacterCount > 0 && (
            <span className="px-1.5 py-0.5 bg-[#086ac9] text-white text-[9.5px] font-bold rounded-[4px] shadow-2xs">
              {product.catalogMarkerCharacterCount} choices
            </span>
          )}
          {discountPct > 0 && !por && (
            <span className="px-1.5 py-0.5 bg-[#0a7205] text-white text-[9.5px] font-bold rounded-[4px] shadow-2xs">
              {discountPct}% OFF
            </span>
          )}
        </div>
      )}

      {/* Wishlist Heart Button */}
      {onToggleWishlist && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          title={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
          className={`absolute top-2 right-2 z-10 w-7 h-7 rounded-full border flex items-center justify-center transition-all hover:scale-110 active:scale-90 cursor-pointer shadow-2xs ${
            isWishlisted
              ? 'bg-[#fae0e1] border-[#d9232d]/40 text-[#d9232d]'
              : 'bg-white/95 border-[#e2e8f2] text-[#94a3b8] hover:text-[#d9232d]'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-[#d9232d]' : ''}`} />
        </button>
      )}

      {/* Clean Responsive White Product Image Stage (scales smoothly from mobile to 4K TV) */}
      <div className="w-full aspect-[4/3] sm:aspect-square max-h-[210px] 2xl:max-h-[235px] bg-white border-b border-[#edf1f7] flex items-center justify-center p-2.5 sm:p-3 overflow-hidden shrink-0">
        <SmartImage
          src={cardImage}
          fallbackSrc={product.imageSource}
          alt={product.catalogTitle || product.title}
          loading={eagerImage ? 'eager' : 'lazy'}
          decoding="async"
          className="ecom-card-img w-full h-full object-contain"
        />
      </div>

      {/* Tight Amazon-Density Info Block (price hugs details; button pins straight at bottom) */}
      <div className="flex-1 flex flex-col p-2.5 sm:p-3 2xl:p-3.5 bg-white min-w-0">
        <h4
          title={product.catalogTitle || product.title}
          className="text-[11.5px] sm:text-[12.5px] lg:text-[12.5px] 2xl:text-[13.5px] leading-[1.3] font-bold text-[#0f172a] group-hover:text-[#086ac9] whitespace-normal break-words transition-colors"
        >
          {product.catalogTitle || product.title}
        </h4>

        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0 text-[10px] sm:text-[11px] 2xl:text-[11.5px] text-[#475569]">
          <SmartImage
            src={brandMeta.originalLogoImg || brandMeta.logoImg}
            fallbackSrc={brandMeta.logoImg}
            alt={product.make}
            className="h-3 sm:h-3.5 w-auto max-w-[46px] sm:max-w-[52px] object-contain shrink-0 mix-blend-multiply"
          />
          <span className="font-sans font-medium tabular-nums text-[#334155] whitespace-normal break-words leading-tight min-w-0">
            Part No: {displayPartNo}
          </span>
        </div>

        {specChips.length > 0 && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            {specChips.map((chip) => (
              <span
                key={chip}
                className="text-[9.5px] sm:text-[10.5px] font-medium px-1.5 py-0.5 rounded-[4px] bg-[#f1f5f9] text-[#334155] leading-tight whitespace-normal max-w-full"
              >
                {chip}
              </span>
            ))}
          </div>
        )}

        <div className="mt-2 pt-1.5 border-t border-[#f1f5f9]">
          {por ? (
            <div className="leading-tight">
              <div className="text-[12.5px] sm:text-[13.5px] 2xl:text-[14.5px] font-bold text-[#0f172a]">
                Price on Request
              </div>
              <div className="text-[10px] sm:text-[10.5px] text-[#64748b] mt-0.5">
                Request quote per {uomLabel}
              </div>
            </div>
          ) : (
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-baseline gap-x-1 gap-y-0.5 leading-none">
                <span className="font-price text-[15px] sm:text-[16.5px] 2xl:text-[18px] font-extrabold text-[#0f172a] tabular-nums">
                  {formatINR(netPrice)}
                </span>
                <span className="text-[10.5px] sm:text-[11px] font-semibold text-[#475569]">
                  / {uomLabel}
                </span>
              </div>
              {discountPct > 0 && (
                <div className="flex flex-wrap items-center gap-1 text-[10px] sm:text-[10.5px] leading-tight">
                  <span className="text-[#94a3b8] line-through tabular-nums">{formatINR(product.listPrice)}</span>
                  <span className="font-bold text-[#0a7205]">({discountPct}% off)</span>
                </div>
              )}
              <div className="text-[10px] sm:text-[10.5px] text-[#64748b] leading-tight">+ 18% GST</div>
            </div>
          )}
        </div>

        <div className="mt-auto pt-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (product.catalogMarkerGroup) onSelectProduct?.(product);
              else onAddToCart?.(product, product.moq || 1);
            }}
            style={{ '--card-accent': resolvedAccent }}
            className="w-full h-[34px] sm:h-[36px] 2xl:h-[38px] px-2 rounded-[7px] border border-[var(--card-accent)] text-[var(--card-accent)] bg-white group-hover:bg-[var(--card-accent)] group-hover:text-white active:scale-[0.98] text-[11px] sm:text-[12px] font-bold uppercase flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shadow-2xs"
          >
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
            <span>{product.catalogMarkerGroup ? 'Choose Char' : 'Add to Cart'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(ProductCard);
