/**
 * Shopping cart. Stored per customer in the demo store (persists across logout
 * and reload). Only product ids and quantities are stored — prices and stock
 * are always recomputed from the catalog, never trusted from the cart.
 */
window.H = window.H || {};

H.cart = (function () {
  const MAX_LINE_QTY = 9999;

  function lines(st, cid) { return st.carts[cid] || []; }

  function build(customer) {
    const st = H.store.get();
    const out = [];
    for (const l of lines(st, customer.id)) {
      const p = st.products.find((x) => x.id === l.productId);
      if (!p) continue;
      const unitPrice = H.pricing.unitPrice(p, customer);
      const avail = Object.fromEntries(customer.allowedBranches.map((b) => [b, H.products.available(p, b)]));
      out.push({
        productId: p.id, name: p.name, partNumber: p.partNumber, brand: p.brand,
        imageKey: p.imageKey, imageUrl: p.imageUrl, active: p.active,
        unitPrice, qty: l.qty, lineTotal: H.pricing.round2(unitPrice * l.qty),
        available: avail, maxAvailable: Math.max(0, ...Object.values(avail)),
        addedAt: l.addedAt,
      });
    }
    const t = H.pricing.totals(out.filter((l) => l.active));
    return { lines: out, ...t };
  }

  function mutate(fn) {
    const c = H.svc.requireCustomer();
    H.store.transact((d) => { d.carts[c.id] = d.carts[c.id] || []; fn(d.carts[c.id], d, c); });
    return build(c);
  }

  function checkQty(qty) {
    const q = H.svc.int(qty);
    if (!(q >= 1)) H.svc.fail('الكمية يجب أن تكون رقماً صحيحاً أكبر من صفر.', 'validation');
    if (q > MAX_LINE_QTY) H.svc.fail('الكمية المطلوبة كبيرة جداً.', 'validation');
    return q;
  }

  return {
    get() { return H.svc.run(() => build(H.svc.requireCustomer()), { min: 120 }); },

    /** Synchronous badge count. */
    count() {
      const s = H.store.session.get();
      if (!s || s.role !== 'customer') return 0;
      return lines(H.store.get(), s.id).length;
    },

    qtyInCart(productId) {
      const s = H.store.session.get();
      if (!s) return 0;
      const l = lines(H.store.get(), s.id).find((x) => x.productId === productId);
      return l ? l.qty : 0;
    },

    add(productId, qty) {
      return H.svc.run(() => {
        const q = checkQty(qty);
        return mutate((cart, d, c) => {
          const p = d.products.find((x) => x.id === productId && x.active);
          if (!p) H.svc.fail('القطعة غير متاحة حالياً.', 'not_found');
          const max = Math.max(0, ...c.allowedBranches.map((b) => H.products.available(p, b)));
          const line = cart.find((l) => l.productId === productId);
          const newQty = (line ? line.qty : 0) + q;
          if (max <= 0) H.svc.fail('هذه القطعة غير متوفرة حالياً في الفروع المتاحة لك.', 'stock');
          if (newQty > max) H.svc.fail(`الكمية المتاحة من هذه القطعة ${max} فقط${line ? ` (لديك ${line.qty} في السلة)` : ''}.`, 'stock');
          if (line) line.qty = newQty; else cart.push({ productId, qty: q, addedAt: H.svc.now() });
        });
      }, { min: 150 });
    },

    update(productId, qty) {
      return H.svc.run(() => {
        const q = checkQty(qty);
        return mutate((cart, d, c) => {
          const line = cart.find((l) => l.productId === productId);
          if (!line) H.svc.fail('المنتج غير موجود في السلة.', 'not_found');
          const p = d.products.find((x) => x.id === productId);
          const max = Math.max(0, ...c.allowedBranches.map((b) => H.products.available(p, b)));
          if (q > max) H.svc.fail(`الكمية المتاحة من «${p.name}» ${max} فقط.`, 'stock');
          line.qty = q;
        });
      }, { min: 100 });
    },

    remove(productId) {
      return H.svc.run(() => mutate((cart) => {
        const i = cart.findIndex((l) => l.productId === productId);
        if (i >= 0) cart.splice(i, 1);
      }), { min: 100 });
    },

    clear() { return H.svc.run(() => mutate((cart) => { cart.length = 0; }), { min: 100 }); },
  };
})();
