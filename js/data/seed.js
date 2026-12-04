/**
 * Builds the initial demo state (orders history, reservations, payments) from
 * the mock data files. Deterministic: same output on every reset, with dates
 * placed relative to "today" so the demo always looks current.
 */
window.H = window.H || {};

H.seed = (function () {
  const DAY = 86400000;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function rng(seed) { // mulberry32
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function build() {
    const now = Date.now();
    const rand = rng(20260);
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];
    const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
    const iso = (t) => new Date(t).toISOString();

    const products = clone(H.mock.products).map((p) => {
      p.createdAt = iso(now - (p.isNew ? int(1, 12) : int(60, 420)) * DAY);
      return p;
    });
    const customers = clone(H.mock.customers).map((c, i) => {
      c.createdAt = iso(now - (500 - i * 30) * DAY);
      return c;
    });
    const admins = clone(H.mock.admins);
    const byId = Object.fromEntries(products.map((p) => [p.id, p]));

    // ---- orders -----------------------------------------------------------
    const orders = [];
    let seq = 100;
    const steps = H.meta.flow;
    const staff = ['مدير النظام', 'موظف المبيعات'];

    function makeOrder(customer, createdAt, status, opts = {}) {
      const branch = opts.branch || pick(customer.allowedBranches);
      const nLines = opts.lines || int(1, 5);
      const used = new Set();
      const items = [];
      while (items.length < nLines) {
        const p = pick(products);
        if (used.has(p.id)) continue;
        used.add(p.id);
        const qty = p.price > 500 ? int(1, 4) : p.price > 150 ? int(2, 12) : int(10, 60);
        items.push({
          productId: p.id, name: p.name, partNumber: p.partNumber, brand: p.brand, imageKey: p.imageKey,
          unitPrice: H.pricing.unitPrice(p, customer), qty,
        });
      }
      const t = H.pricing.totals(items);
      // history up to current status
      const history = [];
      let at = createdAt;
      const terminal = status === 'rejected' || status === 'cancelled';
      const reach = terminal ? (opts.reachedStep || 'reviewing') : status;
      for (const s of steps) {
        history.push({ status: s, at: iso(at), by: s === 'received' ? customer.contact : pick(staff), note: '' });
        if (s === reach) break;
        at += int(2, 20) * 3600000;
      }
      if (terminal) {
        at += int(2, 10) * 3600000;
        history.push({
          status, at: iso(at),
          by: status === 'cancelled' && opts.byCustomer ? customer.contact : pick(staff),
          note: opts.reason || '',
        });
      }
      seq += int(1, 3);
      const o = {
        id: 'O' + seq,
        number: 'HK-' + new Date(createdAt).getFullYear().toString().slice(2) + String(seq).padStart(5, '0'),
        customerId: customer.id,
        branch, items,
        subtotal: t.subtotal, vat: t.vat, total: t.total, itemsCount: t.itemsCount, totalQty: t.totalQty,
        notes: opts.notes || '',
        status,
        adminNote: opts.adminNote || '',
        rejectReason: status === 'rejected' ? (opts.reason || '') : '',
        createdAt: iso(createdAt),
        updatedAt: history[history.length - 1].at,
        deliveredAt: status === 'delivered' ? history[history.length - 1].at : null,
        history,
      };
      orders.push(o);
      return o;
    }

    // Historical delivered orders spread over ~8 months (weighted to active customers)
    const activeCustomers = customers.filter((c) => c.active);
    for (let d = 240; d > 6; d -= int(2, 5)) {
      const c = rand() < 0.3 ? customers[0] : pick(activeCustomers);
      makeOrder(c, now - d * DAY - int(8, 18) * 3600000, 'delivered');
    }
    // A few rejected / cancelled
    makeOrder(customers[2], now - 40 * DAY, 'rejected', { reason: 'تجاوز الحد الائتماني المتاح — يرجى التواصل مع قسم الحسابات.' });
    makeOrder(customers[0], now - 22 * DAY, 'cancelled', { byCustomer: true, reason: 'تم الإلغاء بطلب العميل', reachedStep: 'received' });
    makeOrder(customers[4], now - 15 * DAY, 'rejected', { reason: 'الكمية المطلوبة غير متوفرة في الفرع المختار.', reachedStep: 'reviewing' });

    // Current open orders with varied statuses (customer1 gets one of most)
    const open = [
      [customers[0], 6, 'ready', { adminNote: 'الطلب جاهز في مستودع جدة — بوابة رقم 3.' }],
      [customers[0], 3, 'preparing', {}],
      [customers[0], 1, 'reviewing', { notes: 'نرجو التجهيز قبل نهاية الأسبوع.' }],
      [customers[1], 4, 'approved', {}],
      [customers[4], 2, 'preparing', {}],
      [customers[6], 1, 'received', { notes: 'التسليم لمندوبنا سعد.' }],
      [customers[7], 0.3, 'received', {}],
      [customers[2], 0.1, 'received', {}],
      [customers[5], 2, 'reviewing', {}],
    ];
    open.forEach(([c, d, s, o]) => makeOrder(c, now - d * DAY, s, o));

    orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    // ---- stock reservations for open orders --------------------------------
    for (const o of orders) {
      if (!H.meta.statuses[o.status].open) continue;
      for (const it of o.items) {
        const s = byId[it.productId].stock[o.branch];
        s.reserved += it.qty;
        if (s.qty < s.reserved) s.qty = s.reserved + int(0, 5);
      }
    }

    // ---- payments (credit sales): settle most invoices past their terms ----
    const payments = [];
    let pseq = 500;
    for (const c of customers) {
      const delivered = orders.filter((o) => o.customerId === c.id && o.status === 'delivered');
      let due = 0;
      for (const o of delivered) {
        const age = (now - Date.parse(o.deliveredAt)) / DAY;
        if (age > c.paymentTermsDays * 0.8 || rand() < 0.15) due += o.total;
      }
      // pay in a couple of installments, leaving a small remainder on some accounts
      if (due > 0) {
        const share = c.id === 'C1004' ? 0.7 : 1;
        const amt = H.pricing.round2(due * share);
        const first = H.pricing.round2(amt * 0.6);
        payments.push({ id: 'PY' + (++pseq), customerId: c.id, amount: first, date: iso(now - int(50, 90) * DAY), method: 'تحويل بنكي', ref: 'TRX-' + int(100000, 999999), note: '' });
        payments.push({ id: 'PY' + (++pseq), customerId: c.id, amount: H.pricing.round2(amt - first), date: iso(now - int(5, 30) * DAY), method: 'شيك', ref: 'CHQ-' + int(1000, 9999), note: '' });
      }
    }

    return {
      version: H.store.SCHEMA_VERSION,
      seededAt: iso(now),
      products, customers, admins, orders, payments,
      carts: {},
      seq: { order: seq, product: 1001 + products.length, customer: 1011, payment: pseq },
    };
  }

  return { build };
})();
