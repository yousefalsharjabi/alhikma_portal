/** Admin: customer accounts (create/edit/suspend), customer file with credit account and payments. */
window.H = window.H || {};
H.pages = H.pages || {};

H.customerForm = function (c) {
  const esc = H.esc;
  const v = c || { company: '', contact: '', phone: '', city: '', username: '', discountPct: 0, creditLimit: 50000, paymentTermsDays: 30, allowedBranches: ['jeddah', 'riyadh'], showAccount: true, active: true };
  return H.ui.modal({
    title: c ? 'تعديل بيانات العميل' : 'إضافة عميل معتمد', icon: c ? 'edit' : 'plus', size: 'lg',
    subtitle: c ? `رقم العميل ${esc(c.customerNo)}` : 'سيتمكن العميل من الدخول بالبيانات التي تحددها هنا فقط',
    body: `<form class="form-grid" novalidate onsubmit="return false">
      <div class="field"><label>اسم المنشأة *</label><input class="input" name="company" value="${esc(v.company)}"></div>
      <div class="field"><label>اسم المسؤول *</label><input class="input" name="contact" value="${esc(v.contact)}"></div>
      <div class="field"><label>رقم الجوال *</label><input class="input" name="phone" dir="ltr" placeholder="05XXXXXXXX" value="${esc(v.phone)}"></div>
      <div class="field"><label>المدينة</label><input class="input" name="city" value="${esc(v.city)}"></div>
      <div class="field"><label>اسم المستخدم *</label><input class="input" name="username" dir="ltr" autocomplete="off" value="${esc(v.username)}"></div>
      <div class="field"><label>${c ? 'كلمة مرور جديدة' : 'كلمة المرور *'}</label>
        <div style="display:flex;gap:6px"><input class="input" name="password" dir="ltr" autocomplete="new-password" placeholder="${c ? 'اتركها فارغة للإبقاء على الحالية' : '6 أحرف على الأقل'}"><button type="button" class="btn btn-ghost btn-sm" data-gen style="height:46px">${H.icon('refresh', 16)}<span>توليد</span></button></div></div>
      <div class="field"><label>الخصم العام %</label><input class="input" name="discountPct" type="number" min="0" max="50" step="0.5" dir="ltr" value="${v.discountPct}"></div>
      <div class="field"><label>الحد الائتماني (ر.س)</label><input class="input" name="creditLimit" type="number" min="0" step="1000" dir="ltr" value="${v.creditLimit}"></div>
      <div class="field"><label>مدة السداد (يوم)</label><input class="input" name="paymentTermsDays" type="number" min="0" step="1" dir="ltr" value="${v.paymentTermsDays}"></div>
      <div class="field" data-field="allowedBranches"><label>الفروع المسموح الطلب منها *</label>
        <div style="display:flex;gap:18px;height:46px;align-items:center">${H.meta.branches.map((b) => `<label class="check"><input type="checkbox" name="allowedBranches" data-group value="${b.id}" ${v.allowedBranches.includes(b.id) ? 'checked' : ''}>${b.name}</label>`).join('')}</div></div>
      <div class="span-2" style="display:flex;gap:24px;flex-wrap:wrap;padding-top:4px">
        <label class="switch"><input type="checkbox" name="active" ${v.active ? 'checked' : ''}><span class="track"></span>الحساب مفعّل</label>
        <label class="switch"><input type="checkbox" name="showAccount" ${v.showAccount ? 'checked' : ''}><span class="track"></span>إظهار كشف الحساب والرصيد للعميل</label>
      </div></form>`,
    onOpen(m) {
      m.querySelector('[data-gen]').onclick = () => { m.querySelector('[name=password]').value = String(Math.floor(100000 + Math.random() * 900000)); };
    },
    actions: [{ label: 'إلغاء', kind: 'ghost', value: null }, {
      label: c ? 'حفظ التعديلات' : 'إنشاء الحساب', kind: 'primary', icon: 'check',
      onClick: async (m, btn) => {
        const form = m.querySelector('form');
        const d = H.ui.formData(form);
        const restore = H.ui.busy(btn, 'جارٍ الحفظ…');
        try {
          const saved = await H.customers.save({ ...d, id: c && c.id });
          if (d.password) H.ui.toast(`بيانات الدخول: ${saved.username} / ${d.password} — أرسلها للعميل بطريقة آمنة.`, 'info', { title: 'تم حفظ كلمة المرور', duration: 9000 });
          return saved;
        } catch (ex) { restore(); H.ui.toast(ex.message, 'error'); if (ex.details) H.ui.showFieldErrors(form, ex.details); return false; }
      },
    }],
  });
};

H.pages.adminCustomers = async function ({ view, query, isCurrent }) {
  const esc = H.esc;
  H.shell.setTitle('إدارة العملاء', 'العملاء المعتمدون وصلاحياتهم وحساباتهم الآجلة');
  const f = { q: query.q || '', status: query.status || '' };
  view.innerHTML = `
    <div class="page-head" style="margin-top:0"><div><p>لا يمكن لأي شخص إنشاء حساب بنفسه — جميع الحسابات تُنشأ من هنا.</p></div>
      <button class="btn btn-primary" data-new>${H.icon('plus', 18)}<span>إضافة عميل</span></button></div>
    <div class="card">
      <div class="filters-bar">
        <div class="search-inline">${H.icon('search', 18)}<input class="input" type="search" id="c-q" placeholder="اسم المنشأة، المسؤول، رقم العميل، المدينة…" value="${esc(f.q)}"></div>
        <select class="select" id="c-st"><option value="">كل الحسابات</option><option value="active" ${f.status === 'active' ? 'selected' : ''}>مفعّل</option><option value="inactive" ${f.status === 'inactive' ? 'selected' : ''}>موقوف</option></select>
      </div>
      <div id="c-list">${H.ui.skeletonRows(8)}</div>
    </div>`;
  const list = view.querySelector('#c-list');

  async function load() {
    H.router.setQuery(f);
    list.style.opacity = '.55';
    const rows = await H.customers.list(f);
    if (!isCurrent()) return;
    list.style.opacity = '';
    if (!rows.length) { list.innerHTML = H.ui.empty({ icon: 'users', title: 'لا يوجد عملاء مطابقون' }); return; }
    list.innerHTML = `<div class="table-wrap"><table class="table table-cards">
      <thead><tr><th>العميل</th><th>رقم العميل</th><th>المدينة</th><th>اسم المستخدم</th><th class="num">الطلبات</th><th class="num">إجمالي المشتريات</th><th class="num">الرصيد المستحق</th><th>الحساب</th><th></th></tr></thead>
      <tbody>${rows.map((c) => `<tr class="clickable" data-href="#/admin/customer/${c.id}" data-id="${c.id}">
        <td class="t-cust full"><b>${esc(c.company)}</b><small>${esc(c.contact)} · <span class="ltr">${esc(c.phone)}</span></small></td>
        <td data-label="رقم العميل"><span class="ltr">${esc(c.customerNo)}</span></td>
        <td data-label="المدينة">${esc(c.city)}</td>
        <td data-label="المستخدم"><span class="ltr">${esc(c.username)}</span></td>
        <td class="num" data-label="الطلبات">${c.ordersCount}${c.openOrders ? ` <small class="muted">(${c.openOrders} مفتوح)</small>` : ''}</td>
        <td class="num" data-label="المشتريات">${H.fmt.money(c.totalPurchases)}</td>
        <td class="num strong" data-label="الرصيد" style="color:${c.overdue > 0 ? 'var(--danger)' : 'inherit'}">${H.fmt.money(c.balance)}</td>
        <td data-label="الحساب"><label class="switch" title="${c.active ? 'مفعّل' : 'موقوف'}"><input type="checkbox" data-toggle ${c.active ? 'checked' : ''}><span class="track"></span></label></td>
        <td><div class="row-actions"><button class="icon-btn sm" data-edit title="تعديل">${H.icon('edit', 18)}</button><a class="icon-btn sm" href="#/admin/customer/${c.id}" title="الملف">${H.icon('eye', 18)}</a></div></td>
      </tr>`).join('')}</tbody></table></div>`;
  }

  view.querySelector('#c-q').addEventListener('input', H.debounce((e) => { f.q = e.target.value.trim(); load(); }, 250));
  view.querySelector('#c-st').onchange = (e) => { f.status = e.target.value; load(); };
  H.on(view, 'click', 'tr[data-href]', (e, tr) => { if (!e.target.closest('button, a, label, input')) location.hash = tr.dataset.href; });
  H.on(view, 'click', '[data-new]', async () => { const r = await H.customerForm(null); if (r) { H.ui.toast(`تم إنشاء حساب «${r.company}»`, 'success'); load(); } });
  H.on(view, 'click', '[data-edit]', async (e, b) => {
    const d = await H.customers.get(b.closest('tr').dataset.id);
    if (await H.customerForm(d.customer)) { H.ui.toast('تم حفظ بيانات العميل', 'success'); load(); }
  });
  H.on(view, 'change', '[data-toggle]', async (e, el) => {
    try { await H.customers.setActive(el.closest('tr').dataset.id, el.checked); H.ui.toast(el.checked ? 'تم تفعيل الحساب' : 'تم إيقاف الحساب — لن يتمكن العميل من الدخول', el.checked ? 'success' : 'warn'); load(); }
    catch (ex) { el.checked = !el.checked; H.ui.toast(ex.message, 'error'); }
  });
  await load();
};

H.pages.adminCustomer = async function ({ view, params, isCurrent }) {
  const esc = H.esc;
  H.shell.setTitle('ملف العميل');
  view.innerHTML = `<div class="card">${H.ui.skeletonRows(6)}</div>`;
  let d;
  try { d = await H.customers.get(params.id); } catch (ex) { if (isCurrent()) view.innerHTML = H.ui.errorState(ex); return; }
  if (!isCurrent()) return;
  const c = d.customer; const a = d.account;
  H.shell.setTitle(c.company, `رقم العميل ${esc(c.customerNo)} · ${esc(c.city)}`);
  const used = Math.max(0, a.balance + a.openValue);

  view.innerHTML = `
    <nav class="crumbs"><a href="#/admin/customers">العملاء</a>${H.icon('chevronLeft', 14)}<span>${esc(c.company)}</span></nav>
    <div class="page-head"><div><h1 style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${esc(c.company)} ${c.active ? '<span class="badge tone-success"><i class="dot"></i>مفعّل</span>' : '<span class="badge tone-danger"><i class="dot"></i>موقوف</span>'}</h1><p>${esc(c.contact)} · <span class="ltr">${esc(c.phone)}</span> · اسم المستخدم: <span class="ltr">${esc(c.username)}</span></p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" data-edit>${H.icon('edit', 16)}<span>تعديل البيانات</span></button><button class="btn btn-primary btn-sm" data-pay>${H.icon('wallet', 16)}<span>تسجيل دفعة</span></button></div></div>
    <div class="kpis">
      <div class="kpi"><div class="kpi-top"><span class="kpi-ic tone-primary">${H.icon('bars', 22)}</span></div><div><div class="kpi-v" style="font-size:22px">${H.fmt.money(a.totalPurchases)}</div><div class="kpi-l">إجمالي المشتريات</div></div></div>
      <div class="kpi"><div class="kpi-top"><span class="kpi-ic tone-success">${H.icon('done', 22)}</span></div><div><div class="kpi-v" style="font-size:22px">${H.fmt.money(a.totalPaid)}</div><div class="kpi-l">المبالغ المسددة</div></div></div>
      <div class="kpi"><div class="kpi-top"><span class="kpi-ic tone-warn">${H.icon('wallet', 22)}</span></div><div><div class="kpi-v" style="font-size:22px">${H.fmt.money(a.balance)}</div><div class="kpi-l">الرصيد المتبقي</div></div><div class="kpi-foot"><span style="color:${a.overdue ? 'var(--danger)' : ''}">متأخر: ${H.fmt.money(a.overdue)}</span></div></div>
      <div class="kpi"><div class="kpi-top"><span class="kpi-ic tone-info">${H.icon('shield', 22)}</span></div><div><div class="kpi-v" style="font-size:22px">${H.fmt.money(Math.max(0, a.creditAvailable))}</div><div class="kpi-l">الائتمان المتاح من ${H.fmt.compact(a.creditLimit)}</div></div>
        <div class="meter" style="margin:4px 0 0"><i style="width:${Math.min(100, (used / Math.max(1, a.creditLimit)) * 100)}%;background:${used > a.creditLimit ? 'var(--danger)' : 'var(--brand)'}"></i></div></div>
    </div>
    <div class="dash-grid">
      <div class="card span-7">
        <div class="card-head"><h3>${H.icon('file', 18)}الفواتير الآجلة</h3><small>${a.invoices.length} فاتورة · مدة السداد ${a.paymentTermsDays} يوماً</small></div>
        ${a.invoices.length ? `<div class="table-wrap" style="max-height:420px;overflow:auto"><table class="table table-cards"><thead><tr><th>الفاتورة</th><th>الإصدار</th><th>الاستحقاق</th><th class="num">المبلغ</th><th class="num">المتبقي</th><th>الحالة</th></tr></thead>
          <tbody>${a.invoices.map((i) => `<tr><td class="strong"><a class="link" href="#/admin/order/${i.orderId}"><span class="ltr">${esc(i.no)}</span></a></td><td data-label="الإصدار">${H.fmt.date(i.date)}</td><td data-label="الاستحقاق">${H.fmt.date(i.dueDate)}</td><td class="num" data-label="المبلغ">${H.fmt.money(i.amount)}</td><td class="num strong" data-label="المتبقي">${H.fmt.money(i.remaining)}</td><td>${H.invBadge(i.status)}</td></tr>`).join('')}</tbody></table></div>` : H.ui.empty({ icon: 'file', title: 'لا توجد فواتير' })}
      </div>
      <div class="span-5 stack">
        <div class="card"><div class="card-head"><h3>${H.icon('info', 18)}الإعدادات والصلاحيات</h3></div>
          <div class="card-body"><div class="kv">
            <div><small>الفروع المتاحة</small><b>${c.allowedBranches.map((b) => esc(H.orders.branchName(b))).join('، ')}</b></div>
            <div><small>الخصم العام</small><b>${c.discountPct}%</b></div>
            <div><small>أسعار خاصة</small><b>${d.special.length} منتج</b></div>
            <div><small>كشف الحساب للعميل</small><b>${c.showAccount ? 'ظاهر' : 'مخفي'}</b></div>
          </div><a class="link" href="#/admin/pricing" style="margin-top:12px;font-size:14px">إدارة الأسعار الخاصة ${H.icon('arrowLeft', 14)}</a></div></div>
        <div class="card"><div class="card-head"><h3>${H.icon('wallet', 18)}الدفعات</h3></div>
          ${a.payments.length ? `<div class="table-wrap" style="max-height:240px;overflow:auto"><table class="table"><tbody>${a.payments.map((p) => `<tr><td>${H.fmt.date(p.date)}<br><small class="muted">${esc(p.method)} · <span class="ltr">${esc(p.ref || '—')}</span></small></td><td class="num strong" style="color:var(--success)">${H.fmt.money(p.amount)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="card-body muted">لا توجد دفعات مسجلة.</div>'}</div>
      </div>
      <div class="card span-12">
        <div class="card-head"><h3>${H.icon('inbox', 18)}سجل الطلبات</h3><a class="link" href="#/admin/orders?customerId=${c.id}">عرض في إدارة الطلبات ${H.icon('arrowLeft', 14)}</a></div>
        ${d.orders.length ? `<div class="table-wrap" style="max-height:420px;overflow:auto"><table class="table table-cards"><thead><tr><th>رقم الطلب</th><th>التاريخ</th><th>الفرع</th><th class="num">المنتجات</th><th class="num">الإجمالي</th><th>الحالة</th></tr></thead>
          <tbody>${d.orders.map((o) => `<tr class="clickable" data-href="#/admin/order/${o.id}"><td class="strong"><span class="ltr">${esc(o.number)}</span></td><td data-label="التاريخ">${H.fmt.date(o.createdAt)}</td><td data-label="الفرع">${esc(H.orders.branchName(o.branch))}</td><td class="num" data-label="المنتجات">${o.itemsCount}</td><td class="num strong" data-label="الإجمالي">${H.fmt.money(o.total)}</td><td>${H.ui.statusBadge(o.status)}</td></tr>`).join('')}</tbody></table></div>` : H.ui.empty({ icon: 'inbox', title: 'لا توجد طلبات' })}
      </div>
    </div>`;

  H.on(view, 'click', 'tr[data-href]', (e, tr) => { if (!e.target.closest('a')) location.hash = tr.dataset.href; });
  H.on(view, 'click', '[data-edit]', async () => { if (await H.customerForm(c)) { H.ui.toast('تم حفظ بيانات العميل', 'success'); H.router.refresh(); } });
  H.on(view, 'click', '[data-pay]', async () => {
    const r = await H.ui.modal({
      title: 'تسجيل دفعة', icon: 'wallet', size: 'sm', subtitle: `الرصيد الحالي: ${H.fmt.money(a.balance)} — تُخصم الدفعة من أقدم الفواتير أولاً.`,
      body: `<form class="stack" style="gap:12px" onsubmit="return false">
        <div class="field"><label>المبلغ (ر.س)</label><input class="input" name="amount" type="number" min="0" step="0.01" dir="ltr" value="${Math.max(0, a.balance)}" autofocus></div>
        <div class="field"><label>طريقة السداد</label><select class="select" name="method"><option>تحويل بنكي</option><option>شيك</option><option>نقداً</option></select></div>
        <div class="field"><label>رقم المرجع</label><input class="input" name="ref" dir="ltr" placeholder="TRX-…"></div></form>`,
      actions: [{ label: 'إلغاء', kind: 'ghost', value: null }, { label: 'تسجيل الدفعة', kind: 'primary', icon: 'check', onClick: async (m, btn) => {
        const form = m.querySelector('form'); const dd = H.ui.formData(form);
        const restore = H.ui.busy(btn);
        try { await H.customers.recordPayment(c.id, dd); return true; } catch (ex) { restore(); if (ex.details) H.ui.showFieldErrors(form, ex.details); else H.ui.toast(ex.message, 'error'); return false; }
      } }],
    });
    if (r) { H.ui.toast('تم تسجيل الدفعة وتحديث الرصيد', 'success'); H.router.refresh(); }
  });
};
