/** Product details: large image, specs, compatibility, per-branch stock, add to cart. */
window.H = window.H || {};
H.pages = H.pages || {};

H.pages.product = async function ({ view, params, isCurrent }) {
  view.innerHTML = `<div class="pdp"><div class="pdp-gallery shimmer"></div><div class="stack"><div class="shimmer" style="height:30px;width:70%"></div><div class="shimmer" style="height:16px;width:40%"></div><div class="shimmer sk-block"></div><div class="shimmer sk-block"></div></div></div>`;
  let data;
  try { data = await H.products.get(params.id); } catch (ex) {
    if (!isCurrent()) return;
    view.innerHTML = H.ui.empty({ icon: 'search', title: 'القطعة غير متاحة', text: H.esc(ex.message), action: '<a class="btn btn-primary" href="#/catalog">العودة إلى الكتالوج</a>' });
    return;
  }
  if (!isCurrent()) return;
  const p = data.product;
  const esc = H.esc;
  const cat = H.meta.categories.find((c) => c.id === p.category) || {};
  const max = Math.max(1, ...p.allowedBranches.map((b) => p.available[b]));
  const out = p.availability === 'out';
  const inCart = H.cart.qtyInCart(p.id);

  const stockBox = (b) => {
    const n = p.available[b.id];
    const allowed = p.allowedBranches.includes(b.id);
    const cls = !allowed ? 'na' : n <= 0 ? 'out' : n <= H.products.LOW_STOCK ? 'low' : 'in';
    const txt = !allowed ? 'غير متاح لحسابك' : n <= 0 ? 'غير متوفر حالياً' : n <= H.products.LOW_STOCK ? `متبقٍ ${n} قطع فقط` : `متوفر — ${H.fmt.num(n)} قطعة`;
    return `<div class="stock-box ${cls}"><span class="sb-ic">${H.icon('warehouse', 22)}</span><div><b>${esc(b.name)}</b><span>${txt}</span></div></div>`;
  };

  view.innerHTML = `
    <nav class="crumbs"><a href="#/home">الرئيسية</a>${H.icon('chevronLeft', 14)}<a href="#/catalog">قطع الغيار</a>${H.icon('chevronLeft', 14)}<a href="#/catalog?category=${p.category}">${esc(cat.name)}</a>${H.icon('chevronLeft', 14)}<span>${esc(p.name)}</span></nav>
    <div class="pdp" data-pid="${p.id}">
      <div class="pdp-gallery">${p.isNew ? '<span class="tag-new">جديد</span>' : ''}<img src="${H.productImage(p)}" alt="${esc(p.name)}"></div>
      <div class="pdp-info">
        <div class="pdp-title">
          <span class="pcard-brand">${esc(p.brand)}</span>
          <h1>${esc(p.name)}</h1>
          <div class="pdp-ids">
            <span>رقم القطعة: <span class="pn">${esc(p.partNumber)}</span> <button class="icon-btn sm" data-copy="${esc(p.partNumber)}" title="نسخ رقم القطعة" aria-label="نسخ">${H.icon('copy', 16)}</button></span>
            ${p.altPartNumbers.length ? `<span>أرقام بديلة: ${p.altPartNumbers.map((a) => `<span class="pn">${esc(a)}</span>`).join(' ')}</span>` : ''}
          </div>
        </div>

        <div class="pdp-price">
          <div>${H.pc.priceBlock(p, true)}<small>للقطعة الواحدة · غير شامل ضريبة القيمة المضافة 15%</small></div>
          ${H.ui.availability(p)}
        </div>

        <div>
          <div class="field-label" style="margin-bottom:10px">التوفر حسب الفرع</div>
          <div class="stock-grid">${H.meta.branches.map(stockBox).join('')}</div>
        </div>

        <div class="buy-row">
          ${H.ui.qtyStepper(1, max)}
          <button class="btn btn-primary btn-lg" data-add ${out ? 'disabled' : ''}>${H.icon(out ? 'ban' : 'cart', 20)}<span>${out ? 'غير متوفر حالياً' : 'إضافة إلى السلة'}</span></button>
        </div>
        <div class="in-cart-note" ${inCart ? '' : 'hidden'}>${H.icon('check', 14)}<span>في السلة: ${inCart}</span> · <a class="link" href="#/cart">عرض السلة</a></div>

        <div class="card">
          <div class="card-head"><h3>${H.icon('info', 18)}الوصف والمواصفات</h3></div>
          <div class="card-body">
            <p class="muted-text" style="margin-bottom:12px">${esc(p.description)}</p>
            <table class="specs">
              <tr><th>التصنيف</th><td>${esc(cat.name)}</td></tr>
              <tr><th>الشركة المصنعة</th><td>${esc(p.brand)}</td></tr>
              <tr><th>رقم القطعة</th><td><span class="pn">${esc(p.partNumber)}</span></td></tr>
              <tr><th>الأرقام البديلة</th><td>${p.altPartNumbers.length ? p.altPartNumbers.map((a) => `<span class="pn">${esc(a)}</span>`).join(' ') : '—'}</td></tr>
              <tr><th>سعر الجملة</th><td>${H.fmt.money(p.unitPrice)}</td></tr>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>${H.icon('car', 18)}التوافق مع السيارات</h3></div>
          <div class="card-body compat-list">
            ${p.compat.map((c) => `<div class="compat">${H.icon('car', 18)}<b>${esc(c.make)}</b> ${esc(c.models.join('، '))}<span class="ltr">${esc(c.years || '')}</span></div>`).join('')}
          </div>
        </div>
      </div>
    </div>

    ${data.related.length ? `<section class="section"><div class="section-head"><div><h2>${H.icon('grid', 22)}قطع من نفس التصنيف</h2></div><a class="link" href="#/catalog?category=${p.category}">عرض الكل ${H.icon('arrowLeft', 16)}</a></div>${H.pc.grid(data.related)}</section>` : ''}`;

  H.pc.bindAdd(view);
  H.on(view, 'click', '[data-copy]', async (e, b) => {
    try { await navigator.clipboard.writeText(b.dataset.copy); H.ui.toast('تم نسخ رقم القطعة', 'info'); } catch (err) { H.ui.toast('تعذر النسخ', 'error'); }
  });
};
