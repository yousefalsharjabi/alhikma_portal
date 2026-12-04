/** Reusable UI building blocks: toasts, modals, badges, skeletons, empty states. */
window.H = window.H || {};

H.ui = (function () {
  const esc = (s) => H.esc(s);

  // ---------------- toasts ----------------
  function toast(message, type = 'success', opts = {}) {
    let host = document.getElementById('toasts');
    if (!host) { host = document.createElement('div'); host.id = 'toasts'; host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    const icons = { success: 'done', error: 'alert', info: 'info', warn: 'alert' };
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `<span class="toast-ic">${H.icon(icons[type] || 'info', 20)}</span>
      <div class="toast-body">${opts.title ? `<strong>${esc(opts.title)}</strong>` : ''}<span>${esc(message)}</span></div>
      ${opts.action ? `<button class="toast-act">${esc(opts.action.label)}</button>` : ''}
      <button class="toast-x" aria-label="إغلاق">${H.icon('x', 16)}</button>`;
    host.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    const close = () => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); };
    el.querySelector('.toast-x').onclick = close;
    if (opts.action) el.querySelector('.toast-act').onclick = () => { opts.action.onClick(); close(); };
    setTimeout(close, opts.duration || (type === 'error' ? 5200 : 3400));
  }

  // ---------------- modal ----------------
  /**
   * modal({ title, body, size, actions:[{label, kind, value, icon}], onOpen(el, close) })
   * Resolves with the clicked action's value (or null when dismissed).
   */
  function modal({ title, subtitle, body, size = 'md', actions = [], onOpen, dismissible = true, icon }) {
    return new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.className = 'modal-wrap';
      wrap.innerHTML = `
        <div class="modal modal-${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
          <header class="modal-head">
            ${icon ? `<span class="modal-ic">${H.icon(icon, 22)}</span>` : ''}
            <div class="modal-titles"><h3>${esc(title)}</h3>${subtitle ? `<p>${subtitle}</p>` : ''}</div>
            ${dismissible ? `<button class="icon-btn modal-x" data-close aria-label="إغلاق">${H.icon('x', 20)}</button>` : ''}
          </header>
          <div class="modal-body">${body || ''}</div>
          ${actions.length ? `<footer class="modal-foot">${actions.map((a, i) => `<button class="btn btn-${a.kind || 'ghost'}" data-i="${i}">${a.icon ? H.icon(a.icon, 18) : ''}<span>${esc(a.label)}</span></button>`).join('')}</footer>` : ''}
        </div>`;
      document.body.appendChild(wrap);
      document.body.classList.add('no-scroll');
      requestAnimationFrame(() => wrap.classList.add('show'));
      const prevFocus = document.activeElement;

      let done = false;
      const close = (val = null) => {
        if (done) return; done = true;
        wrap.classList.remove('show');
        document.removeEventListener('keydown', onKey);
        setTimeout(() => {
          wrap.remove();
          if (!document.querySelector('.modal-wrap')) document.body.classList.remove('no-scroll');
          if (prevFocus && prevFocus.focus) prevFocus.focus();
        }, 220);
        resolve(val);
      };
      const onKey = (e) => { if (e.key === 'Escape' && dismissible) close(null); };
      document.addEventListener('keydown', onKey);
      wrap.addEventListener('mousedown', (e) => { if (e.target === wrap && dismissible) close(null); });
      wrap.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => close(null)));
      wrap.querySelectorAll('.modal-foot [data-i]').forEach((b) => {
        b.onclick = async () => {
          const a = actions[Number(b.dataset.i)];
          if (a.onClick) {
            const ok = await a.onClick(wrap.querySelector('.modal'), b);
            if (ok === false) return; // handler keeps modal open (e.g. validation error)
            close(ok === undefined ? a.value : ok);
          } else close(a.value);
        };
      });
      if (onOpen) onOpen(wrap.querySelector('.modal'), close);
      const first = wrap.querySelector('[autofocus], input, select, textarea, .modal-foot .btn-primary');
      if (first) setTimeout(() => first.focus(), 60);
    });
  }

  function confirm({ title, message, confirmLabel = 'تأكيد', kind = 'primary', icon = 'alert' }) {
    return modal({
      title, icon, size: 'sm', body: `<p class="muted-text">${message}</p>`,
      actions: [{ label: 'إلغاء', kind: 'ghost', value: false }, { label: confirmLabel, kind, value: true }],
    }).then((v) => v === true);
  }

  /** Set a button into loading state; returns a function that restores it. */
  function busy(btn, label) {
    if (!btn) return () => {};
    const html = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add('is-busy');
    btn.innerHTML = `<span class="spinner"></span>${label ? `<span>${esc(label)}</span>` : ''}`;
    return () => { btn.disabled = false; btn.classList.remove('is-busy'); btn.innerHTML = html; };
  }

  // ---------------- small renderers ----------------
  function statusBadge(status, size = '') {
    const s = H.meta.statuses[status];
    return `<span class="badge tone-${s.tone} ${size}"><i class="dot"></i>${esc(s.label)}</span>`;
  }

  function availability(p, branch) {
    const n = branch ? p.available[branch] : p.totalAvailable;
    if (n <= 0) return `<span class="avail out">${H.icon('ban', 14)}غير متوفر</span>`;
    if (n <= H.products.LOW_STOCK) return `<span class="avail low">${H.icon('alert', 14)}كمية محدودة</span>`;
    return `<span class="avail in">${H.icon('check', 14)}متوفر</span>`;
  }

  /** Branch availability chips (shows quantities honestly: number when low, "متوفر" otherwise). */
  function branchChips(p) {
    return H.meta.branches.map((b) => {
      const n = p.available[b.id];
      const allowed = p.allowedBranches.includes(b.id);
      const cls = !allowed ? 'na' : n <= 0 ? 'out' : n <= H.products.LOW_STOCK ? 'low' : 'in';
      const txt = !allowed ? 'غير متاح لحسابك' : n <= 0 ? 'نفدت الكمية' : n <= H.products.LOW_STOCK ? `${n} قطع فقط` : 'متوفر';
      return `<span class="bchip ${cls}" title="${esc(b.name)}"><b>${esc(b.short)}</b>${txt}</span>`;
    }).join('');
  }

  function img(p, cls = '') {
    return `<img class="${cls}" src="${H.productImage(p)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`;
  }

  function qtyStepper(value = 1, max = 9999, attrs = '') {
    return `<div class="qty" ${attrs}>
      <button type="button" class="qty-btn" data-step="1" aria-label="زيادة">${H.icon('plus', 16)}</button>
      <input type="number" inputmode="numeric" min="1" max="${max}" value="${value}" aria-label="الكمية">
      <button type="button" class="qty-btn" data-step="-1" aria-label="إنقاص">${H.icon('minus', 16)}</button>
    </div>`;
  }

  /** Wire +/- buttons for all steppers inside root (delegated, once per root). */
  function bindSteppers(root) {
    if (root._steppers) return; root._steppers = true;
    H.on(root, 'click', '.qty-btn', (e, b) => {
      const input = b.parentElement.querySelector('input');
      const max = Number(input.max) || 9999;
      const v = Math.min(max, Math.max(1, (parseInt(input.value, 10) || 1) + Number(b.dataset.step)));
      input.value = v;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  function empty({ icon = 'box', title, text = '', action = '' }) {
    return `<div class="empty"><div class="empty-ic">${H.icon(icon, 34)}</div><h3>${esc(title)}</h3>${text ? `<p>${text}</p>` : ''}${action}</div>`;
  }

  function errorState(err, retryAttr = 'data-retry') {
    return `<div class="empty error"><div class="empty-ic">${H.icon('alert', 34)}</div><h3>تعذر تحميل البيانات</h3><p>${esc(err && err.message || '')}</p><button class="btn btn-ghost" ${retryAttr}>${H.icon('refresh', 18)}<span>إعادة المحاولة</span></button></div>`;
  }

  function skeletonCards(n = 8) {
    return `<div class="grid-products">${Array.from({ length: n }, () => `<div class="pcard sk"><div class="sk-img shimmer"></div><div class="sk-line shimmer w70"></div><div class="sk-line shimmer w40"></div><div class="sk-line shimmer w90"></div></div>`).join('')}</div>`;
  }

  function skeletonRows(n = 6) {
    return `<div class="sk-table">${Array.from({ length: n }, () => '<div class="sk-row shimmer"></div>').join('')}</div>`;
  }

  function pagination(page, pages) {
    if (pages <= 1) return '';
    const btn = (p, label, dis, cur) => `<button class="pg ${cur ? 'cur' : ''}" ${dis ? 'disabled' : ''} data-page="${p}">${label}</button>`;
    const list = [];
    for (let i = 1; i <= pages; i++) {
      if (i === 1 || i === pages || Math.abs(i - page) <= 1) list.push(btn(i, i, false, i === page));
      else if (list[list.length - 1] !== '…') list.push('…');
    }
    return `<nav class="pager">${btn(page - 1, H.icon('chevronRight', 18), page <= 1)}${list.map((x) => (x === '…' ? '<span class="pg-gap">…</span>' : x)).join('')}${btn(page + 1, H.icon('chevronLeft', 18), page >= pages)}</nav>`;
  }

  /** Read form fields into an object (by name). Checkbox groups → arrays. */
  function formData(form) {
    const out = {};
    form.querySelectorAll('[name]').forEach((el) => {
      const n = el.name;
      if (el.type === 'checkbox') {
        if (el.dataset.group) { out[n] = out[n] || []; if (el.checked) out[n].push(el.value); }
        else out[n] = el.checked;
      } else if (el.type === 'radio') { if (el.checked) out[n] = el.value; }
      else out[n] = el.value;
    });
    return out;
  }

  function showFieldErrors(form, errors = {}) {
    form.querySelectorAll('.field.has-error').forEach((f) => f.classList.remove('has-error'));
    form.querySelectorAll('.field-err').forEach((e) => e.remove());
    Object.entries(errors).forEach(([name, msg]) => {
      const el = form.querySelector(`[name="${name}"]`) || form.querySelector(`[data-field="${name}"]`);
      const field = el && el.closest('.field');
      if (!field) return;
      field.classList.add('has-error');
      field.insertAdjacentHTML('beforeend', `<small class="field-err">${esc(msg)}</small>`);
    });
    const first = form.querySelector('.has-error input, .has-error select');
    if (first) first.focus();
  }

  return { toast, modal, confirm, busy, statusBadge, availability, branchChips, img, qtyStepper, bindSteppers, empty, errorState, skeletonCards, skeletonRows, pagination, formData, showFieldErrors };
})();
