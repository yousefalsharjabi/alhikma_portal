/**
 * Customers (admin) and credit-sale accounts (invoices, payments, balance).
 * An invoice is issued when an order is delivered; payments are allocated to
 * the oldest invoices first (FIFO) to derive each invoice's status.
 */
window.H = window.H || {};

H.customers = (function () {
  const DAY = 86400000;

  function account(st, c) {
    const delivered = st.orders
      .filter((o) => o.customerId === c.id && o.status === 'delivered')
      .sort((a, b) => a.deliveredAt.localeCompare(b.deliveredAt));
    const payments = st.payments.filter((p) => p.customerId === c.id).sort((a, b) => b.date.localeCompare(a.date));
    let pool = payments.reduce((s, p) => s + p.amount, 0);
    const now = Date.now();
    const invoices = delivered.map((o) => {
      const due = new Date(Date.parse(o.deliveredAt) + c.paymentTermsDays * DAY).toISOString();
      const paid = H.pricing.round2(Math.min(pool, o.total));
      pool = H.pricing.round2(pool - paid);
      const remaining = H.pricing.round2(o.total - paid);
      const status = remaining <= 0.009 ? 'paid' : Date.parse(due) < now ? 'overdue' : paid > 0 ? 'partial' : 'due';
      return {
        no: 'INV-' + o.number.slice(3), orderId: o.id, orderNumber: o.number, branch: o.branch,
        date: o.deliveredAt, dueDate: due, amount: o.total, subtotal: o.subtotal, vat: o.vat, paid, remaining, status,
      };
    }).reverse();
    const totalPurchases = H.pricing.round2(delivered.reduce((s, o) => s + o.total, 0));
    const totalPaid = H.pricing.round2(payments.reduce((s, p) => s + p.amount, 0));
    const balance = H.pricing.round2(totalPurchases - totalPaid);
    const overdue = H.pricing.round2(invoices.filter((i) => i.status === 'overdue').reduce((s, i) => s + i.remaining, 0));
    const openValue = H.pricing.round2(st.orders.filter((o) => o.customerId === c.id && H.meta.statuses[o.status].open).reduce((s, o) => s + o.total, 0));
    const nextDue = invoices.filter((i) => i.remaining > 0).map((i) => i.dueDate).sort()[0] || null;
    return {
      totalPurchases, totalPaid, balance, overdue, openValue, nextDue,
      creditLimit: c.creditLimit, paymentTermsDays: c.paymentTermsDays,
      creditAvailable: H.pricing.round2(c.creditLimit - balance - openValue),
      invoices, payments,
    };
  }

  function publicCustomer(c) {
    const { password, ...rest } = c; // never expose passwords to the UI
    return H.svc.clone(rest);
  }

  function validate(d, st) {
    const errors = {};
    if (!String(d.company || '').trim()) errors.company = 'اسم المنشأة مطلوب';
    if (!String(d.contact || '').trim()) errors.contact = 'اسم المسؤول مطلوب';
    if (!/^05\d{8}$/.test(String(d.phone || '').replace(/\s/g, ''))) errors.phone = 'رقم جوال سعودي غير صحيح (05XXXXXXXX)';
    const u = String(d.username || '').trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) errors.username = 'اسم المستخدم: 3 أحرف إنجليزية أو أرقام على الأقل';
    else if (st.customers.concat(st.admins).some((x) => x.username.toLowerCase() === u && x.id !== d.id)) errors.username = 'اسم المستخدم مستخدم مسبقاً';
    if (!d.id || d.password) { if (String(d.password || '').length < 6) errors.password = 'كلمة المرور 6 أحرف على الأقل'; }
    if (!(Number(d.discountPct) >= 0 && Number(d.discountPct) <= 50)) errors.discountPct = 'نسبة بين 0 و 50';
    if (!(Number(d.creditLimit) >= 0)) errors.creditLimit = 'قيمة غير صحيحة';
    if (!(H.svc.int(d.paymentTermsDays) >= 0)) errors.paymentTermsDays = 'قيمة غير صحيحة';
    if (!d.allowedBranches || !d.allowedBranches.length) errors.allowedBranches = 'اختر فرعاً واحداً على الأقل';
    if (Object.keys(errors).length) H.svc.fail('يرجى تصحيح الحقول المظللة.', 'validation', errors);
  }

  return {
    list(f = {}) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        const st = H.store.get();
        const q = H.svc.norm(f.q);
        return st.customers
          .filter((c) => (f.status === 'active' ? c.active : f.status === 'inactive' ? !c.active : true))
          .filter((c) => !q || H.svc.norm([c.company, c.contact, c.customerNo, c.username, c.city, c.phone].join(' ')).includes(q))
          .map((c) => {
            const orders = st.orders.filter((o) => o.customerId === c.id);
            const acc = account(st, c);
            const last = orders.map((o) => o.createdAt).sort().pop() || null;
            return { ...publicCustomer(c), ordersCount: orders.length, openOrders: orders.filter((o) => H.meta.statuses[o.status].open).length, totalPurchases: acc.totalPurchases, balance: acc.balance, overdue: acc.overdue, lastOrderAt: last };
          })
          .sort((a, b) => a.customerNo.localeCompare(b.customerNo));
      });
    },

    get(id) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        const st = H.store.get();
        const c = st.customers.find((x) => x.id === id);
        if (!c) H.svc.fail('العميل غير موجود.', 'not_found');
        const orders = st.orders.filter((o) => o.customerId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        const special = Object.entries(c.specialPrices || {}).map(([pid, price]) => {
          const p = st.products.find((x) => x.id === pid);
          return p ? { productId: pid, name: p.name, partNumber: p.partNumber, brand: p.brand, listPrice: p.price, price } : null;
        }).filter(Boolean);
        return { customer: publicCustomer(c), account: account(st, c), orders: orders.map((o) => ({ id: o.id, number: o.number, status: o.status, branch: o.branch, createdAt: o.createdAt, total: o.total, itemsCount: o.itemsCount })), special };
      });
    },

    save(data) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        validate(data, H.store.get());
        return H.store.transact((d) => {
          const fields = {
            company: data.company.trim(), contact: data.contact.trim(), phone: data.phone.replace(/\s/g, ''),
            city: String(data.city || '').trim(), username: data.username.trim().toLowerCase(),
            discountPct: Number(data.discountPct) || 0, creditLimit: Number(data.creditLimit) || 0,
            paymentTermsDays: H.svc.int(data.paymentTermsDays) || 0,
            allowedBranches: data.allowedBranches, showAccount: !!data.showAccount, active: !!data.active,
          };
          if (data.password) fields.password = data.password;
          if (data.id) {
            const c = d.customers.find((x) => x.id === data.id);
            if (!c) H.svc.fail('العميل غير موجود.', 'not_found');
            Object.assign(c, fields);
            return publicCustomer(c);
          }
          const n = d.seq.customer++;
          const c = { id: 'C' + n, customerNo: String(n), specialPrices: {}, createdAt: H.svc.now(), ...fields };
          d.customers.push(c);
          return publicCustomer(c);
        });
      });
    },

    setActive(id, active) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        return H.store.transact((d) => { d.customers.find((x) => x.id === id).active = !!active; return true; });
      }, { min: 150 });
    },

    setSpecialPrice(customerId, productId, price) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        if (price != null && !(Number(price) > 0)) H.svc.fail('أدخل سعراً صحيحاً.', 'validation');
        return H.store.transact((d) => {
          const c = d.customers.find((x) => x.id === customerId);
          if (!d.products.some((p) => p.id === productId)) H.svc.fail('المنتج غير موجود.', 'not_found');
          c.specialPrices = c.specialPrices || {};
          if (price == null) delete c.specialPrices[productId]; else c.specialPrices[productId] = H.pricing.round2(price);
          return true;
        });
      }, { min: 150 });
    },

    recordPayment(customerId, { amount, method, ref, note }) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        if (!(Number(amount) > 0)) H.svc.fail('أدخل مبلغاً صحيحاً.', 'validation', { amount: 'مبلغ غير صحيح' });
        return H.store.transact((d) => {
          d.payments.push({ id: 'PY' + (++d.seq.payment), customerId, amount: H.pricing.round2(amount), date: H.svc.now(), method: method || 'تحويل بنكي', ref: String(ref || '').trim(), note: String(note || '').trim() });
          return true;
        });
      });
    },

    // ---------------- customer self-service ----------------
    me() {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        const st = H.store.get();
        const acc = account(st, c);
        const res = { customer: publicCustomer(c), invoices: acc.invoices.map((i) => ({ ...i })) };
        if (c.showAccount) {
          res.account = { totalPurchases: acc.totalPurchases, totalPaid: acc.totalPaid, balance: acc.balance, overdue: acc.overdue, nextDue: acc.nextDue, creditLimit: acc.creditLimit, creditAvailable: acc.creditAvailable, paymentTermsDays: acc.paymentTermsDays, payments: acc.payments };
        } else {
          // admin chose not to show balances → hide payment status per invoice too
          res.invoices.forEach((i) => { delete i.paid; delete i.remaining; i.status = 'hidden'; });
        }
        delete res.customer.specialPrices;
        return res;
      });
    },

    accountOf(st, c) { return account(st, c); },
  };
})();
