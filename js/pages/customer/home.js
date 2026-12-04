/** Customer home: welcome + search, stats, categories, product showcases. */
window.H = window.H || {};
H.pages = H.pages || {};

H.pages.home = async function ({ view, user, isCurrent }) {
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'صباح الخير' : 'مساء الخير';

  view.innerHTML = `
    <section class="hero">
      <div class="hero-in">
        <div>
          <span class="hero-hello">${H.icon('sparkle', 14)} ${greet}</span>
          <h1>أهلاً بك، <span>${H.esc(user.name)}</span></h1>
          <p>${H.esc(user.company)} — تصفّح أكثر من ${H.store.get().products.filter((p) => p.active).length} قطعة غيار بأسعار الجملة الخاصة بحسابك، واطلب من فرع جدة أو الرياض مباشرة.</p>
          <form class="hero-search" autocomplete="off">
            ${H.icon('search', 22)}
            <input name="q" type="search" placeholder="اكتب رقم القطعة أو اسمها أو نوع السيارة…" aria-label="بحث عن قطعة">
            <button class="btn btn-primary" type="submit">${H.icon('search', 18)}<span>بحث</span></button>
          </form>
          <div class="hero-tags">عمليات بحث شائعة:
            ${['04465-33450', 'فلتر زيت', 'بواجي', 'كامري', 'بطارية'].map((t) => `<button type="button" data-q="${H.esc(t)}">${H.esc(t)}</button>`).join('')}
          </div>
        </div>
        <div class="hero-art"><img src="${H.partImage('brake-disc')}" alt=""></div>
      </div>
    </section>
    <div class="stats" id="home-stats">${Array.from({ length: 4 }, () => '<div class="stat"><div class="shimmer" style="width:48px;height:48px;border-radius:14px"></div><div style="flex:1"><div class="shimmer" style="height:20px;width:50%;margin-bottom:8px"></div><div class="shimmer" style="height:12px;width:70%"></div></div></div>').join('')}</div>

    <section class="section">
      <div class="section-head"><div><h2>${H.icon('grid', 22)}تصفّح حسب التصنيف</h2><p>اختر تصنيفاً للوصول السريع إلى القطع المطلوبة</p></div><a class="link" href="#/catalog">كل القطع ${H.icon('arrowLeft', 16)}</a></div>
      <div class="cats" id="home-cats"></div>
    </section>

    <section class="section">
      <div class="section-head">
        <div><h2>${H.icon('box', 22)}قطع الغيار</h2><p>مختارات محدّثة من الكتالوج</p></div>
        <div class="tabs" role="tablist">
          <button class="active" data-tab="popular">${H.icon('fire', 16)}الأكثر طلباً</button>
          <button data-tab="newest">${H.icon('sparkle', 16)}أحدث القطع</button>
          <button data-tab="inStock">${H.icon('check', 16)}متوفرة الآن</button>
        </div>
      </div>
      <div id="home-products">${H.ui.skeletonCards(8)}</div>
    </section>`;

  const go = (q) => H.router.go('/catalog?q=' + encodeURIComponent(q));
  view.querySelector('.hero-search').addEventListener('submit', (e) => { e.preventDefault(); const q = e.target.q.value.trim(); q ? go(q) : H.router.go('/catalog'); });
  H.on(view, 'click', '[data-q]', (e, b) => go(b.dataset.q));
  H.pc.bindAdd(view);

  const [stats, show] = await Promise.all([H.orders.myStats(), H.products.showcase()]);
  if (!isCurrent()) return;

  const S = H.meta.statuses;
  view.querySelector('#home-stats').innerHTML = `
    <a class="stat" href="#/orders/current"><span class="stat-ic tone-info">${H.icon('clock', 24)}</span><div><div class="stat-v">${stats.current}</div><div class="stat-l">الطلبات الحالية</div></div></a>
    <a class="stat" href="#/orders/current"><span class="stat-ic tone-violet">${H.icon('package', 24)}</span><div><div class="stat-v">${stats.preparing}</div><div class="stat-l">قيد التجهيز</div>${stats.ready ? `<div class="stat-sub" style="color:var(--teal);font-weight:600">${stats.ready} جاهز للاستلام</div>` : ''}</div></a>
    <a class="stat" href="#/orders/history"><span class="stat-ic tone-success">${H.icon('history', 24)}</span><div><div class="stat-v">${stats.history}</div><div class="stat-l">الطلبات السابقة</div></div></a>
    ${stats.last
      ? `<a class="stat" href="#/order/${stats.last.id}"><span class="stat-ic tone-primary">${H.icon('file', 24)}</span><div style="min-width:0"><div class="stat-l">آخر طلب</div><div style="font-weight:800" class="ltr">${stats.last.number}</div><div class="stat-sub">${H.fmt.ago(stats.last.createdAt)} · ${S[stats.last.status].label}</div></div></a>`
      : `<a class="stat" href="#/catalog"><span class="stat-ic tone-primary">${H.icon('file', 24)}</span><div><div class="stat-l">آخر طلب</div><div class="stat-sub">لا توجد طلبات بعد</div></div></a>`}`;

  view.querySelector('#home-cats').innerHTML = show.categories.map((c) => `
    <a class="cat" href="#/catalog?category=${c.id}"><span class="cat-ic">${H.icon(c.icon, 26)}</span><b>${H.esc(c.name)}</b><small>${c.count} قطعة</small></a>`).join('');

  const box = view.querySelector('#home-products');
  const renderTab = (k) => { box.innerHTML = show[k].length ? H.pc.grid(show[k]) : H.ui.empty({ title: 'لا توجد قطع', icon: 'box' }); };
  renderTab('popular');
  H.on(view, 'click', '[data-tab]', (e, b) => {
    view.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('active', x === b));
    renderTab(b.dataset.tab);
  });
};
