/** Authentication (demo): fixed accounts from mock data, session per tab. */
window.H = window.H || {};

H.auth = (function () {
  const attempts = {}; // username -> { count, until }
  const MAX_ATTEMPTS = 5;
  const LOCK_MS = 60 * 1000;

  function publicUser(role, u) {
    return role === 'admin'
      ? { role, id: u.id, name: u.name, title: u.title, username: u.username }
      : { role, id: u.id, name: u.contact, company: u.company, username: u.username, customerNo: u.customerNo, allowedBranches: u.allowedBranches.slice(), showAccount: !!u.showAccount };
  }

  return {
    login(username, password) {
      return H.svc.run(() => {
        const user = String(username || '').trim().toLowerCase();
        const pass = String(password || '');
        if (!user || !pass) H.svc.fail('يرجى إدخال اسم المستخدم وكلمة المرور.', 'validation');

        const a = attempts[user];
        if (a && a.until > Date.now()) {
          H.svc.fail(`تم إيقاف المحاولة مؤقتاً بسبب تكرار الأخطاء. حاول بعد ${Math.ceil((a.until - Date.now()) / 1000)} ثانية.`, 'locked');
        }

        const st = H.store.get();
        const admin = st.admins.find((x) => x.username.toLowerCase() === user);
        const cust = st.customers.find((x) => x.username.toLowerCase() === user);
        const acc = admin || cust;

        if (!acc || acc.password !== pass) {
          const rec = attempts[user] || { count: 0, until: 0 };
          rec.count += 1;
          if (rec.count >= MAX_ATTEMPTS) { rec.until = Date.now() + LOCK_MS; rec.count = 0; }
          attempts[user] = rec;
          H.svc.fail('اسم المستخدم أو كلمة المرور غير صحيحة.', 'invalid');
        }
        if (cust && !cust.active) H.svc.fail('تم إيقاف هذا الحساب. يرجى التواصل مع إدارة الشركة.', 'inactive');

        delete attempts[user];
        const role = admin ? 'admin' : 'customer';
        H.store.session.set({ role, id: acc.id, at: Date.now() });
        return publicUser(role, acc);
      }, { min: 500 });
    },

    logout() { H.store.session.clear(); },

    /** Synchronous: current user or null (re-validated against the store). */
    current() {
      const s = H.store.session.get();
      if (!s) return null;
      const st = H.store.get();
      if (s.role === 'admin') {
        const a = st.admins.find((x) => x.id === s.id);
        return a ? publicUser('admin', a) : null;
      }
      const c = st.customers.find((x) => x.id === s.id);
      if (!c || !c.active) return null;
      return publicUser('customer', c);
    },

    changeMyPassword(current, next) {
      return H.svc.run(() => {
        const c = H.svc.requireCustomer();
        if (c.password !== current) H.svc.fail('كلمة المرور الحالية غير صحيحة.', 'invalid');
        if (String(next || '').length < 6) H.svc.fail('يجب ألا تقل كلمة المرور الجديدة عن 6 أحرف.', 'validation');
        H.store.transact((d) => { d.customers.find((x) => x.id === c.id).password = next; });
        return true;
      });
    },
  };
})();
