/**
 * Illustrated product images for the demo catalog (vector, no external files).
 * Each key maps to an SVG drawing of the part. Production data would point to
 * real photographs (e.g. product.imageUrl) — see H.productImage() below.
 */
window.H = window.H || {};

(function () {
  const DEFS = `
  <defs>
    <linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f7"/><stop offset=".5" stop-color="#b8c2cf"/><stop offset="1" stop-color="#7d8899"/></linearGradient>
    <linearGradient id="mh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d8899"/><stop offset=".45" stop-color="#eef2f7"/><stop offset="1" stop-color="#8b96a6"/></linearGradient>
    <linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5566"/><stop offset="1" stop-color="#1f2733"/></linearGradient>
    <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fc1ff"/><stop offset="1" stop-color="#0a6fd6"/></linearGradient>
    <linearGradient id="bh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a5bb5"/><stop offset=".45" stop-color="#4cc8ff"/><stop offset="1" stop-color="#0a5bb5"/></linearGradient>
    <linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a6b"/><stop offset="1" stop-color="#c62f2f"/></linearGradient>
    <linearGradient id="y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd86b"/><stop offset="1" stop-color="#e09b12"/></linearGradient>
    <radialGradient id="g" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#dfeaf7"/><stop offset="1" stop-color="#9fb4cc"/></radialGradient>
    <filter id="s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0b1e3a" flood-opacity=".22"/></filter>
  </defs>`;

  const shadow = `<ellipse cx="120" cy="160" rx="78" ry="8" fill="#0b1e3a" opacity=".08"/>`;

  const art = {
    'brake-pad': `
      <g filter="url(#s)">
        <path d="M40 70 Q120 30 200 70 L196 92 Q120 58 44 92Z" fill="url(#mh)"/>
        <path d="M52 86 Q120 56 188 86 L184 116 Q120 92 56 116Z" fill="url(#d)"/>
        <path d="M46 104 Q120 72 194 104 L190 128 Q120 98 50 128Z" fill="url(#mh)" opacity=".95"/>
        <path d="M58 120 Q120 92 182 120 L178 146 Q120 122 62 146Z" fill="url(#d)"/>
        <circle cx="60" cy="80" r="4" fill="#5b6676"/><circle cx="180" cy="80" r="4" fill="#5b6676"/>
      </g>`,
    'brake-disc': `
      <g filter="url(#s)">
        <circle cx="120" cy="88" r="66" fill="url(#mh)"/>
        <circle cx="120" cy="88" r="62" fill="none" stroke="#6f7b8c" stroke-width="1.5" opacity=".6"/>
        ${[0,40,80,120,160,200,240,280,320].map(a=>`<path d="M120 88 L${120+58*Math.cos(a*Math.PI/180)} ${88+58*Math.sin(a*Math.PI/180)}" stroke="#8b96a6" stroke-width="1" opacity=".35"/>`).join('')}
        <circle cx="120" cy="88" r="30" fill="url(#b)"/>
        <circle cx="120" cy="88" r="11" fill="#14304f"/>
        ${[0,72,144,216,288].map(a=>`<circle cx="${120+20*Math.cos(a*Math.PI/180)}" cy="${88+20*Math.sin(a*Math.PI/180)}" r="3.4" fill="#e9f5ff"/>`).join('')}
      </g>`,
    'oil-filter': `
      <g filter="url(#s)">
        <rect x="78" y="40" width="84" height="104" rx="10" fill="url(#bh)"/>
        <rect x="74" y="34" width="92" height="16" rx="5" fill="url(#mh)"/>
        <rect x="74" y="136" width="92" height="12" rx="5" fill="url(#mh)"/>
        <rect x="88" y="70" width="64" height="40" rx="6" fill="#fff" opacity=".92"/>
        <rect x="96" y="80" width="48" height="6" rx="3" fill="#0a6fd6"/>
        <rect x="96" y="92" width="32" height="5" rx="2.5" fill="#9fb4cc"/>
        ${[0,1,2,3,4,5,6,7].map(i=>`<rect x="${80+i*10.5}" y="36" width="3" height="12" fill="#7d8899" opacity=".6"/>`).join('')}
      </g>`,
    'air-filter': `
      <g filter="url(#s)">
        <rect x="34" y="52" width="172" height="80" rx="10" fill="url(#d)"/>
        <rect x="44" y="60" width="152" height="64" rx="4" fill="#f3f6fa"/>
        ${Array.from({length:19},(_,i)=>`<path d="M${48+i*8} 62 L${52+i*8} 122 L${56+i*8} 62" fill="none" stroke="#c9d3df" stroke-width="2"/>`).join('')}
        <rect x="34" y="52" width="172" height="8" rx="4" fill="#0a6fd6" opacity=".85"/>
      </g>`,
    'cabin-filter': `
      <g filter="url(#s)">
        <rect x="48" y="58" width="144" height="70" rx="6" fill="#fff" stroke="#c9d3df" stroke-width="2"/>
        ${Array.from({length:17},(_,i)=>`<path d="M${54+i*8} 60 L${58+i*8} 126 L${62+i*8} 60" fill="none" stroke="#7fd3a8" stroke-width="2"/>`).join('')}
        <rect x="48" y="58" width="144" height="6" fill="#2fae6b" opacity=".8"/>
      </g>`,
    'spark-plug': `
      <g filter="url(#s)" transform="rotate(-35 120 90)">
        <rect x="112" y="18" width="16" height="16" rx="3" fill="url(#mh)"/>
        <rect x="106" y="34" width="28" height="52" rx="8" fill="#fbfdff" stroke="#c9d3df"/>
        ${[0,1,2,3].map(i=>`<rect x="106" y="${40+i*10}" width="28" height="3" fill="#dde5ef"/>`).join('')}
        <rect x="100" y="86" width="40" height="20" rx="3" fill="url(#mh)"/>
        <rect x="108" y="106" width="24" height="32" fill="url(#mh)"/>
        ${[0,1,2,3,4,5].map(i=>`<rect x="106" y="${108+i*5}" width="28" height="2" fill="#7d8899"/>`).join('')}
        <path d="M118 138 v12 h10" fill="none" stroke="#6f7b8c" stroke-width="4" stroke-linecap="round"/>
      </g>`,
    'shock': `
      <g filter="url(#s)" transform="rotate(-20 120 90)">
        <rect x="112" y="10" width="16" height="40" rx="4" fill="url(#mh)"/>
        <rect x="102" y="46" width="36" height="104" rx="8" fill="url(#bh)"/>
        <circle cx="120" cy="12" r="9" fill="none" stroke="#6f7b8c" stroke-width="5"/>
        <circle cx="120" cy="158" r="9" fill="none" stroke="#6f7b8c" stroke-width="5"/>
        ${[0,1,2,3,4,5,6].map(i=>`<path d="M92 ${56+i*13} Q120 ${48+i*13} 148 ${62+i*13}" fill="none" stroke="#d44a3a" stroke-width="5" stroke-linecap="round"/>`).join('')}
      </g>`,
    'battery': `
      <g filter="url(#s)">
        <rect x="46" y="56" width="148" height="92" rx="10" fill="url(#d)"/>
        <rect x="46" y="50" width="148" height="18" rx="6" fill="#2a3442"/>
        <rect x="66" y="36" width="20" height="16" rx="3" fill="url(#r)"/>
        <rect x="154" y="36" width="20" height="16" rx="3" fill="url(#mh)"/>
        <rect x="62" y="84" width="116" height="40" rx="6" fill="url(#b)"/>
        <path d="M118 90 l-12 18 h10 l-4 12 l14 -20 h-10z" fill="#fff"/>
        <text x="76" y="64" font-size="14" fill="#ff8a7a" font-family="Arial" font-weight="700">+</text>
        <text x="160" y="64" font-size="14" fill="#cfd6df" font-family="Arial" font-weight="700">−</text>
      </g>`,
    'headlight': `
      <g filter="url(#s)">
        <path d="M30 70 Q40 40 110 40 L196 48 Q214 60 210 96 Q204 132 150 140 L64 138 Q30 132 30 100Z" fill="url(#d)"/>
        <path d="M40 74 Q48 50 110 50 L190 56 Q204 66 200 96 Q194 126 150 130 L66 128 Q40 124 40 100Z" fill="url(#g)" opacity=".95"/>
        <circle cx="86" cy="90" r="26" fill="#eaf4ff" stroke="#9fb4cc" stroke-width="3"/>
        <circle cx="86" cy="90" r="12" fill="url(#b)"/>
        <circle cx="152" cy="92" r="20" fill="#eaf4ff" stroke="#9fb4cc" stroke-width="3"/>
        <circle cx="152" cy="92" r="8" fill="#c9d3df"/>
        <path d="M58 122 Q120 116 182 112" stroke="#3fc1ff" stroke-width="4" stroke-linecap="round"/>
      </g>`,
    'radiator': `
      <g filter="url(#s)">
        <rect x="30" y="44" width="22" height="100" rx="5" fill="url(#d)"/>
        <rect x="188" y="44" width="22" height="100" rx="5" fill="url(#d)"/>
        <rect x="52" y="50" width="136" height="88" fill="url(#m)"/>
        ${Array.from({length:22},(_,i)=>`<rect x="${54+i*6.1}" y="52" width="2" height="84" fill="#6f7b8c" opacity=".55"/>`).join('')}
        <rect x="196" y="32" width="10" height="16" rx="3" fill="url(#mh)"/>
        <circle cx="41" cy="140" r="6" fill="url(#mh)"/>
      </g>`,
    'belt': `
      <g filter="url(#s)">
        <rect x="36" y="44" width="168" height="96" rx="48" fill="none" stroke="#1f2733" stroke-width="16"/>
        <rect x="36" y="44" width="168" height="96" rx="48" fill="none" stroke="#4a5566" stroke-width="4" stroke-dasharray="3 5"/>
        <circle cx="84" cy="92" r="20" fill="url(#mh)"/><circle cx="84" cy="92" r="6" fill="#5b6676"/>
        <circle cx="156" cy="92" r="20" fill="url(#mh)"/><circle cx="156" cy="92" r="6" fill="#5b6676"/>
      </g>`,
    'clutch': `
      <g filter="url(#s)">
        <circle cx="120" cy="90" r="64" fill="url(#d)"/>
        <circle cx="120" cy="90" r="56" fill="#c78a4a"/>
        ${Array.from({length:16},(_,i)=>{const a=i*22.5*Math.PI/180;return `<path d="M${120+36*Math.cos(a)} ${90+36*Math.sin(a)} L${120+56*Math.cos(a)} ${90+56*Math.sin(a)}" stroke="#8a5a2a" stroke-width="2"/>`}).join('')}
        <circle cx="120" cy="90" r="34" fill="url(#mh)"/>
        ${[0,60,120,180,240,300].map(a=>`<rect x="${120+22*Math.cos(a*Math.PI/180)-7}" y="${90+22*Math.sin(a*Math.PI/180)-4}" width="14" height="8" rx="4" fill="url(#b)"/>`).join('')}
        <circle cx="120" cy="90" r="10" fill="#14304f"/>
      </g>`,
    'bearing': `
      <g filter="url(#s)">
        <circle cx="120" cy="90" r="62" fill="url(#mh)"/>
        <circle cx="120" cy="90" r="46" fill="#2a3442"/>
        ${Array.from({length:12},(_,i)=>{const a=i*30*Math.PI/180;return `<circle cx="${120+40*Math.cos(a)}" cy="${90+40*Math.sin(a)}" r="7.5" fill="url(#m)"/>`}).join('')}
        <circle cx="120" cy="90" r="32" fill="url(#mh)"/>
        <circle cx="120" cy="90" r="20" fill="#f3f6fa"/>
      </g>`,
    'wiper': `
      <g filter="url(#s)">
        <path d="M24 120 Q120 50 216 72" fill="none" stroke="#1f2733" stroke-width="10" stroke-linecap="round"/>
        <path d="M26 128 Q120 58 214 80" fill="none" stroke="#4a5566" stroke-width="3" stroke-linecap="round"/>
        <rect x="104" y="64" width="34" height="14" rx="4" fill="url(#b)" transform="rotate(-14 120 72)"/>
      </g>`,
    'alternator': `
      <g filter="url(#s)">
        <circle cx="128" cy="90" r="56" fill="url(#mh)"/>
        ${Array.from({length:10},(_,i)=>`<rect x="${92+i*7.5}" y="62" width="3.5" height="56" rx="1.5" fill="#5b6676" opacity=".7"/>`).join('')}
        <circle cx="128" cy="90" r="56" fill="none" stroke="#7d8899" stroke-width="4"/>
        <rect x="40" y="76" width="36" height="28" rx="4" fill="url(#d)"/>
        <circle cx="54" cy="90" r="20" fill="url(#d)"/><circle cx="54" cy="90" r="7" fill="url(#mh)"/>
        <rect x="172" y="50" width="16" height="14" rx="3" fill="url(#b)"/>
      </g>`,
    'water-pump': `
      <g filter="url(#s)">
        <path d="M60 60 h96 l24 30 l-24 30 h-96 z" fill="url(#m)"/>
        <circle cx="96" cy="90" r="40" fill="url(#mh)"/>
        <circle cx="96" cy="90" r="28" fill="none" stroke="#6f7b8c" stroke-width="3"/>
        <circle cx="96" cy="90" r="10" fill="url(#b)"/>
        ${[0,90,180,270].map(a=>`<circle cx="${96+20*Math.cos(a*Math.PI/180)}" cy="${90+20*Math.sin(a*Math.PI/180)}" r="3.5" fill="#5b6676"/>`).join('')}
        <rect x="176" y="80" width="30" height="20" rx="6" fill="url(#mh)"/>
      </g>`,
    'sensor': `
      <g filter="url(#s)" transform="rotate(-15 120 90)">
        <rect x="56" y="74" width="54" height="34" rx="8" fill="url(#d)"/>
        <rect x="64" y="82" width="22" height="18" rx="3" fill="#0d1520"/>
        <rect x="110" y="80" width="26" height="22" rx="3" fill="url(#mh)"/>
        <rect x="136" y="84" width="54" height="14" rx="5" fill="url(#bh)"/>
        <rect x="190" y="86" width="12" height="10" rx="3" fill="#6f7b8c"/>
      </g>`,
    'oil-bottle': `
      <g filter="url(#s)">
        <rect x="104" y="22" width="26" height="18" rx="4" fill="url(#y)"/>
        <path d="M78 46 Q78 38 92 38 H150 Q164 38 164 52 V146 Q164 152 156 152 H86 Q78 152 78 146Z" fill="url(#d)"/>
        <rect x="88" y="66" width="66" height="62" rx="6" fill="url(#y)"/>
        <rect x="96" y="80" width="50" height="8" rx="4" fill="#1f2733"/>
        <rect x="96" y="94" width="34" height="6" rx="3" fill="#7a4a06" opacity=".6"/>
        <text x="121" y="121" text-anchor="middle" font-size="13" font-family="Arial" font-weight="700" fill="#1f2733">5W-30</text>
      </g>`,
    'atf-bottle': `
      <g filter="url(#s)">
        <rect x="104" y="22" width="26" height="18" rx="4" fill="url(#r)"/>
        <path d="M78 46 Q78 38 92 38 H150 Q164 38 164 52 V146 Q164 152 156 152 H86 Q78 152 78 146Z" fill="url(#bh)"/>
        <rect x="88" y="66" width="66" height="62" rx="6" fill="#fff"/>
        <rect x="96" y="80" width="50" height="8" rx="4" fill="url(#r)"/>
        <text x="121" y="116" text-anchor="middle" font-size="14" font-family="Arial" font-weight="700" fill="#0b2a4a">ATF</text>
      </g>`,
    'control-arm': `
      <g filter="url(#s)">
        <path d="M44 120 L120 56 L196 120 L170 128 L120 86 L70 128Z" fill="url(#d)"/>
        <circle cx="52" cy="124" r="16" fill="url(#mh)"/><circle cx="52" cy="124" r="7" fill="#1f2733"/>
        <circle cx="188" cy="124" r="16" fill="url(#mh)"/><circle cx="188" cy="124" r="7" fill="#1f2733"/>
        <circle cx="120" cy="56" r="14" fill="url(#b)"/><circle cx="120" cy="56" r="5" fill="#fff"/>
      </g>`,
    'fuel-pump': `
      <g filter="url(#s)">
        <rect x="92" y="36" width="56" height="110" rx="14" fill="url(#mh)"/>
        <rect x="92" y="70" width="56" height="12" fill="url(#b)"/>
        <rect x="108" y="20" width="24" height="18" rx="4" fill="url(#d)"/>
        <rect x="100" y="146" width="40" height="10" rx="4" fill="url(#d)"/>
        <path d="M148 52 h28 v40" fill="none" stroke="#1f2733" stroke-width="5" stroke-linecap="round"/>
      </g>`,
    'ignition-coil': `
      <g filter="url(#s)">
        <rect x="60" y="44" width="120" height="40" rx="8" fill="url(#d)"/>
        <rect x="140" y="52" width="30" height="24" rx="4" fill="#0d1520"/>
        <rect x="88" y="84" width="34" height="56" rx="6" fill="url(#d)"/>
        <rect x="94" y="140" width="22" height="18" rx="4" fill="url(#bh)"/>
        <rect x="70" y="54" width="60" height="6" rx="3" fill="#3fc1ff" opacity=".8"/>
      </g>`,
  };

  const cache = {};
  H.partImage = function (key) {
    if (cache[key]) return cache[key];
    const body = art[key] || art['bearing'];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180">${DEFS}${shadow}${body}</svg>`;
    return (cache[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  };

  /** Resolves the display image for a product (uploaded image wins over illustration). */
  H.productImage = function (p) {
    return (p && p.imageUrl) || H.partImage(p && p.imageKey);
  };

  H.partImageKeys = Object.keys(art);
})();
