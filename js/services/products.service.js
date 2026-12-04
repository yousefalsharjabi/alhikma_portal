/** Catalog: customer browsing/search + admin product, price and stock management. */
window.H = window.H || {};

H.products = (function () {
  const LOW_STOCK = 10;
  const branchIds = () => H.meta.branches.map((b) => b.id);

  function available(p, branch) { const s = p.stock[branch]; return s ? Math.max(0, s.qty - s.reserved) : 0; }

  /** Customer-facing view model: personalised price + availability, no internal fields. */
  function toView(p, customer) {
    const avail = {};
    branchIds().forEach((b) => { avail[b] = available(p, b); });
    const allowed = customer ? customer.allowedBranches : branchIds();
    const total = allowed.reduce((s, b) => s + avail[b], 0);
    return {
      id: p.id, name: p.name, partNumber: p.partNumber, altPartNumbers: p.altPartNumbers,
      brand: p.brand, category: p.category, imageKey: p.imageKey, imageUrl: p.imageUrl,
      compat: p.compat, description: p.description, isNew: p.isNew, createdAt: p.createdAt,
      listPrice: p.price,
      unitPrice: H.pricing.unitPrice(p, customer),
      priceRule: H.pricing.priceRule(p, customer),
      available: avail,
      allowedBranches: allowed,
      totalAvailable: total,
      availability: total <= 0 ? 'out' : total <= LOW_STOCK ? 'low' : 'in',
    };
  }

  function haystack(p) {
    const cat = H.meta.categories.find((c) => c.id === p.category);
    return H.svc.norm([
      p.name, p.partNumber, ...(p.altPartNumbers || []), p.brand, cat && cat.name,
      ...p.compat.flatMap((c) => [c.make, ...c.models]),
    ].join(' '));
  }

  function score(p, q) {
    if (!q) return 1;
    const nq = H.svc.norm(q);
    if (H.svc.norm(p.partNumber) === nq || (p.altPartNumbers || []).some((a) => H.svc.norm(a) === nq)) return 100;
    if (H.svc.norm(p.partNumber).startsWith(nq)) return 60;
    // every word of the query must match somewhere
    const words = String(q).trim().split(/\s+/).map(H.svc.norm).filter(Boolean);
    const hay = haystack(p);
    if (!words.every((w) => hay.includes(w))) return 0;
    return H.svc.norm(p.name).includes(words[0]) ? 30 : 10;
  }

  function salesCount(st) {
    const counts = {};
    st.orders.forEach((o) => {
      if (o.status === 'rejected' || o.status === 'cancelled') return;
      o.items.forEach((it) => { counts[it.productId] = (counts[it.productId] || 0) + it.qty; });
    });
    return counts;
  }

  function filterList(list, f, customer, includeInactive) {
    const st = H.store.get();
    const sales = f.sort === 'popular' ? salesCount(st) : null;
    let rows = list.filter((p) => includeInactive || p.active).map((p) => ({ p, s: score(p, f.q) })).filter((r) => r.s > 0);
    if (f.category) rows = rows.filter((r) => r.p.category === f.category);
    if (f.brand) rows = rows.filter((r) => r.p.brand === f.brand);
    if (f.make) rows = rows.filter((r) => r.p.compat.some((c) => c.make === f.make || c.make === 'متعدد'));
    if (f.status === 'active') rows = rows.filter((r) => r.p.active);
    if (f.status === 'hidden') rows = rows.filter((r) => !r.p.active);
    const branches = customer ? customer.allowedBranches : branchIds();
    const avail = (p) => (f.branch ? available(p, f.branch) : branches.reduce((s, b) => s + available(p, b), 0));
    if (f.branch && !f.availability) rows = rows.filter((r) => available(r.p, f.branch) > 0);
    if (f.availability === 'in') rows = rows.filter((r) => avail(r.p) > 0);
    if (f.availability === 'low') rows = rows.filter((r) => avail(r.p) > 0 && avail(r.p) <= LOW_STOCK);
    if (f.availability === 'out') rows = rows.filter((r) => avail(r.p) <= 0);

    const price = (p) => H.pricing.unitPrice(p, customer);
    const sorters = {
      relevance: (a, b) => b.s - a.s || (avail(b.p) > 0) - (avail(a.p) > 0),
      'price-asc': (a, b) => price(a.p) - price(b.p),
      'price-desc': (a, b) => price(b.p) - price(a.p),
      name: (a, b) => a.p.name.localeCompare(b.p.name, 'ar'),
      newest: (a, b) => b.p.createdAt.localeCompare(a.p.createdAt),
      popular: (a, b) => (sales[b.p.id] || 0) - (sales[a.p.id] || 0),
      stock: (a, b) => avail(a.p) - avail(b.p),
    };
    rows.sort(sorters[f.sort] || sorters.relevance);
    return rows.map((r) => r.p);
  }

  function paginate(list, page, size) {
    const pageSize = size || 12;
    const pages = Math.max(1, Math.ceil(list.length / pageSize));
    const p = Math.min(Math.max(1, page || 1), pages);
    return { items: list.slice((p - 1) * pageSize, p * pageSize), total: list.length, page: p, pages, pageSize };
  }

  function validateProduct(d, st, id) {
    const errors = {};
    if (!String(d.name || '').trim()) errors.name = 'اسم القطعة مطلوب';
    if (!String(d.partNumber || '').trim()) errors.partNumber = 'رقم القطعة مطلوب';
    else if (st.products.some((p) => p.id !== id && H.svc.norm(p.partNumber) === H.svc.norm(d.partNumber) && p.brand === d.brand)) errors.partNumber = 'رقم القطعة مسجل مسبقاً لنفس الشركة المصنعة';
    if (!String(d.brand || '').trim()) errors.brand = 'الشركة المصنعة مطلوبة';
    if (!d.category) errors.category = 'اختر التصنيف';
    if (!(Number(d.price) > 0)) errors.price = 'أدخل سعراً صحيحاً أكبر من صفر';
    branchIds().forEach((b) => {
      const q = H.svc.int(d.stock && d.stock[b]);
      if (!(q >= 0)) errors['stock_' + b] = 'كمية غير صحيحة';
    });
    if (Object.keys(errors).length) H.svc.fail('يرجى تصحيح الحقول المظللة.', 'validation', errors);
  }

  return {
    LOW_STOCK,
    available,

    // ---------------- customer ----------------
    search(f = {}) {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        const list = filterList(H.store.get().products, f, c, false);
        const res = paginate(list, f.page, f.pageSize);
        res.items = res.items.map((p) => toView(p, c));
        return res;
      }, { min: f.q ? 120 : 200 });
    },

    get(id) {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        const p = H.store.get().products.find((x) => x.id === id && x.active);
        if (!p) H.svc.fail('القطعة غير موجودة أو لم تعد متاحة.', 'not_found');
        const related = H.store.get().products
          .filter((x) => x.active && x.id !== p.id && (x.category === p.category))
          .slice(0, 4).map((x) => toView(x, c));
        return { product: toView(p, c), related };
      });
    },

    /** Home page sections. */
    showcase() {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        const st = H.store.get();
        const active = st.products.filter((p) => p.active);
        const sales = salesCount(st);
        const view = (p) => toView(p, c);
        return {
          newest: [...active].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8).map(view),
          popular: [...active].sort((a, b) => (sales[b.id] || 0) - (sales[a.id] || 0)).slice(0, 8).map(view),
          inStock: active.map(view).filter((p) => p.availability === 'in').sort((a, b) => b.totalAvailable - a.totalAvailable).slice(0, 8),
          categories: H.meta.categories.map((cat) => ({ ...cat, count: active.filter((p) => p.category === cat.id).length })),
        };
      });
    },

    /** Filter option lists (only values that exist in the active catalog). */
    facets(includeInactive) {
      const list = H.store.get().products.filter((p) => includeInactive || p.active);
      const brands = [...new Set(list.map((p) => p.brand))].sort();
      const makes = H.meta.makes.filter((m) => list.some((p) => p.compat.some((c) => c.make === m)));
      return { brands, makes, categories: H.meta.categories, branches: H.meta.branches };
    },

    /** Lightweight instant suggestions for the search box. */
    suggest(q) {
      const c = H.svc.requireCustomer();
      if (!q || H.svc.norm(q).length < 2) return [];
      return filterList(H.store.get().products, { q }, c, false).slice(0, 6).map((p) => toView(p, c));
    },

    // ---------------- admin ----------------
    adminList(f = {}) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        const list = filterList(H.store.get().products, { ...f, sort: f.sort || 'name' }, null, true);
        const res = paginate(list, f.page, f.pageSize || 15);
        res.items = res.items.map((p) => ({
          ...H.svc.clone(p),
          available: Object.fromEntries(branchIds().map((b) => [b, available(p, b)])),
        }));
        return res;
      });
    },

    adminGet(id) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        const p = H.store.get().products.find((x) => x.id === id);
        if (!p) H.svc.fail('المنتج غير موجود.', 'not_found');
        return H.svc.clone(p);
      }, { instant: true });
    },

    save(data) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        const st = H.store.get();
        validateProduct(data, st, data.id);
        return H.store.transact((d) => {
          const fields = {
            name: data.name.trim(), partNumber: data.partNumber.trim(),
            altPartNumbers: (data.altPartNumbers || []).map((s) => s.trim()).filter(Boolean),
            brand: data.brand.trim(), category: data.category, imageKey: data.imageKey || 'bearing',
            imageUrl: data.imageUrl || null,
            compat: (data.compat || []).filter((c) => c.make),
            price: H.pricing.round2(data.price), description: (data.description || '').trim(),
            active: !!data.active, isNew: !!data.isNew,
          };
          if (data.id) {
            const p = d.products.find((x) => x.id === data.id);
            if (!p) H.svc.fail('المنتج غير موجود.', 'not_found');
            for (const b of branchIds()) {
              const q = H.svc.int(data.stock[b]);
              if (q < p.stock[b].reserved) H.svc.fail(`لا يمكن أن تقل كمية ${H.meta.branches.find((x) => x.id === b).name} عن الكمية المحجوزة (${p.stock[b].reserved}).`, 'validation', { ['stock_' + b]: 'أقل من المحجوز' });
              p.stock[b].qty = q;
            }
            Object.assign(p, fields);
            return H.svc.clone(p);
          }
          const id = 'P' + (d.seq.product++);
          const p = { id, ...fields, createdAt: H.svc.now(), stock: {} };
          branchIds().forEach((b) => { p.stock[b] = { qty: H.svc.int(data.stock[b]) || 0, reserved: 0 }; });
          d.products.push(p);
          return H.svc.clone(p);
        });
      });
    },

    remove(id) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        return H.store.transact((d) => {
          const p = d.products.find((x) => x.id === id);
          if (!p) H.svc.fail('المنتج غير موجود.', 'not_found');
          if (branchIds().some((b) => p.stock[b].reserved > 0)) H.svc.fail('لا يمكن حذف منتج عليه كميات محجوزة لطلبات مفتوحة. يمكنك إخفاؤه بدلاً من ذلك.', 'conflict');
          d.products = d.products.filter((x) => x.id !== id);
          Object.values(d.carts).forEach((lines) => { const i = lines.findIndex((l) => l.productId === id); if (i >= 0) lines.splice(i, 1); });
          return true;
        });
      });
    },

    setActive(id, active) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        return H.store.transact((d) => { const p = d.products.find((x) => x.id === id); p.active = !!active; return true; });
      }, { min: 120 });
    },

    setPrice(id, price) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        if (!(Number(price) > 0)) H.svc.fail('أدخل سعراً صحيحاً أكبر من صفر.', 'validation');
        return H.store.transact((d) => { const p = d.products.find((x) => x.id === id); p.price = H.pricing.round2(price); return p.price; });
      }, { min: 120 });
    },

    /** Set on-hand quantity for one branch (cannot go below reserved). */
    setStock(id, branch, qty) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        const q = H.svc.int(qty);
        if (!(q >= 0)) H.svc.fail('أدخل كمية صحيحة.', 'validation');
        return H.store.transact((d) => {
          const s = d.products.find((x) => x.id === id).stock[branch];
          if (q < s.reserved) H.svc.fail(`لا يمكن أن تقل الكمية عن المحجوز للطلبات المفتوحة (${s.reserved}).`, 'validation');
          s.qty = q;
          return { ...s, available: s.qty - s.reserved };
        });
      }, { min: 120 });
    },

    inventorySummary() {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        const list = H.store.get().products;
        return H.meta.branches.map((b) => {
          const qty = list.reduce((s, p) => s + p.stock[b.id].qty, 0);
          const reserved = list.reduce((s, p) => s + p.stock[b.id].reserved, 0);
          return {
            branch: b, qty, reserved, available: qty - reserved,
            products: list.filter((p) => p.stock[b.id].qty > 0).length,
            low: list.filter((p) => { const a = available(p, b.id); return a > 0 && a <= LOW_STOCK; }).length,
            out: list.filter((p) => available(p, b.id) <= 0).length,
            value: H.pricing.round2(list.reduce((s, p) => s + p.stock[b.id].qty * p.price, 0)),
          };
        });
      });
    },
  };
})();
