/** Shopping cart: edit quantities, remove lines, totals → proceed to checkout. */
window.H = window.H || {};
H.pages = H.pages || {};

H.pages.cart = async function ({ view, isCurrent }) {
  const esc = H.esc;
  view.innerHTML = `<div class="page-head"><div><h1>سلة المشتريات</h1></div></div><div class="card">${H.ui.skeletonRows(4)}</div>`;

  function render(cart) {
    if (!cart.lines.length) {
      view.innerHTML = `<div class="page-head"><div><h1>سلة المشتريات</h1></div></div>
        <div class="card">${H.ui.empty({ icon: 'cart', title: 'السلة فارغة', text: 'لم تقم بإضافة أي قطع بعد. تصفّح الكتالوج وأضف القطع التي تحتاجها.', action: `<a class="btn btn-primary" href="#/catalog">${H.icon('grid', 18)}<span>تصفح قطع الغيار</span></a>` })}</div>`;
      return;
    }
    const issues = cart.lines.filter((l) => !l.active || l.qty > l.maxAvailable);
    view.innerHTML = `
      <div class="page-head">
        <div><h1>سلة المشتريات</h1><p>${cart.itemsCount} قطعة مختلفة · إجمالي الكمية ${H.fmt.num(cart.totalQty)}</p></div>
        <button class="btn btn-ghost btn-sm" data-clear>${H.icon('trash', 16)}<span>إفراغ السلة</span></button>
      </div>
      <div class="cart-layout">
        <div class="stack">
          ${issues.length ? `<div class="notice warn">${H.icon('alert', 20)}<div><b>يرجى مراجعة بعض القطع</b>تغيّر توفر ${issues.length} من القطع في السلة. عدّل الكمية أو احذفها للمتابعة.</div></div>` : ''}
          <div class="card cart-list">
            ${cart.lines.map((l) => `
              <div class="cline" data-pid="${l.productId}">
                <a class="cline-img" href="#/product/${l.productId}">${H.ui.img(l)}</a>
                <div class="cline-info">
                  <a href="#/product/${l.productId}">${esc(l.name)}</a>
                  <div><span class="pn">${esc(l.partNumber)}</span> <span class="cline-unit">· ${esc(l.brand)}</span></div>
                  <span class="cline-unit">سعر القطعة: ${H.fmt.money(l.unitPrice)}</span>
                  ${!l.active ? `<span class="cline-warn">${H.icon('ban', 14)}لم تعد متاحة — يرجى حذفها</span>` : l.qty > l.maxAvailable ? `<span class="cline-warn">${H.icon('alert', 14)}المتاح حالياً ${l.maxAvailable} فقط</span>` : `<span class="pcard-branches">${H.meta.branches.filter((b) => l.available[b.id] != null).map((b) => { const n = l.available[b.id]; const c = n <= 0 ? 'out' : n < l.qty ? 'low' : 'in'; return `<span class="bchip ${c}"><b>${b.short}</b>${n <= 0 ? 'غير متوفر' : n < l.qty ? 'المتاح ' + n : 'متوفر'}</span>`; }).join('')}</span>`}
                </div>
                ${H.ui.qtyStepper(l.qty, Math.max(l.maxAvailable, 1), 'class="qty sm"')}
                <div class="cline-total">${H.fmt.money(l.lineTotal)}</div>
                <button class="icon-btn sm danger remove" data-remove aria-label="حذف">${H.icon('trash', 18)}</button>
              </div>`).join('')}
          </div>
          <a class="link" href="#/catalog">${H.icon('arrowRight', 16)} متابعة التسوق</a>
        </div>
        <aside class="card card-pad summary">
          <h3 style="font-size:18px;margin-bottom:16px">ملخص الطلب</h3>
          <div class="sum-rows">
            <div class="sum-row"><span>عدد القطع</span><b>${cart.itemsCount}</b></div>
            <div class="sum-row"><span>إجمالي الكميات</span><b>${H.fmt.num(cart.totalQty)}</b></div>
            <div class="sum-row"><span>المجموع قبل الضريبة</span><b>${H.fmt.money(cart.subtotal)}</b></div>
            <div class="sum-row"><span>ضريبة القيمة المضافة (15%)</span><b>${H.fmt.money(cart.vat)}</b></div>
          </div>
          <div class="sum-total"><span>الإجمالي</span><span class="v">${H.fmt.money(cart.total)}</span></div>
          <a class="btn btn-primary btn-lg btn-block" style="margin-top:18px" href="#/checkout" ${issues.length ? 'aria-disabled="true" data-blocked' : ''}>${H.icon('store', 20)}<span>اختيار الفرع ومراجعة الطلب</span></a>
          <p class="sum-note">${H.icon('info', 16)}<span>سيتم التحقق من الأسعار والكميات مرة أخرى عند تأكيد الطلب. البيع بنظام الآجل وفق اتفاقيتك مع الشركة — لا يوجد دفع إلكتروني.</span></p>
        </aside>
      </div>`;
  }

  try { render(await H.cart.get()); } catch (ex) { if (isCurrent()) view.innerHTML = H.ui.errorState(ex); return; }

  H.ui.bindSteppers(view);
  H.on(view, 'change', '.cline .qty input', H.debounce(async (e) => {
    const line = e.target.closest('.cline');
    const qty = parseInt(e.target.value, 10);
    try { render(await H.cart.update(line.dataset.pid, qty)); H.shell.refreshBadges(); }
    catch (ex) { H.ui.toast(ex.message, 'error'); render(await H.cart.get()); }
  }, 350));
  H.on(view, 'click', '[data-remove]', async (e, b) => {
    const line = b.closest('.cline');
    line.classList.add('removing');
    try {
      const pid = line.dataset.pid;
      const prevQty = parseInt(line.querySelector('.qty input').value, 10) || 1;
      const cart = await H.cart.remove(pid);
      render(cart); H.shell.refreshBadges();
      H.ui.toast('تم حذف القطعة من السلة', 'info', { action: { label: 'تراجع', onClick: async () => { try { render(await H.cart.add(pid, prevQty)); H.shell.refreshBadges(); } catch (ex) { H.ui.toast(ex.message, 'error'); } } } });
    } catch (ex) { line.classList.remove('removing'); H.ui.toast(ex.message, 'error'); }
  });
  H.on(view, 'click', '[data-clear]', async () => {
    if (!(await H.ui.confirm({ title: 'إفراغ السلة', message: 'هل تريد حذف جميع القطع من السلة؟', confirmLabel: 'إفراغ السلة', kind: 'danger', icon: 'trash' }))) return;
    render(await H.cart.clear()); H.shell.refreshBadges();
  });
  H.on(view, 'click', '[data-blocked]', (e) => { e.preventDefault(); H.ui.toast('يرجى تعديل القطع غير المتوفرة قبل المتابعة.', 'warn'); });
};
