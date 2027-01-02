import React, { memo } from 'react';

const PARTNER_CARDS = [
  {
    title: 'LAPP Official Distributor',
    desc: 'Direct from Stuttgart & Bengaluru manufacturing plants. Over 40,000 SKUs in ÖLFLEX, UNITRONIC, SKINTOP, and SILVYN.',
    cardClass: 'from-[#fff7f0] to-[#fffcfa] border-[#f7dac2] border-l-[#FF5900]',
    fx: 'fx-mount-left'
  },
  {
    title: 'EATON Switchgear Partner',
    desc: 'Authorized dealer for NZM MCCB, ACB, VCB, DILM Contactors, and Bussmann High Speed Semiconductor Fuses.',
    cardClass: 'from-[#f1f7ff] to-[#fafcff] border-[#cfe0f7] border-l-[#0065B3]',
    fx: 'fx-mount-right'
  },
  {
    title: 'PARTEX Marking Systems',
    desc: 'Swedish precision wire identification machines, wire markers, cable ties, and heat shrink solutions.',
    cardClass: 'from-[#fffdf0] to-[#fffef8] border-[#f2df94] border-l-[#D97706]',
    fx: 'fx-mount-left'
  },
  {
    title: 'MENNEKES Industrial Plugs',
    desc: 'German engineered CEE plugs, receptacles, switched and interlocked sockets, and AMAXX modular units.',
    cardClass: 'from-[#fff2f3] to-[#fffafa] border-[#f4cbd0] border-l-[#d9232d]',
    fx: 'fx-mount-right'
  }
];

function AboutPage() {
  return (
    <div className="max-w-[1440px] mx-auto w-full py-6 px-3 md:px-5 space-y-5">
      <div className="ecom-section bg-gradient-to-br from-[#f8faff] via-[#ffffff] to-[#fff5f7] relative overflow-hidden p-6 sm:p-8 space-y-4">
        <div className="absolute top-0 left-0 right-0 h-[3px] spectrum-ribbon fx-mount-stripe" style={{ '--fx-delay': '0ms' }} />
        <span
          style={{ '--fx-delay': '50ms' }}
          className="fx-mount-zoom inline-block text-[11px] font-bold uppercase tracking-wider text-[#d9232d] bg-[#fae0e1]/75 px-2.5 py-1 rounded-[4px]"
        >
          33+ Years Engineering Excellence
        </span>
        <h1
          style={{ '--fx-delay': '100ms' }}
          className="fx-mount-blur text-[22px] sm:text-[26px] font-bold text-[#1e293b]"
        >
          About Siddhi Kabel Corporation Pvt Ltd
        </h1>
        <p
          style={{ '--fx-delay': '150ms' }}
          className="fx-mount-up text-[13.5px] text-[#526075] leading-relaxed"
        >
          Headquartered in Banashankari 3rd Stage, Bengaluru, Siddhi Kabel Corporation Pvt Ltd has been an authorized
          stockist and technology partner for premier international electrical and industrial automation manufacturers
          for over 33 years.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {PARTNER_CARDS.map((card, idx) => (
            <div
              key={card.title}
              style={{ '--fx-delay': `${180 + idx * 80}ms` }}
              className={`${card.fx} card-sheen bg-tech-grid p-4 bg-gradient-to-br ${card.cardClass} rounded-[10px] border border-l-4 hover:-translate-y-1 hover:shadow-md transition-transform duration-200`}
            >
              <h3 className="font-bold text-[#1e293b] text-[14px]">{card.title}</h3>
              <p className="text-[12.5px] text-[#526075] mt-1 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default memo(AboutPage);
