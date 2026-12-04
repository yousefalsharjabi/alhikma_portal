/** Dashboard statistics and reports (admin). */
window.H = window.H || {};

H.stats = (function () {
  const counted = (o) => o.status !== 'rejected' && o.status !== 'cancelled';
  const monthKey = (iso) => iso.slice(0, 7);
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const monthLabel = (key) => MONTHS[Number(key.slice(5, 7)) - 1] + ' ' + key.slice(2, 4);

  function topProducts(orders, limit, dir = 'desc', st) {
    const agg = {};
    orders.filter(counted).forEach((o) => o.items.forEach((it) => {
      const a = (agg[it.productId] = agg[it.productId] || { productId: it.productId, name: it.name, partNumber: it.partNumber, brand: it.brand, imageKey: it.imageKey, qty: 0, revenue: 0, orders: 0 });
      a.qty += it.qty; a.revenue += it.unitPrice * it.qty; a.orders += 1;
    }));
    let list = Object.values(agg);
    if (dir === 'asc' && st) {
      // include active products that were never ordered in the period
      st.products.filter((p) => p.active && !agg[p.id]).forEach((p) => list.push({ productId: p.id, name: p.name, partNumber: p.partNumber, brand: p.brand, imageKey: p.imageKey, qty: 0, revenue: 0, orders: 0 }));
    }
    list.forEach((a) => { a.revenue = H.pricing.round2(a.revenue); });
    list.sort((a, b) => (dir === 'asc' ? a.qty - b.qty : b.qty - a.qty));
    return list.slice(0, limit);
  }

  return {
    dashboard() {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        const st = H.store.get();
        const orders = st.orders;
        const valid = orders.filter(counted);
        const counts = H.orders.statusCounts();

        // last 8 months revenue + order counts
        const now = new Date();
        const months = [];
        for (let i = 7; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          months.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
        }
        const byMonth = months.map((m) => {
          const os = valid.filter((o) => monthKey(o.createdAt) === m);
          return { key: m, label: monthLabel(m), revenue: H.pricing.round2(os.reduce((s, o) => s + o.total, 0)), orders: os.length };
        });

        const byBranch = H.meta.branches.map((b) => {
          const os = valid.filter((o) => o.branch === b.id);
          return { id: b.id, label: b.name, orders: os.length, revenue: H.pricing.round2(os.reduce((s, o) => s + o.total, 0)) };
        });

        const since = Date.now() - 90 * 86400000;
        const activity = st.customers.map((c) => {
          const os = valid.filter((o) => o.customerId === c.id && Date.parse(o.createdAt) >= since);
          return { id: c.id, label: c.company, orders: os.length, revenue: H.pricing.round2(os.reduce((s, o) => s + o.total, 0)) };
        }).filter((a) => a.orders > 0).sort((a, b) => b.revenue - a.revenue).slice(0, 6);

        const thisMonth = byMonth[byMonth.length - 1];
        const prevMonth = byMonth[byMonth.length - 2];

        return {
          kpis: {
            totalOrders: orders.length,
            newOrders: counts.received,
            reviewing: counts.reviewing,
            preparing: counts.approved + counts.preparing,
            ready: counts.ready,
            completed: counts.delivered,
            totalSales: H.pricing.round2(orders.filter((o) => o.status === 'delivered').reduce((s, o) => s + o.total, 0)),
            monthSales: thisMonth.revenue,
            monthDelta: prevMonth.revenue ? (thisMonth.revenue - prevMonth.revenue) / prevMonth.revenue : null,
            customers: st.customers.filter((c) => c.active).length,
            customersTotal: st.customers.length,
            products: st.products.filter((p) => p.active).length,
            productsTotal: st.products.length,
            lowStock: st.products.filter((p) => H.meta.branches.some((b) => { const a = H.products.available(p, b.id); return a > 0 && a <= H.products.LOW_STOCK; })).length,
          },
          byMonth, byBranch, activity, counts,
          top: topProducts(valid.filter((o) => Date.parse(o.createdAt) >= since), 6),
          recent: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((o) => ({
            id: o.id, number: o.number, status: o.status, branch: o.branch, total: o.total, createdAt: o.createdAt,
            customerName: (st.customers.find((c) => c.id === o.customerId) || {}).company,
          })),
        };
      });
    },

    /** Reports for a date range, grouped by day / month / year. */
    report({ from, to, groupBy = 'month', branch }) {
      return H.svc.run(() => {
        H.svc.requireAdmin();
        const st = H.store.get();
        const inRange = st.orders.filter((o) => {
          const d = o.createdAt.slice(0, 10);
          return (!from || d >= from) && (!to || d <= to) && (!branch || o.branch === branch);
        });
        const valid = inRange.filter(counted);
        const keyOf = (iso) => (groupBy === 'day' ? iso.slice(0, 10) : groupBy === 'year' ? iso.slice(0, 4) : iso.slice(0, 7));
        const periods = {};
        valid.forEach((o) => {
          const k = keyOf(o.createdAt);
          const p = (periods[k] = periods[k] || { key: k, orders: 0, qty: 0, subtotal: 0, vat: 0, total: 0, jeddah: 0, riyadh: 0 });
          p.orders += 1; p.qty += o.totalQty; p.subtotal += o.subtotal; p.vat += o.vat; p.total += o.total; p[o.branch] += o.total;
        });
        const rows = Object.values(periods).sort((a, b) => a.key.localeCompare(b.key)).map((p) => ({
          ...p, label: groupBy === 'month' ? monthLabel(p.key) : p.key,
          subtotal: H.pricing.round2(p.subtotal), vat: H.pricing.round2(p.vat), total: H.pricing.round2(p.total),
          jeddah: H.pricing.round2(p.jeddah), riyadh: H.pricing.round2(p.riyadh),
        }));
        const byCustomer = st.customers.map((c) => {
          const os = valid.filter((o) => o.customerId === c.id);
          return { id: c.id, customerNo: c.customerNo, company: c.company, orders: os.length, total: H.pricing.round2(os.reduce((s, o) => s + o.total, 0)) };
        }).filter((r) => r.orders).sort((a, b) => b.total - a.total);
        const byBranch = H.meta.branches.map((b) => {
          const os = valid.filter((o) => o.branch === b.id);
          return { id: b.id, label: b.name, orders: os.length, total: H.pricing.round2(os.reduce((s, o) => s + o.total, 0)) };
        });
        const statusMix = Object.keys(H.meta.statuses).map((s) => ({ status: s, count: inRange.filter((o) => o.status === s).length })).filter((x) => x.count);
        return {
          rows, byCustomer, byBranch, statusMix,
          top: topProducts(valid, 10),
          least: topProducts(valid, 10, 'asc', st),
          totals: {
            orders: valid.length, allOrders: inRange.length,
            total: H.pricing.round2(valid.reduce((s, o) => s + o.total, 0)),
            subtotal: H.pricing.round2(valid.reduce((s, o) => s + o.subtotal, 0)),
            vat: H.pricing.round2(valid.reduce((s, o) => s + o.vat, 0)),
            avg: valid.length ? H.pricing.round2(valid.reduce((s, o) => s + o.total, 0) / valid.length) : 0,
            qty: valid.reduce((s, o) => s + o.totalQty, 0),
          },
          log: inRange.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((o) => ({
            id: o.id, number: o.number, createdAt: o.createdAt, branch: o.branch, status: o.status, total: o.total, itemsCount: o.itemsCount,
            customerName: (st.customers.find((c) => c.id === o.customerId) || {}).company,
          })),
        };
      }, { min: 300 });
    },
  };
})();
