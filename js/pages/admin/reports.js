/** Admin reports: sales by period / branch / customer, top & least products, order log. Export CSV + print/PDF. */
window.H = window.H || {};
H.pages = H.pages || {};

H.pages.adminReports = async function ({ view, query, isCurrent }) {
  const esc = H.esc;
  H.shell.setTitle('التقارير والفواتير', 'تحليل المبيعات والطلبات مع إمكانية التصدير والطباعة');
  const today = new Date();
  const presets = {
    month: [new Date(today.getFullYear(), today.getMonth(), 1), today, 'day'],
    quarter: [new Date(today.getFullYear(), today.getMonth() - 2, 1), today, 'month'],
    half: [new Date(today.getFullYear(), today.getMonth() - 5, 1), today, 'month'],
    year: [new Date(today.getFullYear(), 0, 1), today, 'month'],
    all: [new Date(today.getFullYear() - 2, 0, 1), today, 'month'],
  };
  const f = { preset: query.preset || 'half', from: '', to: '', groupBy: '', branch: query.branch || '' };
  const applyPreset = () => { const p = presets[f.preset]; if (p) { f.from = H.fmt.isoDate(p[0]); f.to = H.fmt.isoDate(p[1]); f.groupBy = p[2]; } };
  applyPreset();
  let data;

  view.innerHTML = `
    <div class="card no-print" style="margin-bottom:18px">
      <div class="filters-bar" style="border:0">
        <div class="tabs" id="r-presets">${[['month', 'هذا الشهر'], ['quarter', '3 أشهر'], ['half', '6 أشهر'], ['year', 'هذه السنة'], ['all', 'الكل']].map(([k, l]) => `<button data-preset="${k}" class="${f.preset === k ? 'active' : ''}">${l}</button>`).join('')}</div>
        <input class="input" type="date" id="r-from" value="${f.from}" aria-label="من">
        <input class="input" type="date" id="r-to" value="${f.to}" aria-label="إلى">
        <select class="select" id="r-group"><option value="day">يومي</option><option value="month">شهري</option><option value="year">سنوي</option></select>
        <select class="select" id="r-branch"><option value="">كل الفروع</option>${H.meta.branches.map((b) => `<option value="${b.id}" ${f.branch === b.id ? 'selected' : ''}>${b.name}</option>`).join('')}</select>
        <span class="spacer"></span>
        <button class="btn btn-ghost btn-sm" data-export="periods">${H.icon('download', 16)}<span>تصدير Excel</span></button>
        <button class="btn btn-navy btn-sm" data-print>${H.icon('printer', 16)}<span>طباعة / PDF</span></button>
      </div>
    </div>
    <div class="print-head print-only" style="display:none"><img src="assets/logo-full.png" alt=""><div><b>تقرير المبيعات</b><br><small id="r-print-range"></small></div></div>
    <div id="r-body">${H.ui.skeletonRows(8)}</div>`;

  const body = view.querySelector('#r-body');
  const syncInputs = () => { view.querySelector('#r-from').value = f.from; view.querySelector('#r-to').value = f.to; view.querySelector('#r-group').value = f.groupBy; };
  syncInputs();

  async function load() {
    H.router.setQuery({ preset: f.preset, branch: f.branch });
    view.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('active', b.dataset.preset === f.preset));
    body.style.opacity = '.55';
    data = await H.stats.report(f);
    if (!isCurrent()) return;
    body.style.opacity = '';
    const t = data.totals;
    view.querySelector('#r-print-range').textContent = `من ${f.from} إلى ${f.to}${f.branch ? ' · ' + H.orders.branchName(f.branch) : ''} — بيانات تجريبية`;
    const gl = { day: 'اليوم', month: 'الشهر', year: 'السنة' }[f.groupBy];
    body.innerHTML = `
      <div class="kpis">
        <div class="kpi hero-kpi"><div class="kpi-top"><span class="kpi-ic" style="background:rgba(255,255,255,.1);color:#7fd0ff">${H.icon('wallet', 22)}</span></div><div><div class="kpi-v">${H.fmt.money(t.total)}</div><div class="kpi-l">إجمالي قيمة الطلبات (شامل الضريبة)</div></div><div class="kpi-foot"><span>قبل الضريبة ${H.fmt.compact(t.subtotal)} · ضريبة ${H.fmt.compact(t.vat)}</span></div></div>
        <div class="kpi"><div class="kpi-top"><span class="kpi-ic tone-info">${H.icon('inbox', 22)}</span></div><div><div class="kpi-v">${H.fmt.num(t.orders)}</div><div class="kpi-l">طلبات محتسبة</div></div><div class="kpi-foot"><span>من أصل ${t.allOrders} (بدون المرفوض والملغي)</span></div></div>
        <div class="kpi"><div class="kpi-top"><span class="kpi-ic tone-violet">${H.icon('chart', 22)}</span></div><div><div class="kpi-v">${H.fmt.money(t.avg)}</div><div class="kpi-l">متوسط قيمة الطلب</div></div></div>
        <div class="kpi"><div class="kpi-top"><span class="kpi-ic tone-success">${H.icon('package', 22)}</span></div><div><div class="kpi-v">${H.fmt.num(t.qty)}</div><div class="kpi-l">إجمالي القطع المطلوبة</div></div></div>
      </div>
      <div class="dash-grid">
        <div class="card span-8"><div class="card-head"><h3>${H.icon('bars', 18)}المبيعات حسب ${gl} والفرع</h3><small>شامل الضريبة</small></div><div class="card-body"><div id="r-ch-period"></div></div></div>
        <div class="card span-4"><div class="card-head"><h3>${H.icon('store', 18)}المبيعات حسب الفرع</h3></div><div class="card-body"><div id="r-ch-branch"></div></div></div>
        <div class="card span-12"><div class="card-head"><h3>${H.icon('calendar', 18)}الطلبات حسب ${gl}</h3><button class="btn btn-ghost btn-xs no-print" data-export="periods">${H.icon('download', 14)}<span>تصدير</span></button></div>
          ${data.rows.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${gl}</th><th class="num">الطلبات</th><th class="num">القطع</th>${H.meta.branches.map((b) => `<th class="num">${b.name}</th>`).join('')}<th class="num">قبل الضريبة</th><th class="num">الضريبة</th><th class="num">الإجمالي</th></tr></thead>
          <tbody>${data.rows.map((r) => `<tr><td class="strong">${esc(r.label)}</td><td class="num">${r.orders}</td><td class="num">${H.fmt.num(r.qty)}</td>${H.meta.branches.map((b) => `<td class="num">${H.fmt.money(r[b.id], false)}</td>`).join('')}<td class="num">${H.fmt.money(r.subtotal, false)}</td><td class="num">${H.fmt.money(r.vat, false)}</td><td class="num strong">${H.fmt.money(r.total)}</td></tr>`).join('')}</tbody>
          <tfoot><tr><td>الإجمالي</td><td class="num">${t.orders}</td><td class="num">${H.fmt.num(t.qty)}</td>${H.meta.branches.map((b) => `<td class="num">${H.fmt.money(data.byBranch.find((x) => x.id === b.id).total, false)}</td>`).join('')}<td class="num">${H.fmt.money(t.subtotal, false)}</td><td class="num">${H.fmt.money(t.vat, false)}</td><td class="num">${H.fmt.money(t.total)}</td></tr></tfoot></table></div>` : H.ui.empty({ icon: 'bars', title: 'لا توجد طلبات في هذه الفترة' })}
        </div>
        <div class="card span-6"><div class="card-head"><h3>${H.icon('fire', 18)}المنتجات الأكثر مبيعاً</h3><button class="btn btn-ghost btn-xs no-print" data-export="top">${H.icon('download', 14)}</button></div><div class="card-body"><div id="r-top"></div></div></div>
        <div class="card span-6"><div class="card-head"><h3>${H.icon('trendDown', 18)}المنتجات الأقل طلباً</h3><button class="btn btn-ghost btn-xs no-print" data-export="least">${H.icon('download', 14)}</button></div>
          <div class="table-wrap"><table class="table"><thead><tr><th>المنتج</th><th class="num">الكمية</th><th class="num">الطلبات</th></tr></thead><tbody>${data.least.map((p) => `<tr><td><div class="t-prod">${H.ui.img(p)}<div><b>${esc(p.name)}</b><small class="ltr">${esc(p.partNumber)}</small></div></div></td><td class="num" style="color:${p.qty ? '' : 'var(--danger)'};font-weight:600">${H.fmt.num(p.qty)}</td><td class="num">${p.orders}</td></tr>`).join('')}</tbody></table></div></div>
        <div class="card span-6"><div class="card-head"><h3>${H.icon('users', 18)}المبيعات حسب العميل</h3><button class="btn btn-ghost btn-xs no-print" data-export="customers">${H.icon('download', 14)}</button></div>
          <div class="table-wrap"><table class="table"><thead><tr><th>العميل</th><th class="num">الطلبات</th><th class="num">الإجمالي</th></tr></thead><tbody>${data.byCustomer.map((c) => `<tr class="clickable" data-href="#/admin/customer/${c.id}"><td><b>${esc(c.company)}</b> <small class="muted ltr">${esc(c.customerNo)}</small></td><td class="num">${c.orders}</td><td class="num strong">${H.fmt.money(c.total)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">لا توجد بيانات</td></tr>'}</tbody></table></div></div>
        <div class="card span-6"><div class="card-head"><h3>${H.icon('history', 18)}سجل الطلبات</h3><small>${data.log.length} طلب</small><button class="btn btn-ghost btn-xs no-print" data-export="log">${H.icon('download', 14)}</button></div>
          <div class="table-wrap" style="max-height:440px;overflow:auto"><table class="table"><thead><tr><th>الطلب</th><th>العميل</th><th class="num">الإجمالي</th><th>الحالة</th></tr></thead><tbody>${data.log.slice(0, 200).map((o) => `<tr class="clickable" data-href="#/admin/order/${o.id}"><td><b class="ltr">${esc(o.number)}</b><br><small class="muted">${H.fmt.date(o.createdAt)}</small></td><td>${esc(o.customerName)}</td><td class="num strong">${H.fmt.money(o.total)}</td><td>${H.ui.statusBadge(o.status)}</td></tr>`).join('')}</tbody></table></div></div>
      </div>`;

    if (data.rows.length) H.charts.columns(body.querySelector('#r-ch-period'), data.rows.map((r) => ({ label: f.groupBy === 'day' ? r.key.slice(8) : r.label, values: H.meta.branches.map((b) => r[b.id]) })), H.meta.branches.map((b) => ({ name: b.name })));
    else body.querySelector('#r-ch-period').innerHTML = H.ui.empty({ icon: 'bars', title: 'لا توجد بيانات' });
    H.charts.split(body.querySelector('#r-ch-branch'), data.byBranch.map((b) => ({ label: b.label, value: b.total, sub: `${b.orders} طلب` })));
    H.charts.hbars(body.querySelector('#r-top'), data.top.length ? data.top : [], {
      valueKey: 'qty', format: (v) => H.fmt.num(v) + ' قطعة',
      labelHtml: (r) => `${esc(r.name)} <small class="ltr">${esc(r.partNumber)}</small>`,
      tip: (r) => `<b>${esc(r.name)}</b><span>${H.fmt.num(r.qty)} قطعة</span><small>${H.fmt.moneyText(r.revenue)}</small>`,
    });
  }

  const exporters = {
    periods: () => H.downloadCSV(`sales-report-${f.from}_${f.to}.csv`, ['الفترة', 'الطلبات', 'القطع', ...H.meta.branches.map((b) => b.name), 'قبل الضريبة', 'الضريبة', 'الإجمالي'], data.rows.map((r) => [r.label, r.orders, r.qty, ...H.meta.branches.map((b) => r[b.id]), r.subtotal, r.vat, r.total])),
    top: () => H.downloadCSV(`top-products-${f.from}_${f.to}.csv`, ['رقم القطعة', 'المنتج', 'الشركة', 'الكمية', 'عدد الطلبات', 'القيمة قبل الضريبة'], data.top.map((p) => [p.partNumber, p.name, p.brand, p.qty, p.orders, p.revenue])),
    least: () => H.downloadCSV(`least-products-${f.from}_${f.to}.csv`, ['رقم القطعة', 'المنتج', 'الشركة', 'الكمية', 'عدد الطلبات'], data.least.map((p) => [p.partNumber, p.name, p.brand, p.qty, p.orders])),
    customers: () => H.downloadCSV(`sales-by-customer-${f.from}_${f.to}.csv`, ['رقم العميل', 'العميل', 'الطلبات', 'الإجمالي'], data.byCustomer.map((c) => [c.customerNo, c.company, c.orders, c.total])),
    log: () => H.downloadCSV(`orders-log-${f.from}_${f.to}.csv`, ['رقم الطلب', 'التاريخ', 'العميل', 'الفرع', 'المنتجات', 'الإجمالي', 'الحالة'], data.log.map((o) => [o.number, o.createdAt.slice(0, 10), o.customerName, H.orders.branchName(o.branch), o.itemsCount, o.total, H.meta.statuses[o.status].label])),
  };

  H.on(view, 'click', '[data-preset]', (e, b) => { f.preset = b.dataset.preset; applyPreset(); syncInputs(); load(); });
  view.querySelector('#r-from').onchange = (e) => { f.from = e.target.value; f.preset = ''; load(); };
  view.querySelector('#r-to').onchange = (e) => { f.to = e.target.value; f.preset = ''; load(); };
  view.querySelector('#r-group').onchange = (e) => { f.groupBy = e.target.value; load(); };
  view.querySelector('#r-branch').onchange = (e) => { f.branch = e.target.value; load(); };
  H.on(view, 'click', '[data-export]', (e, b) => { if (!data) return; exporters[b.dataset.export](); H.ui.toast('تم تصدير الملف (يفتح في Excel)', 'success'); });
  H.on(view, 'click', '[data-print]', () => window.print());
  H.on(view, 'click', 'tr[data-href]', (e, tr) => { location.hash = tr.dataset.href; });
  await load();
};
