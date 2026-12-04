/** Admin order management: list with filters + order detail with workflow actions. */
window.H = window.H || {};
H.pages = H.pages || {};

H.pages.adminOrders = async function ({ view, query, isCurrent }) {
  const esc = H.esc;
  H.shell.setTitle('إدارة الطلبات', 'استقبال ومراجعة وتحديث حالات طلبات العملاء');
  const f = { status: query.status || '', branch: query.branch || '', q: query.q || '', from: query.from || '', to: query.to || '', sort: query.sort || 'newest', page: Number(query.page) || 1, customerId: query.customerId || '' };
  const S = H.meta.statuses;

  view.innerHTML = `
    <div class="card">
      <div class="status-tabs" id="st-tabs"></div>
      <div class="filters-bar">
        <div class="search-inline">${H.icon('search', 18)}<input class="input" type="search" id="o-q" placeholder="رقم الطلب، اسم العميل أو رقمه…" value="${esc(f.q)}"></div>
        <select class="select" id="o-branch"><option value="">كل الفروع</option>${H.meta.branches.map((b) => `<option value="${b.id}" ${f.branch === b.id ? 'selected' : ''}>${b.name}</option>`).join('')}</select>
        <input class="input" type="date" id="o-from" value="${f.from}" title="من تاريخ" aria-label="من تاريخ">
        <input class="input" type="date" id="o-to" value="${f.to}" title="إلى تاريخ" aria-label="إلى تاريخ">
        <select class="select" id="o-sort"><option value="newest">الأحدث أولاً</option><option value="oldest" ${f.sort === 'oldest' ? 'selected' : ''}>الأقدم أولاً</option><option value="total" ${f.sort === 'total' ? 'selected' : ''}>الأعلى قيمة</option></select>
        <span class="spacer"></span>
        <button class="btn btn-ghost btn-sm" data-export>${H.icon('download', 16)}<span>تصدير Excel</span></button>
      </div>
      <div id="o-list">${H.ui.skeletonRows(8)}</div>
    </div>`;

  const tabs = view.querySelector('#st-tabs');
  const list = view.querySelector('#o-list');
  let reqId = 0;

  function renderTabs() {
    const c = H.orders.statusCounts();
    const items = [['', 'الكل', c.all], ['open', 'المفتوحة', c.open], ...Object.keys(S).map((s) => [s, S[s].label, c[s]])];
    tabs.innerHTML = items.map(([v, l, n]) => `<button class="${f.status === v ? 'active' : ''}" data-st="${v}">${v === 'received' && n ? '<span class="new-dot"></span>' : ''}${l}<span class="n">${n}</span></button>`).join('');
  }

  async function load() {
    const my = ++reqId;
    H.router.setQuery({ ...f, page: f.page > 1 ? f.page : '', sort: f.sort === 'newest' ? '' : f.sort });
    renderTabs();
    list.style.opacity = '.55';
    try {
      const res = await H.orders.adminList(f);
      if (my !== reqId || !isCurrent()) return;
      list.style.opacity = '';
      if (!res.items.length) { list.innerHTML = H.ui.empty({ icon: 'inbox', title: 'لا توجد طلبات مطابقة', text: 'غيّر الفلاتر أو امسح البحث.' }); return; }
      list.innerHTML = `
        <div class="table-wrap"><table class="table table-cards">
          <thead><tr><th>رقم الطلب</th><th>العميل</th><th>رقم العميل</th><th>تاريخ الطلب</th><th>الفرع</th><th class="num">المنتجات</th><th class="num">الإجمالي</th><th>الحالة</th><th></th></tr></thead>
          <tbody>${res.items.map((o) => `<tr class="clickable" data-href="#/admin/order/${o.id}">
            <td class="strong"><span class="ltr">${esc(o.number)}</span>${o.status === 'received' ? ' <span class="new-dot" title="جديد"></span>' : ''}</td>
            <td data-label="العميل" class="t-cust"><b>${esc(o.customerName)}</b>${o.creditWarning ? `<span class="credit-flag">${H.icon('alert', 13)}تجاوز الحد الائتماني</span>` : ''}</td>
            <td data-label="رقم العميل"><span class="ltr">${esc(o.customerNo)}</span></td>
            <td data-label="التاريخ">${H.fmt.dateTime(o.createdAt)}</td>
            <td data-label="الفرع">${esc(H.orders.branchName(o.branch))}</td>
            <td class="num" data-label="المنتجات">${o.itemsCount}</td>
            <td class="num strong" data-label="الإجمالي">${H.fmt.money(o.total)}</td>
            <td>${H.ui.statusBadge(o.status)}</td>
            <td><div class="row-actions">
              ${o.status === 'received' || o.status === 'reviewing' ? `<button class="btn btn-success btn-xs" data-quick="approved" data-id="${o.id}" title="قبول">${H.icon('check', 14)}<span>قبول</span></button><button class="btn btn-danger-soft btn-xs" data-quick="rejected" data-id="${o.id}" title="رفض">${H.icon('x', 14)}</button>` : ''}
              <a class="icon-btn sm" href="#/admin/order/${o.id}" title="التفاصيل">${H.icon('eye', 18)}</a>
            </div></td></tr>`).join('')}</tbody>
          <tfoot><tr><td colspan="6">${res.total} طلب</td><td class="num">${H.fmt.money(res.sum)}</td><td colspan="2"></td></tr></tfoot>
        </table></div>
        <div style="padding:0 18px 18px">${H.ui.pagination(res.page, res.pages)}</div>`;
    } catch (ex) { list.style.opacity = ''; list.innerHTML = H.ui.errorState(ex); }
  }

  H.on(view, 'click', '[data-st]', (e, b) => { f.status = b.dataset.st; f.page = 1; load(); });
  const qInput = view.querySelector('#o-q');
  qInput.addEventListener('input', H.debounce(() => { f.q = qInput.value.trim(); f.page = 1; load(); }, 250));
  view.querySelector('#o-branch').onchange = (e) => { f.branch = e.target.value; f.page = 1; load(); };
  view.querySelector('#o-from').onchange = (e) => { f.from = e.target.value; f.page = 1; load(); };
  view.querySelector('#o-to').onchange = (e) => { f.to = e.target.value; f.page = 1; load(); };
  view.querySelector('#o-sort').onchange = (e) => { f.sort = e.target.value; load(); };
  H.on(view, 'click', '[data-page]', (e, b) => { f.page = Number(b.dataset.page); load(); });
  H.on(view, 'click', 'tr[data-href]', (e, tr) => { if (!e.target.closest('button, a')) location.hash = tr.dataset.href; });
  H.on(view, 'click', '[data-quick]', async (e, b) => {
    e.stopPropagation();
    const ok = await H.adminOrderActions.change(b.dataset.id, b.dataset.quick);
    if (ok) { load(); H.shell.refreshBadges(); }
  });
  H.on(view, 'click', '[data-export]', async (e, b) => {
    const restore = H.ui.busy(b);
    const res = await H.orders.adminList({ ...f, all: true, page: 1 });
    restore();
    H.downloadCSV(`orders-${H.fmt.isoDate(new Date())}.csv`,
      ['رقم الطلب', 'العميل', 'رقم العميل', 'التاريخ', 'الفرع', 'عدد المنتجات', 'إجمالي الكمية', 'الإجمالي (ر.س)', 'الحالة'],
      res.all.map((o) => [o.number, o.customerName, o.customerNo, o.createdAt.slice(0, 16).replace('T', ' '), H.orders.branchName(o.branch), o.itemsCount, o.totalQty, o.total, S[o.status].label]));
    H.ui.toast(`تم تصدير ${res.all.length} طلب`, 'success');
  });

  await load();
};

/** Shared status-change dialogs (used by list quick actions and detail page). */
H.adminOrderActions = {
  async change(id, status) {
    const S = H.meta.statuses;
    const esc = H.esc;
    if (status === 'rejected') {
      const reasons = ['الكمية المطلوبة غير متوفرة حالياً', 'تجاوز الحد الائتماني المتاح', 'يرجى مراجعة الأرقام المطلوبة مع المبيعات', 'طلب مكرر'];
      const res = await H.ui.modal({
        title: 'رفض الطلب', icon: 'x', size: 'sm', subtitle: 'سيظهر سبب الرفض للعميل في صفحة الطلب، وسيتم تحرير الكميات المحجوزة.',
        body: `<form class="stack" style="gap:12px" onsubmit="return false">
          <div style="display:flex;gap:6px;flex-wrap:wrap">${reasons.map((r) => `<button type="button" class="chip" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>
          <div class="field"><label>سبب الرفض</label><textarea class="textarea" name="reason" placeholder="اكتب سبب الرفض…" autofocus></textarea></div></form>`,
        onOpen(m) { m.querySelectorAll('[data-r]').forEach((c) => (c.onclick = () => { m.querySelector('textarea').value = c.dataset.r; })); },
        actions: [{ label: 'إلغاء', kind: 'ghost', value: null }, {
          label: 'تأكيد الرفض', kind: 'danger', icon: 'x',
          onClick: async (m, btn) => {
            const form = m.querySelector('form');
            const reason = form.reason.value.trim();
            if (!reason) { H.ui.showFieldErrors(form, { reason: 'يرجى كتابة سبب الرفض' }); return false; }
            const restore = H.ui.busy(btn);
            try { await H.orders.setStatus(id, 'rejected', reason); return true; } catch (ex) { restore(); H.ui.toast(ex.message, 'error'); return false; }
          },
        }],
      });
      if (res) H.ui.toast('تم رفض الطلب وإبلاغ العميل في صفحة طلباته', 'info');
      return !!res;
    }
    const msgs = {
      approved: 'سيتم اعتماد الطلب وتبقى الكميات محجوزة لهذا العميل.',
      delivered: 'سيتم خصم الكميات من مخزون الفرع وإصدار فاتورة آجلة للعميل.',
      cancelled: 'سيتم إلغاء الطلب وتحرير الكميات المحجوزة.',
    };
    const res = await H.ui.modal({
      title: `تغيير الحالة إلى «${S[status].label}»`, icon: S[status].icon, size: 'sm',
      subtitle: msgs[status] || 'سيظهر التحديث للعميل مباشرة في صفحة طلباته.',
      body: `<form onsubmit="return false"><div class="field"><label>ملاحظة للعميل <small class="muted">(اختياري)</small></label><textarea class="textarea" name="note" style="min-height:76px" placeholder="مثال: سيكون الطلب جاهزاً غداً صباحاً"></textarea></div></form>`,
      actions: [{ label: 'إلغاء', kind: 'ghost', value: null }, {
        label: 'تأكيد', kind: status === 'cancelled' ? 'danger' : 'primary', icon: 'check',
        onClick: async (m, btn) => {
          const restore = H.ui.busy(btn);
          try { await H.orders.setStatus(id, status, m.querySelector('[name=note]').value); return true; } catch (ex) { restore(); H.ui.toast(ex.message, 'error'); return false; }
        },
      }],
    });
    if (res) H.ui.toast(`تم تحديث حالة الطلب إلى «${S[status].label}»`, 'success');
    return !!res;
  },
};

H.pages.adminOrder = async function ({ view, params, isCurrent }) {
  const esc = H.esc;
  const S = H.meta.statuses;
  H.shell.setTitle('تفاصيل الطلب');
  view.innerHTML = `<div class="card">${H.ui.skeletonRows(7)}</div>`;
  let d;
  try { d = await H.orders.adminGet(params.id); } catch (ex) {
    if (isCurrent()) view.innerHTML = `<div class="card">${H.ui.empty({ icon: 'search', title: 'الطلب غير موجود', text: esc(ex.message), action: '<a class="btn btn-primary" href="#/admin/orders">العودة للطلبات</a>' })}</div>`;
    return;
  }
  if (!isCurrent()) return;
  const o = d.order; const c = d.customer || {};
  H.shell.setTitle('الطلب ' + o.number, `${esc(c.company || '')} · ${H.fmt.dateTime(o.createdAt)}`);
  const next = S[o.status].next;
  const stockBy = Object.fromEntries(d.stockNow.map((s) => [s.productId, s]));
  const actionDefs = {
    reviewing: ['بدء المراجعة', 'btn-soft', 'search'], approved: ['قبول الطلب', 'btn-success', 'check'], preparing: ['بدء التجهيز', 'btn-primary', 'box'],
    ready: ['جاهز للاستلام', 'btn-primary', 'store'], delivered: ['تم التسليم', 'btn-success', 'done'], rejected: ['رفض الطلب', 'btn-danger-soft', 'x'], cancelled: ['إلغاء الطلب', 'btn-ghost', 'ban'],
  };

  view.innerHTML = `
    <nav class="crumbs no-print"><a href="#/admin/orders">إدارة الطلبات</a>${H.icon('chevronLeft', 14)}<span class="ltr">${esc(o.number)}</span></nav>
    <div class="print-head print-only" style="display:none"><img src="assets/logo-full.png" alt=""><div><b>أمر تجهيز — طلب ${esc(o.number)}</b><br><small>${H.fmt.dateTime(o.createdAt)} · نسخة تجريبية</small></div></div>
    <div class="page-head">
      <div><h1 style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><span class="ltr">${esc(o.number)}</span>${H.ui.statusBadge(o.status, 'lg')}</h1><p>${esc(H.orders.branchName(o.branch))} · ${o.itemsCount} منتجات · ${H.fmt.num(o.totalQty)} قطعة</p></div>
      <div class="no-print" style="display:flex;gap:8px"><button class="btn btn-ghost btn-sm" data-print>${H.icon('printer', 16)}<span>طباعة الطلب</span></button></div>
    </div>
    ${o.creditWarning && S[o.status].open ? `<div class="notice warn no-print" style="margin-bottom:16px">${H.icon('alert', 20)}<div><b>تنبيه ائتماني</b>قيمة هذا الطلب مع الرصيد المستحق (${H.fmt.money(d.outstanding)}) تتجاوز الحد الائتماني للعميل (${H.fmt.money(c.creditLimit)}).</div></div>` : ''}
    <div class="two-col">
      <div class="stack">
        <div class="card">
          <div class="card-head"><h3>${H.icon('package', 18)}المنتجات المطلوبة</h3></div>
          <div class="table-wrap"><table class="table table-cards">
            <thead><tr><th>القطعة</th><th class="num">الكمية</th><th class="num">المتاح حالياً</th><th class="num">سعر الوحدة</th><th class="num">الإجمالي</th></tr></thead>
            <tbody>${o.items.map((it) => {
              const s = stockBy[it.productId] || {};
              return `<tr><td class="full"><div class="t-prod">${H.ui.img(it)}<div><b>${esc(it.name)}</b><small><span class="ltr">${esc(it.partNumber)}</span> · ${esc(it.brand)}</small></div></div></td>
                <td class="num strong" data-label="الكمية">${H.fmt.num(it.qty)}</td>
                <td class="num" data-label="المتاح بالفرع"><span style="color:${s.available <= 0 ? 'var(--danger)' : 'inherit'}">${H.fmt.num(s.available)}</span> <small class="muted">(المخزون ${H.fmt.num(s.onHand)})</small></td>
                <td class="num" data-label="السعر">${H.fmt.money(it.unitPrice)}</td><td class="num strong" data-label="الإجمالي">${H.fmt.money(it.unitPrice * it.qty)}</td></tr>`;
            }).join('')}</tbody>
          </table></div>
          <div class="card-body" style="border-top:1px solid var(--line-2)"><div class="sum-rows" style="max-width:340px;margin-inline-start:auto">
            <div class="sum-row"><span>المجموع قبل الضريبة</span><b>${H.fmt.money(o.subtotal)}</b></div>
            <div class="sum-row"><span>ضريبة القيمة المضافة 15%</span><b>${H.fmt.money(o.vat)}</b></div>
            <div class="sum-total"><span>الإجمالي</span><span class="v">${H.fmt.money(o.total)}</span></div>
          </div></div>
        </div>
        ${o.notes ? `<div class="card card-pad"><div class="field-label">${H.icon('note', 16)} ملاحظات العميل</div><p class="muted-text" style="margin-top:6px">${esc(o.notes)}</p></div>` : ''}
        <div class="card no-print">
          <div class="card-head"><h3>${H.icon('note', 18)}ملاحظة الإدارة للعميل</h3><small>تظهر للعميل في صفحة الطلب</small></div>
          <div class="card-body"><textarea class="textarea" id="admin-note" maxlength="500" placeholder="مثال: الطلب جاهز في مستودع جدة — بوابة 3">${esc(o.adminNote)}</textarea>
          <div style="display:flex;justify-content:flex-end;margin-top:10px"><button class="btn btn-soft btn-sm" data-save-note>${H.icon('check', 16)}<span>حفظ الملاحظة</span></button></div></div>
        </div>
      </div>
      <div class="stack">
        <div class="card no-print">
          <div class="card-head"><h3>${H.icon('sliders', 18)}الإجراءات</h3></div>
          <div class="card-body action-panel">
            ${next.length ? next.map((s) => `<button class="btn ${actionDefs[s][1]}" data-status="${s}">${H.icon(actionDefs[s][2], 18)}<span>${actionDefs[s][0]}</span></button>`).join('') : `<div class="notice ${o.status === 'delivered' ? 'success' : 'info'}">${H.icon('info', 18)}<div>${o.status === 'delivered' ? 'تم تسليم الطلب وإصدار الفاتورة الآجلة.' : 'الطلب مغلق ولا توجد إجراءات متاحة.'}</div></div>`}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>${H.icon('store', 18)}بيانات العميل</h3><a class="link no-print" href="#/admin/customer/${c.id}">الملف ${H.icon('arrowLeft', 14)}</a></div>
          <div class="card-body"><div class="kv">
            <div><small>المنشأة</small><b>${esc(c.company)}</b></div><div><small>رقم العميل</small><b class="ltr">${esc(c.customerNo)}</b></div>
            <div><small>المسؤول</small><b>${esc(c.contact)}</b></div><div><small>الجوال</small><b class="ltr">${esc(c.phone)}</b></div>
            <div><small>الرصيد المستحق</small><b>${H.fmt.money(d.outstanding)}</b></div><div><small>الحد الائتماني</small><b>${H.fmt.money(c.creditLimit)}</b></div>
          </div></div>
        </div>
        <div class="card">
          <div class="card-head"><h3>${H.icon('history', 18)}سجل التحديثات</h3></div>
          <div class="card-body"><div class="vtl">${[...o.history].reverse().map((h) => `
            <div class="vtl-item"><span class="vtl-dot tone-${S[h.status].tone}">${H.icon(S[h.status].icon, 16)}</span>
            <div><b>${S[h.status].label}</b><div class="when">${H.fmt.dateTime(h.at)} · ${esc(h.by)}</div>${h.note ? `<div class="note">${esc(h.note)}</div>` : ''}</div></div>`).join('')}</div></div>
        </div>
      </div>
    </div>`;

  H.on(view, 'click', '[data-status]', async (e, b) => {
    if (await H.adminOrderActions.change(o.id, b.dataset.status)) { H.shell.refreshBadges(); H.router.refresh(); }
  });
  H.on(view, 'click', '[data-save-note]', async (e, b) => {
    const restore = H.ui.busy(b);
    try { await H.orders.setAdminNote(o.id, view.querySelector('#admin-note').value); restore(); H.ui.toast('تم حفظ الملاحظة وستظهر للعميل', 'success'); }
    catch (ex) { restore(); H.ui.toast(ex.message, 'error'); }
  });
  H.on(view, 'click', '[data-print]', () => window.print());
};
