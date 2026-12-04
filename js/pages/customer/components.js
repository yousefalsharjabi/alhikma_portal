/** Customer-side shared components: product card + add-to-cart behaviour. */
window.H = window.H || {};

H.pc = (function () {
  const esc = H.esc;

  function fitText(p) {
    const c = p.compat[0];
    if (!c) return '';
    const more = p.compat.length > 1 ? ` +${p.compat.length - 1}` : '';
    return `${esc(c.make)} ${esc(c.models.join('، '))}${c.years && c.years !== '—' ? ' · <span class="ltr">' + esc(c.years) + '</span>' : ''}${more}`;
  }

  function priceBlock(p, big) {
    const discounted = p.unitPrice < p.listPrice;
    return `<div>
      <div class="price">${H.fmt.money(p.unitPrice)}</div>
      ${discounted ? `<span class="price-old">${H.fmt.money(p.listPrice)}</span> <span class="price-note">${p.priceRule === 'special' ? 'سعر خاص لك' : 'بعد خصمك'}</span>` : big ? '<span class="price-note" style="color:var(--muted)">سعر الجملة</span>' : ''}
    </div>`;
  }

  function card(p, i = 0) {
    const out = p.availability === 'out';
    const inCart = H.cart.qtyInCart(p.id);
    const max = Math.max(1, ...p.allowedBranches.map((b) => p.available[b]));
    return `
    <article class="pcard ${out ? 'is-out' : ''}" data-pid="${p.id}" style="animation-delay:${Math.min(i, 12) * 30}ms">
      <a class="pcard-img" href="#/product/${p.id}" aria-label="${esc(p.name)}">
        ${p.isNew ? '<span class="tag-new">جديد</span>' : ''}
        ${H.ui.img(p)}
      </a>
      <div class="pcard-body">
        <div class="pcard-info">
          <div class="pcard-meta"><span class="pcard-brand">${esc(p.brand)}</span>${H.ui.availability(p)}</div>
          <a class="pcard-name" href="#/product/${p.id}">${esc(p.name)}</a>
          <div><span class="pn">${esc(p.partNumber)}</span>${p.altPartNumbers.length ? ` <span class="pn-alt">بديل: <span class="ltr">${esc(p.altPartNumbers[0])}</span></span>` : ''}</div>
          <div class="pcard-fit">${H.icon('car', 16)}<span>${fitText(p)}</span></div>
          <div class="pcard-branches">${H.ui.branchChips(p)}</div>
        </div>
        <div class="pcard-side">
          <div class="pcard-price">${priceBlock(p)}</div>
          <div class="pcard-buy">
            ${H.ui.qtyStepper(1, max)}
            <button class="btn btn-primary" data-add ${out ? 'disabled' : ''}>${H.icon(out ? 'ban' : 'cart', 18)}<span>${out ? 'غير متوفر' : 'أضف للسلة'}</span></button>
          </div>
          <div class="in-cart-note" ${inCart ? '' : 'hidden'}>${H.icon('check', 14)}<span>في السلة: ${inCart}</span></div>
        </div>
      </div>
    </article>`;
  }

  function grid(list, listView) {
    return `<div class="grid-products ${listView ? 'as-list' : ''}">${list.map(card).join('')}</div>`;
  }

  /** Bind add-to-cart for any container that holds product cards. */
  function bindAdd(root) {
    if (root._addBound) return; root._addBound = true;
    H.ui.bindSteppers(root);
    H.on(root, 'click', '[data-add]', async (e, btn) => {
      const cardEl = btn.closest('[data-pid]');
      const input = cardEl.querySelector('.qty input');
      const qty = parseInt(input && input.value, 10) || 1;
      await addToCart(cardEl.dataset.pid, qty, btn, cardEl);
      if (input) input.value = 1;
    });
  }

  async function addToCart(pid, qty, btn, cardEl) {
    const restore = H.ui.busy(btn);
    try {
      await H.cart.add(pid, qty);
      restore();
      btn.classList.add('btn-success'); btn.classList.remove('btn-primary');
      const label = btn.querySelector('span'); const old = label && label.textContent;
      if (label) label.textContent = 'تمت الإضافة';
      setTimeout(() => { btn.classList.remove('btn-success'); btn.classList.add('btn-primary'); if (label) label.textContent = old; }, 1400);
      H.shell.bumpCart();
      const note = cardEl && cardEl.querySelector('.in-cart-note');
      if (note) { note.hidden = false; note.querySelector('span').textContent = 'في السلة: ' + H.cart.qtyInCart(pid); }
      H.ui.toast(`تمت إضافة ${qty} إلى السلة`, 'success', { action: { label: 'عرض السلة', onClick: () => H.router.go('/cart') } });
      return true;
    } catch (ex) {
      restore();
      H.ui.toast(ex.message, 'error');
      return false;
    }
  }

  return { card, grid, bindAdd, addToCart, priceBlock, fitText };
})();
