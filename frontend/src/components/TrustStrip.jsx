import React, { useEffect, useState, memo } from 'react';
import { ShieldCheck, Award, Zap, CheckCircle2 } from 'lucide-react';
import useReveal from '../hooks/useReveal';

function useCountUp(target, active, durationMs = 1100) {
  const [value, setValue] = useState(active ? target : 0);

  useEffect(() => {
    if (!active) return undefined;
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setValue(target);
      return undefined;
    }

    let rafId = null;
    const startTs = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [target, active, durationMs]);

  return value;
}

function TrustStrip() {
  const [revealRef, revealed] = useReveal(0.12);
  const yearsCount = useCountUp(33, revealed, 1150);

  const items = [
    {
      icon: ShieldCheck,
      title: `${yearsCount}+ Years Engineering Expertise`,
      desc: 'End-to-end industrial electrical, automation & switchgear solutions.',
      accent: '#d9232d',
      ringClass: 'border-[#f5c2c7]',
      liveDot: false
    },
    {
      icon: Award,
      title: 'Authorized Multi-Brand Stockist',
      desc: 'Direct OEM distributor for Lapp, Eaton, Partex & Mennekes.',
      accent: '#086ac9',
      ringClass: 'border-[#bfdbfe]',
      liveDot: false
    },
    {
      icon: Zap,
      title: 'Fast Pan-India Dispatch',
      desc: 'Extensive Bengaluru inventory with pan-India dispatch.',
      accent: '#f97316',
      ringClass: 'border-[#fed7aa]',
      liveDot: true
    },
    {
      icon: CheckCircle2,
      title: '100% Genuine & GST Invoiced',
      desc: 'Authentic OEM products with full business GST tax credit.',
      accent: '#16a34a',
      ringClass: 'border-[#bbf7d0]',
      liveDot: false
    }
  ];

  return (
    <div
      ref={revealRef}
      className={`max-w-[1440px] mx-auto w-full px-3 md:px-5 pt-2 reveal-section ${revealed ? 'is-revealed' : ''}`}
    >
      <div className="ecom-section bg-gradient-to-r from-[#f1f6ff] via-[#fff5f6] to-[#f1fbf5] border-[#dce4f0] relative overflow-hidden">
        {/* Top multi-brand accent ribbon drawing left -> right */}
        <div
          className="absolute top-0 left-0 right-0 h-[3px] spectrum-ribbon fx-stripe-draw z-10"
          style={{ '--fx-delay': '0ms' }}
        />

        {/* One-shot diagonal spotlight sweep after cards lock in */}
        <div className="fx-beam-sweep" aria-hidden="true" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#e2e8f2]">
          {items.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                style={{ '--fx-delay': `${90 + idx * 115}ms` }}
                className="fx-trust-card relative flex items-center gap-3.5 px-4 py-4 hover:bg-white/85 transition-colors duration-200 group cursor-default overflow-hidden"
              >
                {/* Orbital dashed ring + animated icon badge */}
                <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className={`fx-orbit-ring absolute inset-0 rounded-full border border-dashed opacity-70 group-hover:opacity-100 ${item.ringClass}`}
                    style={{ borderColor: item.accent }}
                  />
                  <div
                    style={{
                      '--fx-delay': `${180 + idx * 115}ms`,
                      color: item.accent
                    }}
                    className={`fx-icon-pop relative w-9.5 h-9.5 rounded-full bg-white border ${item.ringClass} flex items-center justify-center shadow-xs group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-200`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                    {item.liveDot && (
                      <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#f97316] opacity-75" />
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#f97316] border border-white" />
                      </span>
                    )}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-[13px] font-bold text-[#1e293b] group-hover:text-[#0f172a] transition-colors whitespace-normal break-words leading-snug tabular-nums">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-[#526075] leading-snug mt-0.5 whitespace-normal break-words">{item.desc}</p>
                </div>

                {/* Growing center-out colored bottom bar on hover */}
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-[2.5px] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out origin-center"
                  style={{ backgroundColor: item.accent }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default memo(TrustStrip);
