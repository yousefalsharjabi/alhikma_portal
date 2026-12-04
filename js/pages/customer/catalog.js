/** Catalog: instant search, filters (category / make / brand / branch / availability), sorting, grid/list. */
window.H = window.H || {};
H.pages = H.pages || {};

H.pages.catalog = async function ({ view, query, isCurrent }) {
  const facets = H.products.facets();
  const f = {
    q: query.q || '', category: query.category || '', make: query.make || '', brand: query.brand || '',
    branch: query.branch || '', availability: query.availability || '', sort: query.sort || 'relevance',
    page: Number(query.page) || 1, pageSize: 12,
  };
  let listView = (() => { try { return localStorage.getItem('hikma-list-view') === '1'; } catch (e) { return false; } })();
  const esc = H.esc;

  const radio = (name, value, label, current) =>
    `<label class="fopt ${current === value ? 'on' : ''}"><input type="radio" name="${name}" value="${esc(value)}" ${current === value ? 'checked' : ''}><span>${esc(label)}</span></label>`;

  function filtersHtml() {
    return `
      <div class="filters-head"><h3>${H.icon('sliders', 18)}تصفية النتائج</h3><button class="link" data-clear style="font-size:13px">مسح الكل</button></div>
      <div class="fgroup"><h4>التصنيف</h4><div class="fopts">${radio('category', '', 'جميع التصنيفات', f.category)}${facets.categories.map((c) => radio('category', c.id, c.name, f.category)).join('')}</div></div>
      <div class="fgroup"><h4>نوع السيارة</h4><div class="fopts">${radio('make', '', 'الكل', f.make)}${facets.makes.map((m) => radio('make', m, m, f.make)).join('')}</div></div>
      <div class="fgroup"><h4>الشركة المصنعة</h4><select class="select select-sm" name="brand"><option value="">جميع الشركات</option>${facets.brands.map((b) => `<option ${f.brand === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></div>
      <div class="fgroup"><h4>الفرع</h4><div class="fopts">${radio('branch', '', 'جميع الفروع', f.branch)}${facets.branches.map((b) => radio('branch', b.id, 'متوفر في ' + b.name, f.branch)).join('')}</div></div>
      <div class="fgroup"><h4>حالة التوفر</h4><div class="fopts">${radio('availability', '', 'الكل', f.availability)}${radio('availability', 'in', 'متوفر', f.availability)}${radio('availability', 'low', 'كمية محدودة', f.availability)}${radio('availability', 'out', 'غير متوفر', f.availability)}</div></div>
      <div class="fgroup no-desktop" style="display:none"></div>`;
  }

  view.innerHTML = `
    <nav class="crumbs"><a href="#/home">الرئيسية</a>${H.icon('chevronLeft', 14)}<span>جميع قطع الغيار</span></nav>
    <div class="page-head"><div><h1>كتالوج قطع الغيار</h1><p>ابحث بالاسم أو رقم القطعة أو الرقم البديل أو نوع السيارة أو الشركة المصنعة.</p></div></div>
    <div class="catalog">
      <aside class="filters" id="filters">${filtersHtml()}</aside>
      <div class="filters-scrim" data-close-filters></div>
      <section>
        <div class="toolbar">
          <div class="search-inline">${H.icon('search', 18)}<input class="input" type="search" id="cat-q" placeholder="ابحث في الكتالوج…" value="${esc(f.q)}" autocomplete="off"></div>
          <button class="btn btn-ghost btn-sm filter-toggle" data-open-filters>${H.icon('filter', 18)}<span>الفلاتر</span></button>
          <span class="spacer"></span>
          <select class="select select-sm" id="cat-sort" style="width:auto" aria-label="ترتيب">
            ${[['relevance', 'الأكثر صلة'], ['popular', 'الأكثر طلباً'], ['newest', 'الأحدث'], ['price-asc', 'السعر: من الأقل'], ['price-desc', 'السعر: من الأعلى'], ['name', 'الاسم']].map(([v, l]) => `<option value="${v}" ${f.sort === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
          <div class="view-toggle" role="group" aria-label="طريقة العرض">
            <button data-view="grid" class="${listView ? '' : 'active'}" aria-label="شبكة">${H.icon('grid', 18)}</button>
            <button data-view="list" class="${listView ? 'active' : ''}" aria-label="قائمة">${H.icon('menu', 18)}</button>
          </div>
        </div>
        <div class="active-filters" id="active-filters"></div>
        <div class="toolbar" style="margin-bottom:12px"><span class="count-text" id="cat-count">&nbsp;</span></div>
        <div id="cat-results">${H.ui.skeletonCards(8)}</div>
      </section>
    </div>`;

  const results = view.querySelector('#cat-results');
  const countEl = view.querySelector('#cat-count');
  H.pc.bindAdd(view);
  let reqId = 0;

  function chips() {
    const labels = [];
    const cat = facets.categories.find((c) => c.id === f.category);
    if (f.q) labels.push(['q', `بحث: «${f.q}»`]);
    if (cat) labels.push(['category', cat.name]);
    if (f.make) labels.push(['make', f.make]);
    if (f.brand) labels.push(['brand', f.brand]);
    if (f.branch) labels.push(['branch', 'متوفر في ' + H.orders.branchName(f.branch)]);
    if (f.availability) labels.push(['availability', { in: 'متوفر', low: 'كمية محدودة', out: 'غير متوفر' }[f.availability]]);
    view.querySelector('#active-filters').innerHTML = labels.map(([k, l]) => `<button class="chip-x" data-unset="${k}">${esc(l)}${H.icon('x', 14)}</button>`).join('');
  }

  async function load(opts = {}) {
    const my = ++reqId;
    H.router.setQuery({ ...f, pageSize: '', sort: f.sort === 'relevance' ? '' : f.sort, page: f.page > 1 ? f.page : '' });
    chips();
    if (!opts.quiet) results.style.opacity = '.55';
    try {
      const res = await H.products.search(f);
      if (my !== reqId || !isCurrent()) return;
      results.style.opacity = '';
      countEl.innerHTML = `<b>${res.total}</b> قطعة${f.q ? ` مطابقة لـ «${esc(f.q)}»` : ''}`;
      if (!res.items.length) {
        results.innerHTML = H.ui.empty({
          icon: 'search', title: 'لم نعثر على قطع مطابقة',
          text: 'جرّب كتابة رقم القطعة بدون شرطات، أو استخدم اسماً أعم، أو امسح بعض الفلاتر.',
          action: '<button class="btn btn-ghost" data-clear>مسح البحث والفلاتر</button>',
        });
        return;
      }
      results.innerHTML = H.pc.grid(res.items, listView) + H.ui.pagination(res.page, res.pages);
    } catch (ex) {
      if (my !== reqId) return;
      results.style.opacity = '';
      results.innerHTML = H.ui.errorState(ex);
    }
  }

  // events
  const qInput = view.querySelector('#cat-q');
  qInput.addEventListener('input', H.debounce(() => { f.q = qInput.value.trim(); f.page = 1; load({ quiet: true }); }, 220));
  view.querySelector('#cat-sort').addEventListener('change', (e) => { f.sort = e.target.value; f.page = 1; load(); });
  const filters = view.querySelector('#filters');
  filters.addEventListener('change', (e) => {
    const el = e.target;
    if (!el.name) return;
    f[el.name] = el.value; f.page = 1;
    filters.querySelectorAll(`[name="${el.name}"]`).forEach((r) => r.closest('.fopt') && r.closest('.fopt').classList.toggle('on', r.checked));
    load();
  });
  H.on(view, 'click', '[data-clear]', () => {
    Object.assign(f, { q: '', category: '', make: '', brand: '', branch: '', availability: '', page: 1 });
    qInput.value = ''; filters.innerHTML = filtersHtml(); load();
  });
  H.on(view, 'click', '[data-unset]', (e, b) => {
    f[b.dataset.unset] = ''; f.page = 1;
    if (b.dataset.unset === 'q') qInput.value = '';
    filters.innerHTML = filtersHtml(); load();
  });
  H.on(view, 'click', '[data-page]', (e, b) => { f.page = Number(b.dataset.page); load(); view.querySelector('.toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  H.on(view, 'click', '[data-view]', (e, b) => {
    listView = b.dataset.view === 'list';
    try { localStorage.setItem('hikma-list-view', listView ? '1' : '0'); } catch (err) { /* ignore */ }
    view.querySelectorAll('[data-view]').forEach((x) => x.classList.toggle('active', x === b));
    const g = results.querySelector('.grid-products'); if (g) g.classList.toggle('as-list', listView);
  });
  H.on(view, 'click', '[data-open-filters]', () => document.body.classList.add('filters-open'));
  H.on(view, 'click', '[data-close-filters]', () => document.body.classList.remove('filters-open'));
  filters.addEventListener('change', () => { if (window.innerWidth <= 1020) setTimeout(() => document.body.classList.remove('filters-open'), 250); });

  await load();
  return () => document.body.classList.remove('filters-open');
};
