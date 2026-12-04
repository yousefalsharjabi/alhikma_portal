/** Formatting and small DOM helpers shared by all pages. */
window.H = window.H || {};

H.fmt = {
  money(n, withCurrency = true) {
    const v = Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return withCurrency ? `${v} <span class="cur">${H.meta.CURRENCY}</span>` : v;
  },
  moneyText(n) { return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + H.meta.CURRENCY; },
  compact(n) {
    const v = Number(n || 0);
    if (v >= 1e6) return (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + ' مليون';
    if (v >= 1e3) return (v / 1e3).toFixed(v >= 1e5 ? 0 : 1) + ' ألف';
    return v.toLocaleString('en-US');
  },
  num(n) { return Number(n || 0).toLocaleString('en-US'); },
  date(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' });
  },
  dateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' }) + ' — ' +
      d.toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
  },
  ago(iso) {
    const s = (Date.now() - Date.parse(iso)) / 1000;
    if (s < 60) return 'الآن';
    if (s < 3600) { const m = Math.floor(s / 60); return m === 1 ? 'منذ دقيقة' : m === 2 ? 'منذ دقيقتين' : `منذ ${m} دقيقة`; }
    if (s < 86400) { const h = Math.floor(s / 3600); return h === 1 ? 'منذ ساعة' : h === 2 ? 'منذ ساعتين' : `منذ ${h} ساعات`; }
    const d = Math.floor(s / 86400);
    if (d === 1) return 'أمس';
    if (d === 2) return 'منذ يومين';
    if (d < 30) return `منذ ${d} يوماً`;
    return H.fmt.date(iso);
  },
  isoDate(d) { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); },
};

/** HTML-escape any user/data text before inserting into templates. */
H.esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
};

H.$ = (sel, root = document) => root.querySelector(sel);
H.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Delegated event binding: on(root, 'click', '[data-act=add]', handler) */
H.on = function (root, type, selector, handler) {
  root.addEventListener(type, (e) => {
    const el = e.target.closest(selector);
    if (el && root.contains(el)) handler(e, el);
  });
};

H.debounce = function (fn, ms = 200) {
  let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
};

H.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** CSV download (opens in Excel; BOM keeps Arabic text intact). */
H.downloadCSV = function (filename, headers, rows) {
  const cell = (v) => {
    const s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const csv = '﻿' + [headers.map(cell).join(','), ...rows.map((r) => r.map(cell).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
