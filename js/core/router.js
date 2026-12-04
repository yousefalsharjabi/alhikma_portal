/**
 * Hash router with role guards. Routes are registered by pages:
 *   H.router.add('/product/:id', { role: 'customer', page: H.pages.product, nav: 'catalog', title: '...' })
 */
window.H = window.H || {};

H.router = (function () {
  const routes = [];
  let token = 0;
  let current = null;

  function add(pattern, def) {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
    routes.push({ pattern, re, keys, ...def });
  }

  function parse() {
    const raw = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = raw.split('?');
    const query = Object.fromEntries(new URLSearchParams(qs || ''));
    return { path: path || '/', query };
  }

  function match(path) {
    for (const r of routes) {
      const m = path.match(r.re);
      if (m) return { route: r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
    }
    return null;
  }

  function go(path, opts = {}) {
    const target = '#' + path;
    if (opts.replace) history.replaceState(null, '', target);
    if (location.hash === target) resolve(); else if (!opts.replace) location.hash = target; else resolve();
  }

  /** Update query string without adding history entries (filters, search). */
  function setQuery(q) {
    const { path } = parse();
    const clean = Object.fromEntries(Object.entries(q).filter(([, v]) => v !== '' && v != null && v !== false));
    const qs = new URLSearchParams(clean).toString();
    history.replaceState(null, '', '#' + path + (qs ? '?' + qs : ''));
  }

  function home(user) { return user && user.role === 'admin' ? '/admin' : '/home'; }

  async function resolve() {
    const my = ++token;
    const { path, query } = parse();
    const user = H.auth.current();
    if (path === '/' || path === '') return go(user ? home(user) : '/login', { replace: true });

    const m = match(path);
    if (!m) return go(user ? home(user) : '/login', { replace: true });
    const { route, params } = m;

    // guards
    if (route.role && !user) return go('/login', { replace: true });
    if (route.role && user.role !== route.role) {
      H.ui.toast(route.role === 'admin' ? 'هذه الصفحة خاصة بلوحة الإدارة.' : 'هذه الصفحة خاصة بواجهة العملاء.', 'warn');
      return go(home(user), { replace: true });
    }
    if (route.guest && user) return go(home(user), { replace: true });

    if (current && current.cleanup) { try { current.cleanup(); } catch (e) { /* ignore */ } }
    H.charts.hideTip();

    const view = H.shell.mount(route.shell || route.role, user, route.nav);
    document.title = (route.title ? route.title + ' — ' : '') + 'منصة عملاء الحكمة العربية';
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });

    const ctx = { params, query, user, view, isCurrent: () => my === token, route };
    current = { route, cleanup: null };
    view.classList.remove('page-in'); void view.offsetWidth; view.classList.add('page-in');
    try {
      const cleanup = await route.page(ctx);
      if (my === token) current.cleanup = cleanup;
    } catch (e) {
      console.error(e);
      if (e && e.code === 'auth') { H.auth.logout(); return go('/login', { replace: true }); }
      if (my === token) view.innerHTML = H.ui.errorState(e);
    }
  }

  /** Re-render the current page (e.g. data changed in another tab). */
  function refresh() { resolve(); }

  window.addEventListener('hashchange', resolve);

  return { add, go, setQuery, resolve, refresh, parse, home };
})();
