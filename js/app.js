/** Route table and application bootstrap. */
(function () {
  const P = H.pages;
  const r = H.router.add;

  r('/login', { guest: true, shell: 'guest', page: P.login, title: 'تسجيل الدخول' });

  // customer storefront
  r('/home', { role: 'customer', page: P.home, nav: 'home', title: 'الرئيسية' });
  r('/catalog', { role: 'customer', page: P.catalog, nav: 'catalog', title: 'قطع الغيار' });
  r('/product/:id', { role: 'customer', page: P.product, nav: 'catalog', title: 'تفاصيل القطعة' });
  r('/cart', { role: 'customer', page: P.cart, nav: 'cart', title: 'السلة' });
  r('/checkout', { role: 'customer', page: P.checkout, nav: 'cart', title: 'مراجعة الطلب' });
  r('/orders/current', { role: 'customer', page: P.orders, nav: 'current', scope: 'current', title: 'طلباتي الحالية' });
  r('/orders/history', { role: 'customer', page: P.orders, nav: 'history', scope: 'history', title: 'الطلبات السابقة' });
  r('/order/:id', { role: 'customer', page: P.orderDetail, nav: 'current', title: 'تفاصيل الطلب' });
  r('/invoices', { role: 'customer', page: P.invoices, nav: 'invoices', title: 'الفواتير' });
  r('/account', { role: 'customer', page: P.account, nav: 'account', title: 'حسابي' });

  // admin dashboard
  r('/admin', { role: 'admin', page: P.adminDashboard, nav: 'dashboard', title: 'لوحة التحكم' });
  r('/admin/orders', { role: 'admin', page: P.adminOrders, nav: 'orders', title: 'إدارة الطلبات' });
  r('/admin/order/:id', { role: 'admin', page: P.adminOrder, nav: 'orders', title: 'تفاصيل الطلب' });
  r('/admin/products', { role: 'admin', page: P.adminProducts, nav: 'products', title: 'المنتجات' });
  r('/admin/inventory', { role: 'admin', page: P.adminInventory, nav: 'inventory', title: 'المخزون' });
  r('/admin/pricing', { role: 'admin', page: P.adminPricing, nav: 'pricing', title: 'الأسعار' });
  r('/admin/customers', { role: 'admin', page: P.adminCustomers, nav: 'customers', title: 'العملاء' });
  r('/admin/customer/:id', { role: 'admin', page: P.adminCustomer, nav: 'customers', title: 'ملف العميل' });
  r('/admin/reports', { role: 'admin', page: P.adminReports, nav: 'reports', title: 'التقارير' });

  H.store.init();

  // Changes made in another tab (e.g. admin updates an order status while the
  // customer has the site open) → refresh badges and the current page, unless
  // the user is in the middle of something (open dialog / focused input).
  H.store.onChange((source) => {
    H.shell.refreshBadges();
    if (source !== 'remote') return;
    const busy = document.querySelector('.modal-wrap') || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
    if (busy) return;
    if (!H.auth.current()) { H.shell.reset(); H.router.go('/login'); return; }
    H.router.refresh();
  });

  H.router.resolve();
})();
