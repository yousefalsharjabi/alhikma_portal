/** Application shells: customer storefront layout and admin dashboard layout. */
window.H = window.H || {};

H.shell = (function () {
  const app = () => document.getElementById('app');
  let mounted = null; // 'guest' | 'customer' | 'admin'
  let mountedUser = null;

  const demoStrip = () => `
    <div class="demo-strip" role="note">
      <span class="demo-pill">${H.icon('info', 14)} نسخة تجريبية</span>
      <span class="demo-text">جميع البيانات والطلبات في هذه المنصة تجريبية للعرض فقط، وليست طلبات تجارية فعلية.</span>
      <button class="demo-reset" data-act="reset-demo">${H.icon('refresh', 14)}<span>إعادة ضبط البيانات</span></button>
    </div>`;

  const customerNav = [
    { id: 'home', href: '#/home', label: 'الرئيسية', icon: 'home' },
    { id: 'catalog', href: '#/catalog', label: 'جميع قطع الغيار', icon: 'grid' },
    { id: 'current', href: '#/orders/current', label: 'طلباتي الحالية', icon: 'clock' },
    { id: 'history', href: '#/orders/history', label: 'الطلبات السابقة', icon: 'history' },
    { id: 'invoices', href: '#/invoices', label: 'الفواتير', icon: 'file' },
    { id: 'account', href: '#/account', label: 'حسابي', icon: 'user' },
  ];

  const adminNav = [
    { id: 'dashboard', href: '#/admin', label: 'لوحة المعلومات', icon: 'chart' },
    { id: 'orders', href: '#/admin/orders', label: 'إدارة الطلبات', icon: 'inbox', badge: 'orders' },
    { id: 'products', href: '#/admin/products', label: 'المنتجات', icon: 'box' },
    { id: 'inventory', href: '#/admin/inventory', label: 'المخزون والفروع', icon: 'warehouse' },
    { id: 'pricing', href: '#/admin/pricing', label: 'إدارة الأسعار', icon: 'tag' },
    { id: 'customers', href: '#/admin/customers', label: 'العملاء', icon: 'users' },
    { id: 'reports', href: '#/admin/reports', label: 'التقارير والفواتير', icon: 'bars' },
  ];

  function brand(compact) {
    return `<a class="brand" href="#/" aria-label="الحكمة العربية">
      <img src="assets/logo-mark.png" alt="" class="brand-mark">
      <span class="brand-text${compact ? ' sm' : ''}"><b>الحكمة العربية</b><small>لقطع الغيار</small></span>
    </a>`;
  }

  // ---------------------------------------------------------------- customer
  function customerShell(user) {
    return `
      ${demoStrip()}
      <header class="c-header">
        <div class="container c-header-in">
          ${brand()}
          <form class="hsearch" role="search" autocomplete="off">
            ${H.icon('search', 20)}
            <input type="search" name="q" placeholder="ابحث باسم القطعة أو رقمها أو نوع السيارة…" aria-label="بحث">
            <button class="btn btn-primary btn-sm" type="submit">بحث</button>
            <div class="suggest" hidden></div>
          </form>
          <div class="c-actions">
            <a class="icon-btn cart-btn" href="#/cart" aria-label="السلة">${H.icon('cart', 22)}<span class="cart-count" data-cart-count hidden>0</span></a>
            <div class="user-chip" tabindex="0">
              <span class="avatar">${H.esc(user.name.charAt(0))}</span>
              <span class="user-meta"><b>${H.esc(user.name)}</b><small>${H.esc(user.company)}</small></span>
              ${H.icon('chevronDown', 16)}
              <div class="user-menu">
                <a href="#/account">${H.icon('user', 18)}حسابي</a>
                <a href="#/invoices">${H.icon('file', 18)}الفواتير</a>
                <button data-act="logout">${H.icon('logout', 18)}تسجيل الخروج</button>
              </div>
            </div>
            <button class="icon-btn logout-btn" data-act="logout" aria-label="تسجيل الخروج" title="تسجيل الخروج">${H.icon('logout', 20)}</button>
          </div>
        </div>
        <nav class="c-nav"><div class="container c-nav-in">
          ${customerNav.map((n) => `<a href="${n.href}" data-nav="${n.id}">${H.icon(n.icon, 18)}<span>${n.label}</span></a>`).join('')}
        </div></nav>
      </header>
      <main id="view" class="container c-main"></main>
      <footer class="c-footer"><div class="container">
        <span>© ${new Date().getFullYear()} شركة الحكمة العربية لقطع الغيار — منصة العملاء المعتمدين</span>
        <span class="muted">نموذج تجريبي للعرض</span>
      </div></footer>
      <nav class="bottom-nav">
        <a href="#/home" data-nav="home">${H.icon('home', 22)}<span>الرئيسية</span></a>
        <a href="#/catalog" data-nav="catalog">${H.icon('grid', 22)}<span>القطع</span></a>
        <a href="#/cart" data-nav="cart" class="bn-cart">${H.icon('cart', 22)}<span>السلة</span><i data-cart-count hidden>0</i></a>
        <a href="#/orders/current" data-nav="current">${H.icon('clock', 22)}<span>طلباتي</span></a>
        <a href="#/account" data-nav="account">${H.icon('user', 22)}<span>حسابي</span></a>
      </nav>`;
  }

  function bindCustomer(root) {
    const form = root.querySelector('.hsearch');
    const input = form.querySelector('input');
    const box = form.querySelector('.suggest');
    const close = () => { box.hidden = true; };
    const render = () => {
      const q = input.value.trim();
      let list = [];
      try { list = H.products.suggest(q); } catch (e) { /* session lost */ }
      if (!q || !list.length) { box.hidden = !q; box.innerHTML = q ? `<div class="sg-empty">لا توجد نتائج مطابقة لـ «${H.esc(q)}»</div>` : ''; return; }
      box.innerHTML = list.map((p) => `
        <a class="sg-item" href="#/product/${p.id}">
          ${H.ui.img(p, 'sg-img')}
          <span class="sg-txt"><b>${H.esc(p.name)}</b><small dir="ltr">${H.esc(p.partNumber)}</small> <small>· ${H.esc(p.brand)}</small></span>
          <span class="sg-price">${H.fmt.money(p.unitPrice)}</span>
        </a>`).join('') + `<button class="sg-all" type="submit">عرض كل النتائج لـ «${H.esc(q)}» ${H.icon('arrowLeft', 16)}</button>`;
      box.hidden = false;
    };
    input.addEventListener('input', H.debounce(render, 120));
    input.addEventListener('focus', () => { if (input.value.trim()) render(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault(); close();
      const q = input.value.trim();
      H.router.go('/catalog' + (q ? '?q=' + encodeURIComponent(q) : ''));
      input.blur();
    });
    box.addEventListener('click', (e) => { if (e.target.closest('.sg-item')) { close(); input.value = ''; } });
    document.addEventListener('click', (e) => { if (!form.contains(e.target)) close(); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); input.blur(); } });
  }

  // ---------------------------------------------------------------- admin
  function adminShell(user) {
    return `
      ${demoStrip()}
      <div class="a-layout">
        <aside class="a-side" aria-label="القائمة">
          <div class="a-side-head">${brand()}<button class="icon-btn a-close" data-act="side-close" aria-label="إغلاق">${H.icon('x', 20)}</button></div>
          <div class="a-side-label">لوحة التحكم</div>
          <nav class="a-nav">
            ${adminNav.map((n) => `<a href="${n.href}" data-nav="${n.id}">${H.icon(n.icon, 20)}<span>${n.label}</span>${n.badge ? `<i class="nav-badge" data-badge="${n.badge}" hidden></i>` : ''}</a>`).join('')}
          </nav>
          <div class="a-side-foot">
            <div class="a-user"><span class="avatar">${H.esc(user.name.charAt(0))}</span><span><b>${H.esc(user.name)}</b><small>${H.esc(user.title)}</small></span></div>
            <button class="btn btn-ghost-dark btn-block" data-act="logout">${H.icon('logout', 18)}<span>تسجيل الخروج</span></button>
          </div>
        </aside>
        <div class="a-scrim" data-act="side-close"></div>
        <div class="a-main">
          <header class="a-top">
            <button class="icon-btn a-menu" data-act="side-open" aria-label="القائمة">${H.icon('menu', 22)}</button>
            <div class="a-top-title" id="a-title"></div>
            <div class="a-top-actions">
              <span class="a-date">${H.icon('calendar', 16)}${H.fmt.date(new Date().toISOString())}</span>
            </div>
          </header>
          <main id="view" class="a-content"></main>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------- common
  function bindCommon(root) {
    H.on(root, 'click', '[data-act=logout]', async () => {
      const ok = await H.ui.confirm({ title: 'تسجيل الخروج', message: 'هل تريد تسجيل الخروج من المنصة؟ سيتم حفظ محتويات السلة.', confirmLabel: 'تسجيل الخروج', icon: 'logout' });
      if (!ok) return;
      H.auth.logout();
      H.ui.toast('تم تسجيل الخروج بنجاح', 'info');
      H.router.go('/login');
    });
    H.on(root, 'click', '[data-act=reset-demo]', async () => {
      const ok = await H.ui.confirm({ title: 'إعادة ضبط البيانات التجريبية', message: 'سيتم حذف جميع التعديلات والطلبات التجريبية التي أُنشئت أثناء العرض واستعادة البيانات الأصلية. هل تريد المتابعة؟', confirmLabel: 'إعادة الضبط', kind: 'danger', icon: 'refresh' });
      if (!ok) return;
      H.store.reset();
      H.ui.toast('تمت استعادة البيانات التجريبية الأصلية', 'success');
      H.router.refresh();
    });
    H.on(root, 'click', '[data-act=side-open]', () => document.body.classList.add('side-open'));
    H.on(root, 'click', '[data-act=side-close]', () => document.body.classList.remove('side-open'));
    H.on(root, 'click', '.a-nav a', () => document.body.classList.remove('side-open'));
  }

  function mount(kind, user, nav) {
    const root = app();
    const key = kind + ':' + (user ? user.id : '');
    if (mounted !== key) {
      if (kind === 'customer') root.innerHTML = customerShell(user);
      else if (kind === 'admin') root.innerHTML = adminShell(user);
      else root.innerHTML = '<main id="view" class="guest-view"></main>';
      document.body.dataset.shell = kind;
      if (kind === 'customer') bindCustomer(root);
      if (!root._common) { bindCommon(root); root._common = true; }
      mounted = key; mountedUser = user;
    }
    root.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === nav));
    document.body.classList.remove('side-open');
    refreshBadges();
    return document.getElementById('view');
  }

  function refreshBadges() {
    const n = H.cart.count();
    document.querySelectorAll('[data-cart-count]').forEach((el) => { el.textContent = n; el.hidden = !n; });
    const b = document.querySelector('[data-badge=orders]');
    if (b) {
      try {
        const c = H.orders.statusCounts();
        const pending = c.received + c.reviewing;
        b.textContent = pending; b.hidden = !pending;
      } catch (e) { /* ignore */ }
    }
  }

  function bumpCart() {
    refreshBadges();
    document.querySelectorAll('.cart-btn, .bn-cart').forEach((el) => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
  }

  function setTitle(title, sub) {
    const el = document.getElementById('a-title');
    if (el) el.innerHTML = `<h1>${H.esc(title)}</h1>${sub ? `<small>${sub}</small>` : ''}`;
  }

  function reset() { mounted = null; }

  return { mount, refreshBadges, bumpCart, setTitle, reset, current: () => mountedUser };
})();
