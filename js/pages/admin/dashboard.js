/** Admin dashboard: KPIs, status strip, charts, recent orders. */
window.H = window.H || {};
H.pages = H.pages || {};

H.pages.adminDashboard = async function ({ view, isCurrent }) {
  const esc = H.esc;
  H.shell.setTitle('لوحة المعلومات', 'نظرة عامة على الطلبات والمبيعات');
  view.innerHTML = `<div class="kpis">${Array.from({ length: 4 }, () => '<div class="kpi"><div class="shimmer" style="height:42px;width:42px;border-radius:12px"></div><div class="shimmer" style="height:26px;width:60%"></div><div class="shimmer" style="height:12px;width:40%"></div></div>').join('')}</div><div class="dash-grid"><div class="card span-8 shimmer" style="height:340px"></div><div class="card span-4 shimmer" style="height:340px"></div></div>`;

  let d;
  try { d = await H.stats.dashboard(); } catch (ex) { if (isCurrent()) view.innerHTML = H.ui.errorState(ex); return; }
  if (!isCurrent()) return;
  const k = d.kpis;
  const S = H.meta.statuses;
  const delta = k.monthDelta == null ? '' : `<span class="delta ${k.monthDelta >= 0 ? 'up' : 'down'}">${H.icon(k.monthDelta >= 0 ? 'trendUp' : 'trendDown', 14)}${Math.abs(k.monthDelta * 100).toFixed(0)}%</span>`;

  view.innerHTML = `
    <div class="kpis">
      <a class="kpi hero-kpi" href="#/admin/reports">
        <div class="kpi-top"><span class="kpi-ic" style="background:rgba(255,255,255,.1);color:#7fd0ff">${H.icon('wallet', 22)}</span>${H.charts.spark(d.byMonth.map((m) => m.revenue), '#7fd0ff')}</div>
        <div><div class="kpi-v">${H.fmt.money(k.totalSales)}</div><div class="kpi-l">إجمالي المبيعات (طلبات مسلّمة)</div></div>
        <div class="kpi-foot"><span>هذا الشهر: ${H.fmt.compact(k.monthSales)} ر.س</span>${delta}</div>
      </a>
      <a class="kpi" href="#/admin/orders?status=received" style="animation-delay:.05s">
        <div class="kpi-top"><span class="kpi-ic tone-info">${H.icon('inbox', 22)}</span>${k.newOrders ? '<span class="new-dot"></span>' : ''}</div>
        <div><div class="kpi-v">${k.newOrders}</div><div class="kpi-l">طلبات جديدة بانتظار المراجعة</div></div>
        <div class="kpi-foot"><span>قيد المراجعة: ${k.reviewing}</span><span>${H.icon('arrowLeft', 14)}</span></div>
      </a>
      <a class="kpi" href="#/admin/orders?status=open" style="animation-delay:.1s">
        <div class="kpi-top"><span class="kpi-ic tone-violet">${H.icon('package', 22)}</span></div>
        <div><div class="kpi-v">${k.preparing}</div><div class="kpi-l">طلبات معتمدة / قيد التجهيز</div></div>
        <div class="kpi-foot"><span>جاهزة للاستلام: ${k.ready}</span><span>مكتملة: ${H.fmt.num(k.completed)}</span></div>
      </a>
      <a class="kpi" href="#/admin/customers" style="animation-delay:.15s">
        <div class="kpi-top"><span class="kpi-ic tone-success">${H.icon('users', 22)}</span></div>
        <div><div class="kpi-v">${k.customers}<span class="cur"> / ${k.customersTotal}</span></div><div class="kpi-l">عملاء معتمدون نشطون</div></div>
        <div class="kpi-foot"><span>المنتجات: ${k.products}</span><span style="color:${k.lowStock ? 'var(--warn)' : ''}">كمية محدودة: ${k.lowStock}</span></div>
      </a>
    </div>

    <div class="status-strip">
      ${Object.keys(S).map((s) => `<a class="sstat" href="#/admin/orders?status=${s}"><b>${d.counts[s]}</b>${H.ui.statusBadge(s)}</a>`).join('')}
    </div>

    <div class="dash-grid">
      <div class="card span-8">
        <div class="card-head"><h3>${H.icon('chart', 18)}المبيعات الشهرية</h3><small>آخر 8 أشهر · شامل الضريبة · بدون المرفوض والملغي</small></div>
        <div class="card-body"><div id="ch-sales"></div></div>
      </div>
      <div class="card span-4">
        <div class="card-head"><h3>${H.icon('store', 18)}الطلبات حسب الفرع</h3></div>
        <div class="card-body"><div id="ch-branch"></div>
          <div class="kv" style="margin-top:16px">${d.byBranch.map((b) => `<div><small>${esc(b.label)}</small><b>${H.fmt.num(b.orders)} طلب</b></div>`).join('')}</div>
        </div>
      </div>
      <div class="card span-6">
        <div class="card-head"><h3>${H.icon('fire', 18)}أكثر القطع طلباً</h3><small>آخر 90 يوماً · بالكمية</small></div>
        <div class="card-body"><div id="ch-top"></div></div>
      </div>
      <div class="card span-6">
        <div class="card-head"><h3>${H.icon('users', 18)}نشاط العملاء</h3><small>آخر 90 يوماً · بقيمة الطلبات</small></div>
        <div class="card-body"><div id="ch-cust"></div></div>
      </div>
      <div class="card span-12">
        <div class="card-head"><h3>${H.icon('inbox', 18)}أحدث الطلبات</h3><a class="link" href="#/admin/orders">كل الطلبات ${H.icon('arrowLeft', 16)}</a></div>
        <div class="table-wrap"><table class="table table-cards">
          <thead><tr><th>رقم الطلب</th><th>العميل</th><th>التاريخ</th><th>الفرع</th><th class="num">الإجمالي</th><th>الحالة</th></tr></thead>
          <tbody>${d.recent.map((o) => `<tr class="clickable" data-href="#/admin/order/${o.id}">
            <td class="strong"><span class="ltr">${esc(o.number)}</span>${o.status === 'received' ? ' <span class="new-dot"></span>' : ''}</td>
            <td data-label="العميل">${esc(o.customerName)}</td><td data-label="التاريخ">${H.fmt.ago(o.createdAt)}</td>
            <td data-label="الفرع">${esc(H.orders.branchName(o.branch))}</td><td class="num strong" data-label="الإجمالي">${H.fmt.money(o.total)}</td><td>${H.ui.statusBadge(o.status)}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>
    </div>`;

  H.charts.area(view.querySelector('#ch-sales'), d.byMonth.map((m) => ({ label: m.label, value: m.revenue, orders: m.orders })), { sub: (m) => `${m.orders} طلب` });
  H.charts.split(view.querySelector('#ch-branch'), d.byBranch.map((b) => ({ label: b.label, value: b.revenue, sub: `${b.orders} طلب` })));
  H.charts.hbars(view.querySelector('#ch-top'), d.top, {
    valueKey: 'qty', format: (v) => H.fmt.num(v) + ' قطعة',
    labelHtml: (r) => `${esc(r.name)} <small class="ltr">${esc(r.partNumber)}</small>`,
    tip: (r) => `<b>${esc(r.name)}</b><span>${H.fmt.num(r.qty)} قطعة · ${r.orders} طلب</span><small>${H.fmt.moneyText(r.revenue)}</small>`,
  });
  H.charts.hbars(view.querySelector('#ch-cust'), d.activity, {
    valueKey: 'revenue', color: '#2a4fa8',
    labelHtml: (r) => esc(r.label),
    tip: (r) => `<b>${esc(r.label)}</b><span>${H.fmt.moneyText(r.revenue)}</span><small>${r.orders} طلب</small>`,
  });
  H.on(view, 'click', 'tr[data-href]', (e, tr) => { location.hash = tr.dataset.href; });
};
