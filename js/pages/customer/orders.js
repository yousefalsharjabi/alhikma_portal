/** Customer orders: current / previous lists and order details with tracking timeline. */
window.H = window.H || {};
H.pages = H.pages || {};

H.pages.orders = async function ({ view, route, isCurrent }) {
  const scope = route.scope; // 'current' | 'history'
  const esc = H.esc;
  const title = scope === 'current' ? 'طلباتي الحالية' : 'الطلبات السابقة';
  view.innerHTML = `
    <div class="page-head">
      <div><h1>${title}</h1><p>${scope === 'current' ? 'الطلبات المرسلة التي لم تكتمل بعد — تابع حالتها لحظياً.' : 'سجل الطلبات المكتملة والمرفوضة والملغاة. يمكنك إعادة الطلب بضغطة واحدة.'}</p></div>
      <div class="tabs"><a href="#/orders/current"><button class="${scope === 'current' ? 'active' : ''}">${H.icon('clock', 16)}الحالية</button></a><a href="#/orders/history"><button class="${scope === 'history' ? 'active' : ''}">${H.icon('history', 16)}السابقة</button></a></div>
    </div>
    <div id="ol">${H.ui.skeletonRows(4)}</div>`;

  let list;
  try { list = await H.orders.listMine(scope); } catch (ex) { if (isCurrent()) view.querySelector('#ol').innerHTML = H.ui.errorState(ex); return; }
  if (!isCurrent()) return;
  const box = view.querySelector('#ol');
  if (!list.length) {
    box.innerHTML = `<div class="card">${H.ui.empty({
      icon: scope === 'current' ? 'clock' : 'history',
      title: scope === 'current' ? 'لا توجد طلبات حالية' : 'لا توجد طلبات سابقة',
      text: scope === 'current' ? 'عند إرسال طلب جديد سيظهر هنا مع حالته.' : 'ستظهر هنا الطلبات بعد اكتمالها.',
      action: `<a class="btn btn-primary" href="#/catalog">${H.icon('grid', 18)}<span>تصفح قطع الغيار</span></a>`,
    })}</div>`;
    return;
  }
  box.innerHTML = `<div class="olist">${list.map((o, i) => `
    <a class="ocard" href="#/order/${o.id}" style="animation-delay:${i * 30}ms">
      <div class="ocard-thumbs">${o.preview.map((p) => `<img src="${H.partImage(p.imageKey)}" alt="">`).join('')}</div>
      <div class="ocard-main">
        <b>${esc(o.number)}</b>
        <div class="meta"><span>${H.icon('calendar', 14)}${H.fmt.date(o.createdAt)}</span><span>${H.icon('store', 14)}${esc(H.orders.branchName(o.branch))}</span><span>${H.icon('package', 14)}${o.itemsCount} منتجات · ${H.fmt.num(o.totalQty)} قطعة</span></div>
      </div>
      ${H.ui.statusBadge(o.status)}
      <div class="ocard-total">${H.fmt.money(o.total)}<small>تحديث ${H.fmt.ago(o.updatedAt)}</small></div>
    </a>`).join('')}</div>`;
};

H.pages.orderDetail = async function ({ view, params, isCurrent }) {
  const esc = H.esc;
  view.innerHTML = `<div class="card">${H.ui.skeletonRows(6)}</div>`;
  let o;
  try { o = await H.orders.getMine(params.id); } catch (ex) {
    if (isCurrent()) view.innerHTML = `<div class="card">${H.ui.empty({ icon: 'search', title: 'الطلب غير موجود', text: esc(ex.message), action: '<a class="btn btn-primary" href="#/orders/current">طلباتي</a>' })}</div>`;
    return;
  }
  if (!isCurrent()) return;
  const S = H.meta.statuses;
  const terminal = o.status === 'rejected' || o.status === 'cancelled';
  const flow = H.meta.flow;
  const reachedIdx = Math.max(...o.history.map((h) => flow.indexOf(h.status)));
  const curIdx = flow.indexOf(o.status);
  const histOf = (s) => o.history.filter((h) => h.status === s).pop();
  const canCancel = H.meta.customerCancellable.includes(o.status);

  view.innerHTML = `
    <nav class="crumbs no-print"><a href="#/home">الرئيسية</a>${H.icon('chevronLeft', 14)}<a href="#/orders/${S[o.status].open ? 'current' : 'history'}">${S[o.status].open ? 'طلباتي الحالية' : 'الطلبات السابقة'}</a>${H.icon('chevronLeft', 14)}<span class="ltr">${esc(o.number)}</span></nav>
    <div class="print-head print-only" style="display:none"><img src="assets/logo-full.png" alt=""><div><b>طلب رقم ${esc(o.number)}</b><br><small>نسخة تجريبية</small></div></div>
    <div class="page-head">
      <div><h1>الطلب <span class="ltr">${esc(o.number)}</span></h1><p>أُرسل ${H.fmt.dateTime(o.createdAt)}</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap" class="no-print">
        ${H.ui.statusBadge(o.status, 'lg')}
        <button class="btn btn-ghost btn-sm" data-print>${H.icon('printer', 16)}<span>طباعة</span></button>
        <button class="btn btn-soft btn-sm" data-reorder>${H.icon('repeat', 16)}<span>إعادة الطلب</span></button>
        ${canCancel ? `<button class="btn btn-danger-soft btn-sm" data-cancel>${H.icon('ban', 16)}<span>إلغاء الطلب</span></button>` : ''}
      </div>
    </div>

    <div class="card card-pad" style="margin-bottom:18px">
      ${terminal ? `
        <div class="notice ${o.status === 'rejected' ? 'danger' : 'warn'}">${H.icon(o.status === 'rejected' ? 'x' : 'ban', 20)}<div><b>${o.status === 'rejected' ? 'تم رفض الطلب' : 'تم إلغاء الطلب'}</b>${esc((histOf(o.status) || {}).note || o.rejectReason || '')} — ${H.fmt.dateTime(o.updatedAt)}</div></div>`
      : `<div class="timeline-h">${flow.map((s, i) => {
          const h = histOf(s);
          const cls = i < curIdx || (i === curIdx && s === 'delivered') ? 'done' : i === curIdx ? 'cur' : (i <= reachedIdx ? 'done' : '');
          return `<div class="th-step ${cls}"><span class="th-dot">${H.icon(cls === 'done' ? 'check' : S[s].icon, 18)}</span>${S[s].label}${h ? `<small>${H.fmt.date(h.at)}</small>` : ''}</div>`;
        }).join('')}</div>`}
      ${o.status === 'ready' ? `<div class="notice success" style="margin-top:16px">${H.icon('store', 20)}<div><b>طلبك جاهز للاستلام من ${esc(H.orders.branchName(o.branch))}</b>${esc((H.meta.branches.find((b) => b.id === o.branch) || {}).address || '')}</div></div>` : ''}
    </div>

    <div class="two-col">
      <div class="stack">
        <div class="card">
          <div class="card-head"><h3>${H.icon('package', 18)}المنتجات <small>(${o.itemsCount} منتجات · ${H.fmt.num(o.totalQty)} قطعة)</small></h3></div>
          <div class="table-wrap">
            <table class="table table-cards">
              <thead><tr><th>القطعة</th><th class="num">الكمية</th><th class="num">سعر الوحدة</th><th class="num">الإجمالي</th></tr></thead>
              <tbody>${o.items.map((it) => `
                <tr><td class="full"><div class="t-prod">${H.ui.img(it)}<div><b>${esc(it.name)}</b><small><span class="ltr">${esc(it.partNumber)}</span> · ${esc(it.brand)}</small></div></div></td>
                <td class="num" data-label="الكمية">${H.fmt.num(it.qty)}</td><td class="num" data-label="السعر">${H.fmt.money(it.unitPrice)}</td><td class="num strong" data-label="الإجمالي">${H.fmt.money(it.unitPrice * it.qty)}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
          <div class="card-body" style="border-top:1px solid var(--line-2)">
            <div class="sum-rows" style="max-width:360px;margin-inline-start:auto">
              <div class="sum-row"><span>المجموع قبل الضريبة</span><b>${H.fmt.money(o.subtotal)}</b></div>
              <div class="sum-row"><span>ضريبة القيمة المضافة 15%</span><b>${H.fmt.money(o.vat)}</b></div>
              <div class="sum-total"><span>الإجمالي</span><span class="v">${H.fmt.money(o.total)}</span></div>
            </div>
          </div>
        </div>
      </div>
      <div class="stack">
        <div class="card card-pad">
          <div class="kv">
            <div><small>رقم الطلب</small><b class="ltr">${esc(o.number)}</b></div>
            <div><small>تاريخ الطلب</small><b>${H.fmt.date(o.createdAt)}</b></div>
            <div><small>الفرع</small><b>${esc(H.orders.branchName(o.branch))}</b></div>
            <div><small>الإجمالي</small><b>${H.fmt.money(o.total)}</b></div>
          </div>
          ${o.notes ? `<div style="margin-top:14px"><div class="field-label">ملاحظاتك</div><p class="muted-text">${esc(o.notes)}</p></div>` : ''}
          ${o.adminNote ? `<div class="notice info" style="margin-top:14px">${H.icon('note', 18)}<div><b>ملاحظة من الإدارة</b>${esc(o.adminNote)}</div></div>` : ''}
        </div>
        <div class="card">
          <div class="card-head"><h3>${H.icon('history', 18)}سجل التحديثات</h3></div>
          <div class="card-body"><div class="vtl">
            ${[...o.history].reverse().map((h) => `
              <div class="vtl-item"><span class="vtl-dot tone-${S[h.status].tone}">${H.icon(S[h.status].icon, 16)}</span>
              <div><b>${S[h.status].label}</b><div class="when">${H.fmt.dateTime(h.at)}</div>${h.note ? `<div class="note">${esc(h.note)}</div>` : ''}</div></div>`).join('')}
          </div></div>
        </div>
      </div>
    </div>`;

  H.on(view, 'click', '[data-print]', () => window.print());
  H.on(view, 'click', '[data-reorder]', async (e, b) => {
    const restore = H.ui.busy(b);
    try {
      const r = await H.orders.reorder(o.id);
      restore(); H.shell.bumpCart();
      if (!r.added.length) H.ui.toast('لم تتم إضافة أي قطعة — القطع غير متوفرة حالياً.', 'warn');
      else H.ui.toast(r.skipped.length ? `أُضيفت ${r.added.length} قطع، وتعذرت إضافة ${r.skipped.length} لعدم توفرها.` : `تمت إضافة ${r.added.length} قطع إلى السلة.`, 'success', { action: { label: 'عرض السلة', onClick: () => H.router.go('/cart') } });
    } catch (ex) { restore(); H.ui.toast(ex.message, 'error'); }
  });
  H.on(view, 'click', '[data-cancel]', async () => {
    const ok = await H.ui.confirm({ title: 'إلغاء الطلب', message: `هل تريد إلغاء الطلب <b class="ltr">${esc(o.number)}</b>؟ سيتم تحرير الكميات المحجوزة ولا يمكن التراجع.`, confirmLabel: 'إلغاء الطلب', kind: 'danger', icon: 'ban' });
    if (!ok) return;
    try { await H.orders.cancelMine(o.id); H.ui.toast('تم إلغاء الطلب', 'info'); H.router.refresh(); } catch (ex) { H.ui.toast(ex.message, 'error'); }
  });
};
