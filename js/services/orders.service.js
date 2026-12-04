/**
 * Orders: checkout, customer tracking, and admin workflow.
 *
 * Inventory policy (prevents selling the same quantity twice):
 *  - placing an order RESERVES the quantity in the chosen branch
 *  - rejecting / cancelling RELEASES the reservation
 *  - delivering DEDUCTS the quantity from on-hand stock and the reservation
 */
window.H = window.H || {};

H.orders = (function () {
  const S = () => H.meta.statuses;
  const branchName = (id) => (H.meta.branches.find((b) => b.id === id) || {}).name || id;

  function outstanding(st, customerId) {
    const billed = st.orders.filter((o) => o.customerId === customerId && o.status === 'delivered').reduce((s, o) => s + o.total, 0);
    const paid = st.payments.filter((p) => p.customerId === customerId).reduce((s, p) => s + p.amount, 0);
    return H.pricing.round2(billed - paid);
  }

  /** Validate the cart against live stock for one branch. */
  function checkLines(st, customer, branch) {
    const cart = st.carts[customer.id] || [];
    return cart.map((l) => {
      const p = st.products.find((x) => x.id === l.productId);
      const avail = p && p.active ? H.products.available(p, branch) : 0;
      let problem = null;
      if (!p || !p.active) problem = 'القطعة لم تعد متاحة';
      else if (avail <= 0) problem = `غير متوفرة في ${branchName(branch)}`;
      else if (l.qty > avail) problem = `المتاح في ${branchName(branch)}: ${avail} فقط`;
      return { productId: l.productId, product: p, qty: l.qty, available: avail, problem };
    });
  }

  function releaseReservation(d, o) {
    o.items.forEach((it) => {
      const p = d.products.find((x) => x.id === it.productId);
      if (p) p.stock[o.branch].reserved = Math.max(0, p.stock[o.branch].reserved - it.qty);
    });
  }

  function deductStock(d, o) {
    o.items.forEach((it) => {
      const p = d.products.find((x) => x.id === it.productId);
      if (!p) return;
      const s = p.stock[o.branch];
      s.reserved = Math.max(0, s.reserved - it.qty);
      s.qty = Math.max(0, s.qty - it.qty);
    });
  }

  function summary(o, st) {
    const c = st.customers.find((x) => x.id === o.customerId) || {};
    return {
      id: o.id, number: o.number, status: o.status, branch: o.branch, createdAt: o.createdAt, updatedAt: o.updatedAt,
      itemsCount: o.itemsCount, totalQty: o.totalQty, total: o.total, customerId: o.customerId,
      customerName: c.company, customerNo: c.customerNo, creditWarning: !!o.creditWarning,
      preview: o.items.slice(0, 3).map((i) => ({ imageKey: i.imageKey, name: i.name })),
    };
  }

  function matchesRange(o, f) {
    if (f.from && o.createdAt.slice(0, 10) < f.from) return false;
    if (f.to && o.createdAt.slice(0, 10) > f.to) return false;
    return true;
  }

  return {
    branchName,
    outstanding,

    // ---------------- customer ----------------
    /** Availability check for the review step (re-run whenever the branch changes). */
    review(branch) {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        if (!c.allowedBranches.includes(branch)) H.svc.fail('هذا الفرع غير متاح لحسابك.', 'forbidden');
        const st = H.store.get();
        return checkLines(st, c, branch).map(({ productId, qty, available, problem }) => ({ productId, qty, available, problem }));
      }, { min: 150 });
    },

    /**
     * Place an order. Re-reads cart, prices and stock from the store (never from
     * the page), re-verifies the password, then reserves stock atomically.
     */
    place({ branch, notes, password, clientKey }) {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        if (!password) H.svc.fail('يرجى إدخال كلمة المرور لتأكيد الطلب.', 'validation');
        if (c.password !== password) H.svc.fail('كلمة المرور غير صحيحة. لم يتم إرسال الطلب.', 'invalid_password');
        if (!H.meta.branches.some((b) => b.id === branch)) H.svc.fail('يرجى اختيار الفرع.', 'validation');
        if (!c.allowedBranches.includes(branch)) H.svc.fail('هذا الفرع غير متاح لحسابك.', 'forbidden');

        const st = H.store.get();
        const dup = clientKey && st.orders.find((o) => o.customerId === c.id && o.clientKey === clientKey);
        if (dup) return summary(dup, st); // double-submit protection

        const checked = checkLines(st, c, branch);
        if (!checked.length) H.svc.fail('السلة فارغة.', 'empty');
        const problems = checked.filter((l) => l.problem);
        if (problems.length) H.svc.fail('تغيّر توفر بعض القطع. يرجى مراجعة السلة قبل الإرسال.', 'stock', problems.map((p) => ({ productId: p.productId, problem: p.problem, available: p.available })));

        return H.store.transact((d) => {
          const cust = d.customers.find((x) => x.id === c.id);
          const items = checked.map((l) => {
            const p = d.products.find((x) => x.id === l.productId);
            const s = p.stock[branch];
            if (s.qty - s.reserved < l.qty) H.svc.fail('تغيّر توفر بعض القطع. يرجى المحاولة مرة أخرى.', 'stock');
            s.reserved += l.qty;
            return { productId: p.id, name: p.name, partNumber: p.partNumber, brand: p.brand, imageKey: p.imageKey, imageUrl: p.imageUrl, unitPrice: H.pricing.unitPrice(p, cust), qty: l.qty };
          });
          const t = H.pricing.totals(items);
          const seq = ++d.seq.order;
          const now = H.svc.now();
          const order = {
            id: 'O' + seq,
            number: 'HK-' + new Date().getFullYear().toString().slice(2) + String(seq).padStart(5, '0'),
            customerId: c.id, branch, items,
            subtotal: t.subtotal, vat: t.vat, total: t.total, itemsCount: t.itemsCount, totalQty: t.totalQty,
            notes: String(notes || '').trim().slice(0, 500),
            status: 'received', adminNote: '', rejectReason: '',
            createdAt: now, updatedAt: now, deliveredAt: null,
            history: [{ status: 'received', at: now, by: cust.contact, note: '' }],
            clientKey: clientKey || null,
            creditWarning: outstanding(d, c.id) + t.total > cust.creditLimit,
            isDemo: true,
          };
          d.orders.push(order);
          d.carts[c.id] = [];
          return summary(order, d);
        });
      }, { min: 700 });
    },

    listMine(scope) {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        const st = H.store.get();
        return st.orders
          .filter((o) => o.customerId === c.id)
          .filter((o) => (scope === 'current' ? S()[o.status].open : scope === 'history' ? !S()[o.status].open : true))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map((o) => summary(o, st));
      });
    },

    getMine(id) {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        const o = H.store.get().orders.find((x) => x.id === id);
        // same message whether it doesn't exist or belongs to someone else
        if (!o || o.customerId !== c.id) H.svc.fail('الطلب غير موجود.', 'not_found');
        const copy = H.svc.clone(o);
        delete copy.creditWarning; delete copy.clientKey;
        return copy;
      });
    },

    myStats() {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        const mine = H.store.get().orders.filter((o) => o.customerId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        return {
          current: mine.filter((o) => S()[o.status].open).length,
          history: mine.filter((o) => !S()[o.status].open).length,
          preparing: mine.filter((o) => ['approved', 'preparing'].includes(o.status)).length,
          ready: mine.filter((o) => o.status === 'ready').length,
          last: mine[0] ? { id: mine[0].id, number: mine[0].number, status: mine[0].status, createdAt: mine[0].createdAt, total: mine[0].total } : null,
        };
      }, { min: 150 });
    },

    cancelMine(id) {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        return H.store.transact((d) => {
          const o = d.orders.find((x) => x.id === id && x.customerId === c.id);
          if (!o) H.svc.fail('الطلب غير موجود.', 'not_found');
          if (!H.meta.customerCancellable.includes(o.status)) H.svc.fail('لا يمكن إلغاء الطلب بعد اعتماده. يرجى التواصل مع المبيعات.', 'conflict');
          releaseReservation(d, o);
          o.status = 'cancelled';
          o.updatedAt = H.svc.now();
          o.history.push({ status: 'cancelled', at: o.updatedAt, by: c.contact, note: 'تم الإلغاء بواسطة العميل' });
          return true;
        });
      });
    },

    /** Add the items of a previous order back to the cart (skips unavailable ones). */
    reorder(id) {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        const st = H.store.get();
        const o = st.orders.find((x) => x.id === id && x.customerId === c.id);
        if (!o) H.svc.fail('الطلب غير موجود.', 'not_found');
        const added = []; const skipped = [];
        H.store.transact((d) => {
          const cart = (d.carts[c.id] = d.carts[c.id] || []);
          o.items.forEach((it) => {
            const p = d.products.find((x) => x.id === it.productId && x.active);
            const max = p ? Math.max(0, ...c.allowedBranches.map((b) => H.products.available(p, b))) : 0;
            const line = cart.find((l) => l.productId === it.productId);
            const have = line ? line.qty : 0;
            const q = Math.min(it.qty, max - have);
            if (!p || q <= 0) { skipped.push(it.name); return; }
            if (line) line.qty += q; else cart.push({ productId: it.productId, qty: q, addedAt: H.svc.now() });
            added.push(it.name);
          });
        });
        return { added, skipped };
      });
    },

    // ---------------- admin ----------------
    adminList(f = {}) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        const st = H.store.get();
        const q = H.svc.norm(f.q);
        let list = st.orders.filter((o) => {
          if (f.status && f.status !== 'open' && o.status !== f.status) return false;
          if (f.status === 'open' && !S()[o.status].open) return false;
          if (f.branch && o.branch !== f.branch) return false;
          if (f.customerId && o.customerId !== f.customerId) return false;
          if (!matchesRange(o, f)) return false;
          if (q) {
            const c = st.customers.find((x) => x.id === o.customerId) || {};
            const hay = H.svc.norm([o.number, c.company, c.customerNo, c.contact].join(' '));
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        const sort = f.sort || 'newest';
        list.sort((a, b) => (sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : sort === 'total' ? b.total - a.total : b.createdAt.localeCompare(a.createdAt)));
        const pageSize = f.pageSize || 12;
        const pages = Math.max(1, Math.ceil(list.length / pageSize));
        const page = Math.min(Math.max(1, f.page || 1), pages);
        return {
          items: list.slice((page - 1) * pageSize, page * pageSize).map((o) => summary(o, st)),
          total: list.length, page, pages,
          sum: H.pricing.round2(list.reduce((s, o) => s + o.total, 0)),
          all: f.all ? list.map((o) => summary(o, st)) : undefined,
        };
      });
    },

    statusCounts() {
      const st = H.store.get();
      const counts = Object.fromEntries(Object.keys(S()).map((k) => [k, 0]));
      st.orders.forEach((o) => { counts[o.status] += 1; });
      counts.open = st.orders.filter((o) => S()[o.status].open).length;
      counts.all = st.orders.length;
      return counts;
    },

    adminGet(id) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        const st = H.store.get();
        const o = st.orders.find((x) => x.id === id);
        if (!o) H.svc.fail('الطلب غير موجود.', 'not_found');
        const c = st.customers.find((x) => x.id === o.customerId);
        const stockNow = o.items.map((it) => {
          const p = st.products.find((x) => x.id === it.productId);
          return { productId: it.productId, onHand: p ? p.stock[o.branch].qty : 0, available: p ? H.products.available(p, o.branch) : 0 };
        });
        return {
          order: H.svc.clone(o),
          customer: c ? { id: c.id, company: c.company, contact: c.contact, phone: c.phone, city: c.city, customerNo: c.customerNo, creditLimit: c.creditLimit, paymentTermsDays: c.paymentTermsDays } : null,
          outstanding: c ? outstanding(st, c.id) : 0,
          stockNow,
        };
      });
    },

    /** Move an order along the workflow (validated against allowed transitions). */
    setStatus(id, status, note) {
      return H.svc.run(() => {
        const admin = H.svc.requireAdmin();
        return H.store.transact((d) => {
          const o = d.orders.find((x) => x.id === id);
          if (!o) H.svc.fail('الطلب غير موجود.', 'not_found');
          const from = S()[o.status];
          if (!from.next.includes(status)) H.svc.fail(`لا يمكن تغيير الحالة من «${from.label}» إلى «${S()[status].label}».`, 'conflict');
          const text = String(note || '').trim();
          if (status === 'rejected' && !text) H.svc.fail('يرجى كتابة سبب الرفض.', 'validation');
          if (status === 'rejected' || status === 'cancelled') releaseReservation(d, o);
          if (status === 'delivered') { deductStock(d, o); o.deliveredAt = H.svc.now(); }
          if (status === 'rejected') o.rejectReason = text;
          o.status = status;
          o.updatedAt = H.svc.now();
          o.history.push({ status, at: o.updatedAt, by: admin.name, note: text });
          return summary(o, d);
        });
      }, { min: 350 });
    },

    setAdminNote(id, note) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        return H.store.transact((d) => {
          const o = d.orders.find((x) => x.id === id);
          if (!o) H.svc.fail('الطلب غير موجود.', 'not_found');
          o.adminNote = String(note || '').trim().slice(0, 500);
          o.updatedAt = H.svc.now();
          return true;
        });
      });
    },
  };
})();
