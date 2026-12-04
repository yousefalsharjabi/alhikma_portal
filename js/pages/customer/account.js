/** Customer invoices (credit sales) and account/profile page. */
window.H = window.H || {};
H.pages = H.pages || {};

const INV_STATUS = {
  paid: ['مسددة', 'success'], partial: ['مسددة جزئياً', 'primary'], due: ['مستحقة', 'warn'], overdue: ['متأخرة', 'danger'], hidden: ['صادرة', 'muted'],
};
H.invBadge = (s) => `<span class="badge tone-${INV_STATUS[s][1]}"><i class="dot"></i>${INV_STATUS[s][0]}</span>`;

H.pages.invoices = async function ({ view, isCurrent }) {
  const esc = H.esc;
  view.innerHTML = `<div class="page-head"><div><h1>الفواتير وكشف الحساب</h1><p>فواتير الطلبات المسلّمة بنظام البيع الآجل.</p></div></div><div class="card">${H.ui.skeletonRows(5)}</div>`;
  let data;
  try { data = await H.customers.me(); } catch (ex) { if (isCurrent()) view.innerHTML = H.ui.errorState(ex); return; }
  if (!isCurrent()) return;
  const a = data.account;
  const used = a ? Math.max(0, a.creditLimit - a.creditAvailable) : 0;

  view.innerHTML = `
    <div class="page-head"><div><h1>الفواتير وكشف الحساب</h1><p>فواتير الطلبات المسلّمة بنظام البيع الآجل — لا يوجد دفع إلكتروني في المنصة.</p></div>
      <button class="btn btn-ghost btn-sm" data-print>${H.icon('printer', 16)}<span>طباعة الكشف</span></button></div>
    ${a ? `
    <div class="stats" style="margin-top:0;margin-bottom:18px">
      <div class="stat"><span class="stat-ic tone-primary">${H.icon('bars', 24)}</span><div><div class="stat-l">إجمالي المشتريات</div><div class="stat-v" style="font-size:19px">${H.fmt.money(a.totalPurchases)}</div></div></div>
      <div class="stat"><span class="stat-ic tone-success">${H.icon('done', 24)}</span><div><div class="stat-l">المبالغ المسددة</div><div class="stat-v" style="font-size:19px">${H.fmt.money(a.totalPaid)}</div></div></div>
      <div class="stat"><span class="stat-ic tone-warn">${H.icon('wallet', 24)}</span><div><div class="stat-l">الرصيد المستحق</div><div class="stat-v" style="font-size:19px">${H.fmt.money(a.balance)}</div>${a.overdue > 0 ? `<div class="stat-sub" style="color:var(--danger);font-weight:600">متأخر: ${H.fmt.money(a.overdue)}</div>` : ''}</div></div>
      <div class="stat"><span class="stat-ic tone-info">${H.icon('calendar', 24)}</span><div><div class="stat-l">أقرب تاريخ استحقاق</div><div class="stat-v" style="font-size:17px">${a.nextDue ? H.fmt.date(a.nextDue) : '—'}</div><div class="stat-sub">مدة السداد ${a.paymentTermsDays} يوماً</div></div></div>
    </div>
    <div class="card card-pad" style="margin-bottom:18px">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><b>الحد الائتماني</b><span class="muted">المتاح: <b style="color:var(--ink)">${H.fmt.money(Math.max(0, a.creditAvailable))}</b> من ${H.fmt.money(a.creditLimit)}</span></div>
      <div class="meter"><i style="width:${Math.min(100, (used / a.creditLimit) * 100)}%;background:${used / a.creditLimit > .85 ? 'var(--danger)' : 'var(--brand)'}"></i></div>
      <div class="meter-legend"><span><i style="background:var(--brand)"></i>مستخدم (رصيد + طلبات مفتوحة)</span><span><i style="background:var(--line)"></i>متاح</span></div>
    </div>` : `<div class="notice info" style="margin-bottom:18px">${H.icon('info', 20)}<div><b>كشف الحساب غير مفعّل لحسابك</b>للاستفسار عن الرصيد والمستحقات يرجى التواصل مع قسم الحسابات.</div></div>`}

    <div class="card">
      <div class="card-head"><h3>${H.icon('file', 18)}سجل الفواتير</h3><small>${data.invoices.length} فاتورة</small></div>
      ${data.invoices.length ? `<div class="table-wrap"><table class="table table-cards">
        <thead><tr><th>رقم الفاتورة</th><th>الطلب</th><th>تاريخ الإصدار</th><th>تاريخ الاستحقاق</th><th>الفرع</th><th class="num">المبلغ</th>${a ? '<th class="num">المتبقي</th>' : ''}<th>الحالة</th></tr></thead>
        <tbody>${data.invoices.map((i) => `<tr>
          <td class="strong"><span class="ltr">${esc(i.no)}</span></td>
          <td data-label="الطلب"><a class="link" href="#/order/${i.orderId}"><span class="ltr">${esc(i.orderNumber)}</span></a></td>
          <td data-label="الإصدار">${H.fmt.date(i.date)}</td><td data-label="الاستحقاق">${H.fmt.date(i.dueDate)}</td>
          <td data-label="الفرع">${esc(H.orders.branchName(i.branch))}</td>
          <td class="num strong" data-label="المبلغ">${H.fmt.money(i.amount)}</td>
          ${a ? `<td class="num" data-label="المتبقي">${H.fmt.money(i.remaining)}</td>` : ''}
          <td>${H.invBadge(i.status)}</td></tr>`).join('')}</tbody></table></div>`
      : H.ui.empty({ icon: 'file', title: 'لا توجد فواتير بعد', text: 'تصدر الفاتورة تلقائياً عند تسليم الطلب.' })}
    </div>
    ${a && a.payments.length ? `<div class="card" style="margin-top:18px"><div class="card-head"><h3>${H.icon('wallet', 18)}الدفعات المسجلة</h3></div>
      <div class="table-wrap"><table class="table table-cards"><thead><tr><th>التاريخ</th><th>الطريقة</th><th>المرجع</th><th class="num">المبلغ</th></tr></thead>
      <tbody>${a.payments.map((p) => `<tr><td>${H.fmt.date(p.date)}</td><td data-label="الطريقة">${esc(p.method)}</td><td data-label="المرجع"><span class="ltr">${esc(p.ref || '—')}</span></td><td class="num strong" data-label="المبلغ">${H.fmt.money(p.amount)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`;
  H.on(view, 'click', '[data-print]', () => window.print());
};

H.pages.account = async function ({ view, isCurrent }) {
  const esc = H.esc;
  view.innerHTML = `<div class="card">${H.ui.skeletonRows(5)}</div>`;
  let data;
  try { data = await H.customers.me(); } catch (ex) { if (isCurrent()) view.innerHTML = H.ui.errorState(ex); return; }
  if (!isCurrent()) return;
  const c = data.customer;
  view.innerHTML = `
    <div class="page-head"><div><h1>حسابي</h1><p>بيانات المنشأة وإعدادات الدخول.</p></div></div>
    <div class="two-col">
      <div class="stack">
        <div class="card">
          <div class="card-head"><h3>${H.icon('store', 18)}بيانات المنشأة</h3><small>رقم العميل: <b class="ltr">${esc(c.customerNo)}</b></small></div>
          <div class="card-body"><div class="kv">
            <div><small>اسم المنشأة</small><b>${esc(c.company)}</b></div>
            <div><small>المسؤول</small><b>${esc(c.contact)}</b></div>
            <div><small>رقم الجوال</small><b class="ltr">${esc(c.phone)}</b></div>
            <div><small>المدينة</small><b>${esc(c.city)}</b></div>
            <div><small>اسم المستخدم</small><b class="ltr">${esc(c.username)}</b></div>
            <div><small>الفروع المتاحة</small><b>${c.allowedBranches.map((b) => esc(H.orders.branchName(b))).join('، ')}</b></div>
            <div><small>مدة السداد</small><b>${c.paymentTermsDays} يوماً</b></div>
            <div><small>خصم الحساب</small><b>${c.discountPct ? c.discountPct + '%' : '—'}</b></div>
          </div>
          <p class="muted" style="font-size:13px;margin-top:14px">${H.icon('info', 14)} لتعديل بيانات المنشأة يرجى التواصل مع إدارة المبيعات.</p></div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>${H.icon('lock', 18)}تغيير كلمة المرور</h3></div>
        <form class="card-body stack" style="gap:14px" novalidate>
          <div class="field"><label>كلمة المرور الحالية</label><input class="input" type="password" name="current" dir="ltr" autocomplete="current-password"></div>
          <div class="field"><label>كلمة المرور الجديدة</label><input class="input" type="password" name="next" dir="ltr" autocomplete="new-password"><span class="hint">6 أحرف على الأقل</span></div>
          <div class="field"><label>تأكيد كلمة المرور الجديدة</label><input class="input" type="password" name="confirm" dir="ltr" autocomplete="new-password"></div>
          <button class="btn btn-primary" type="submit">${H.icon('check', 18)}<span>حفظ كلمة المرور</span></button>
        </form>
      </div>
    </div>`;
  const form = view.querySelector('form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = H.ui.formData(form);
    if (d.next !== d.confirm) return H.ui.showFieldErrors(form, { confirm: 'كلمتا المرور غير متطابقتين' });
    const restore = H.ui.busy(form.querySelector('[type=submit]'), 'جارٍ الحفظ…');
    try {
      await H.auth.changeMyPassword(d.current, d.next);
      restore(); form.reset(); H.ui.showFieldErrors(form, {});
      H.ui.toast('تم تغيير كلمة المرور بنجاح', 'success');
    } catch (ex) {
      restore();
      H.ui.showFieldErrors(form, ex.code === 'invalid' ? { current: ex.message } : { next: ex.message });
    }
  });
};
