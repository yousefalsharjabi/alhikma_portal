/**
 * Lightweight SVG/HTML charts (no external library).
 * Conventions: thin marks, 2px lines, rounded data-ends, recessive grid,
 * hover tooltips on every mark, legend whenever there are ≥ 2 series.
 * Branch palette validated for colour-blind separation (light surface).
 */
window.H = window.H || {};

H.charts = (function () {
  const SERIES = ['#1d8fe0', '#2a4fa8']; // جدة ، الرياض
  const esc = (s) => H.esc(s);
  let tip;

  function tooltip() {
    if (!tip) { tip = document.createElement('div'); tip.className = 'chart-tip'; document.body.appendChild(tip); }
    return tip;
  }
  function showTip(html, x, y) {
    const t = tooltip();
    t.innerHTML = html; t.classList.add('show');
    const r = t.getBoundingClientRect();
    let left = x - r.width / 2; left = Math.max(8, Math.min(window.innerWidth - r.width - 8, left));
    let top = y - r.height - 14; if (top < 8) top = y + 18;
    t.style.left = left + 'px'; t.style.top = top + 'px';
  }
  function hideTip() { if (tip) tip.classList.remove('show'); }

  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }

  /** Re-render on container resize. */
  function responsive(el, draw) {
    draw();
    if (el._ro) el._ro.disconnect();
    let w = el.clientWidth;
    el._ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - w) > 4) { w = el.clientWidth; draw(); } });
    el._ro.observe(el);
  }

  /** Single-series area/line over time with crosshair tooltip. */
  function area(el, data, { format = H.fmt.moneyText, sub, height = 260 } = {}) {
    responsive(el, () => {
      const W = Math.max(280, el.clientWidth), Hh = height;
      const pad = { t: 16, r: 12, b: 32, l: 56 };
      const iw = W - pad.l - pad.r, ih = Hh - pad.t - pad.b;
      const max = niceMax(Math.max(...data.map((d) => d.value)) * 1.08);
      // RTL reading: most recent month on the left edge would confuse; keep time left→right as charts convention
      const x = (i) => pad.l + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw);
      const y = (v) => pad.t + ih - (v / max) * ih;
      const pts = data.map((d, i) => [x(i), y(d.value)]);
      const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      const areaPath = line + ` L${pts[pts.length - 1][0]} ${pad.t + ih} L${pts[0][0]} ${pad.t + ih} Z`;
      const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
      el.innerHTML = `
        <svg class="chart" viewBox="0 0 ${W} ${Hh}" width="100%" height="${Hh}" role="img" aria-label="رسم بياني">
          <defs><linearGradient id="ga-${el.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SERIES[0]}" stop-opacity=".22"/><stop offset="1" stop-color="${SERIES[0]}" stop-opacity="0"/></linearGradient></defs>
          ${ticks.map((t) => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${pad.l - 8}" y="${y(t) + 4}" class="axis" text-anchor="end">${H.fmt.compact(t)}</text>`).join('')}
          ${data.map((d, i) => `<text x="${x(i)}" y="${Hh - 8}" class="axis" text-anchor="middle">${esc(d.label)}</text>`).join('')}
          <path d="${areaPath}" fill="url(#ga-${el.id})"/>
          <path d="${line}" fill="none" stroke="${SERIES[0]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" class="draw"/>
          <line class="xhair" x1="0" x2="0" y1="${pad.t}" y2="${pad.t + ih}" style="opacity:0"/>
          <circle class="hover-dot" r="5" fill="${SERIES[0]}" stroke="#fff" stroke-width="2" style="opacity:0"/>
          <circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="4.5" fill="${SERIES[0]}" stroke="#fff" stroke-width="2"/>
          <rect x="${pad.l}" y="${pad.t}" width="${iw}" height="${ih}" fill="transparent" class="hit"/>
        </svg>`;
      const svg = el.querySelector('svg');
      const hit = svg.querySelector('.hit'), xh = svg.querySelector('.xhair'), dot = svg.querySelector('.hover-dot');
      const move = (ev) => {
        const r = svg.getBoundingClientRect();
        const px = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) * (W / r.width);
        let i = Math.round(((px - pad.l) / iw) * (data.length - 1));
        i = Math.max(0, Math.min(data.length - 1, i));
        xh.setAttribute('x1', pts[i][0]); xh.setAttribute('x2', pts[i][0]); xh.style.opacity = 1;
        dot.setAttribute('cx', pts[i][0]); dot.setAttribute('cy', pts[i][1]); dot.style.opacity = 1;
        const d = data[i];
        showTip(`<b>${esc(d.label)}</b><span>${format(d.value)}</span>${sub ? `<small>${sub(d)}</small>` : ''}`, r.left + pts[i][0] * (r.width / W), r.top + pts[i][1] * (r.height / Hh));
      };
      hit.addEventListener('mousemove', move); hit.addEventListener('touchstart', move, { passive: true });
      hit.addEventListener('mouseleave', () => { xh.style.opacity = 0; dot.style.opacity = 0; hideTip(); });
    });
  }

  /** Grouped columns: data [{label, values:[...]}], series [{name}]. */
  function columns(el, data, series, { format = H.fmt.moneyText, height = 260 } = {}) {
    responsive(el, () => {
      const W = Math.max(280, el.clientWidth), Hh = height;
      const pad = { t: 12, r: 12, b: 32, l: 56 };
      const iw = W - pad.l - pad.r, ih = Hh - pad.t - pad.b;
      const max = niceMax(Math.max(1, ...data.flatMap((d) => d.values)) * 1.08);
      const gw = iw / Math.max(1, data.length);
      const bw = Math.min(22, (gw * 0.7) / series.length);
      const y = (v) => pad.t + ih - (v / max) * ih;
      const ticks = [0, 0.5, 1].map((f) => f * max);
      const r = 4;
      const bar = (x, v, color, di, si) => {
        const h = Math.max(0, pad.t + ih - y(v));
        if (h <= 0) return '';
        const rr = Math.min(r, h, bw / 2), top = y(v);
        return `<path class="bar" data-d="${di}" data-s="${si}" fill="${color}" d="M${x} ${pad.t + ih} V${top + rr} Q${x} ${top} ${x + rr} ${top} H${x + bw - rr} Q${x + bw} ${top} ${x + bw} ${top + rr} V${pad.t + ih} Z"/>`;
      };
      el.innerHTML = `
        ${series.length > 1 ? `<div class="legend">${series.map((s, i) => `<span><i style="background:${SERIES[i]}"></i>${esc(s.name)}</span>`).join('')}</div>` : ''}
        <svg class="chart" viewBox="0 0 ${W} ${Hh}" width="100%" height="${Hh}" role="img">
          ${ticks.map((t) => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${pad.l - 8}" y="${y(t) + 4}" class="axis" text-anchor="end">${H.fmt.compact(t)}</text>`).join('')}
          ${data.map((d, di) => {
            const gx = pad.l + di * gw + (gw - bw * series.length - 2 * (series.length - 1)) / 2;
            return d.values.map((v, si) => bar(gx + si * (bw + 2), v, SERIES[si], di, si)).join('') +
              `<rect x="${pad.l + di * gw}" y="${pad.t}" width="${gw}" height="${ih}" fill="transparent" class="hit" data-d="${di}"/>` +
              `<text x="${pad.l + di * gw + gw / 2}" y="${Hh - 8}" class="axis" text-anchor="middle">${esc(d.label)}</text>`;
          }).join('')}
        </svg>`;
      el.querySelectorAll('.hit').forEach((h) => {
        h.addEventListener('mousemove', (ev) => {
          const d = data[Number(h.dataset.d)];
          el.querySelectorAll('.bar').forEach((b) => b.classList.toggle('dim', b.dataset.d !== h.dataset.d));
          showTip(`<b>${esc(d.label)}</b>${series.map((s, i) => `<span class="trow"><i style="background:${SERIES[i]}"></i>${esc(s.name)}: ${format(d.values[i])}</span>`).join('')}`, ev.clientX, ev.clientY);
        });
        h.addEventListener('mouseleave', () => { el.querySelectorAll('.bar').forEach((b) => b.classList.remove('dim')); hideTip(); });
      });
    });
  }

  /** Horizontal bar list (HTML) — ranked items with direct value labels. */
  function hbars(el, rows, { format = H.fmt.moneyText, color = SERIES[0], valueKey = 'value', labelHtml, tip: tipFn } = {}) {
    const max = Math.max(1, ...rows.map((r) => r[valueKey]));
    el.innerHTML = `<div class="hbars">${rows.map((r, i) => `
      <div class="hbar" data-i="${i}">
        <div class="hbar-top"><span class="hbar-label">${labelHtml ? labelHtml(r) : esc(r.label)}</span><span class="hbar-val">${format(r[valueKey])}</span></div>
        <div class="hbar-track"><div class="hbar-fill" style="width:${Math.max(1.5, (r[valueKey] / max) * 100)}%;background:${r.color || color}"></div></div>
      </div>`).join('')}</div>`;
    if (tipFn) el.querySelectorAll('.hbar').forEach((b) => {
      b.addEventListener('mousemove', (ev) => showTip(tipFn(rows[Number(b.dataset.i)]), ev.clientX, ev.clientY));
      b.addEventListener('mouseleave', hideTip);
    });
  }

  /** Two-part split bar (e.g. Jeddah vs Riyadh share) with legend + direct labels. */
  function split(el, parts, { format = H.fmt.moneyText } = {}) {
    const total = parts.reduce((s, p) => s + p.value, 0) || 1;
    el.innerHTML = `
      <div class="split">${parts.map((p, i) => `<div class="split-seg" style="flex:${Math.max(p.value, total * 0.04)};background:${SERIES[i]}" data-i="${i}"></div>`).join('')}</div>
      <div class="split-legend">${parts.map((p, i) => `
        <div><i style="background:${SERIES[i]}"></i><span>${esc(p.label)}</span><b>${Math.round((p.value / total) * 100)}%</b><small>${format(p.value)}${p.sub ? ' · ' + p.sub : ''}</small></div>`).join('')}</div>`;
    el.querySelectorAll('.split-seg').forEach((s) => {
      s.addEventListener('mousemove', (ev) => { const p = parts[Number(s.dataset.i)]; showTip(`<b>${esc(p.label)}</b><span>${format(p.value)}</span>`, ev.clientX, ev.clientY); });
      s.addEventListener('mouseleave', hideTip);
    });
  }

  /** Tiny inline sparkline for KPI tiles (decorative trend, no tooltip). */
  function spark(values, color = SERIES[0]) {
    const W = 96, Hh = 30, max = Math.max(1, ...values), min = Math.min(...values);
    const pts = values.map((v, i) => [(i / (values.length - 1)) * W, Hh - 3 - ((v - min) / (max - min || 1)) * (Hh - 6)]);
    return `<svg class="spark" viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" aria-hidden="true"><path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  return { area, columns, hbars, split, spark, hideTip, SERIES };
})();
