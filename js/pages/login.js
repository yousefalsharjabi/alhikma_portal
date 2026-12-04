/** Login page (shared by customers and admins — role decides the destination). */
window.H = window.H || {};
H.pages = H.pages || {};

H.pages.login = function ({ view }) {
  const demo = [
    { u: 'customer1', p: '123456', label: 'عميل تجريبي', sub: 'مؤسسة النخبة', icon: 'store', tone: 'tone-info' },
    { u: 'customer2', p: '123456', label: 'عميل تجريبي 2', sub: 'شركة الطريق السريع', icon: 'store', tone: 'tone-teal' },
    { u: 'admin', p: 'admin123', label: 'مدير النظام', sub: 'لوحة التحكم', icon: 'shield', tone: 'tone-violet' },
    { u: 'customer10', p: '123456', label: 'حساب موقوف', sub: 'لتجربة منع الدخول', icon: 'ban', tone: 'tone-muted' },
  ];

  view.innerHTML = `
    <div class="login">
      <section class="login-brand">
        <div></div>
        <div>
          <img class="login-logo" src="assets/logo-full.png" alt="شركة الحكمة العربية لقطع الغيار">
          <div class="login-tagline">
            <h2>منصة الطلبات الإلكترونية للعملاء المعتمدين</h2>
            <p>تصفّح قطع الغيار بالجملة، واطّلع على الأسعار الخاصة بك والتوفر في فرعي جدة والرياض، وأرسل طلبك خلال دقائق.</p>
          </div>
          <div class="login-feats">
            <div class="login-feat">${H.icon('search', 22)}بحث فوري برقم القطعة</div>
            <div class="login-feat">${H.icon('warehouse', 22)}مخزون جدة والرياض</div>
            <div class="login-feat">${H.icon('clock', 22)}متابعة لحظية للطلبات</div>
          </div>
        </div>
        <p class="login-foot">© ${new Date().getFullYear()} شركة الحكمة العربية لقطع الغيار · البيع بالجملة للعملاء المعتمدين</p>
      </section>

      <section class="login-form-side">
        <div class="login-card">
          <div class="login-mobile-logo"><img src="assets/logo-full.png" alt="شركة الحكمة العربية لقطع الغيار"></div>
          <span class="demo-pill">${H.icon('info', 14)} نسخة تجريبية للعرض</span>
          <h1>مرحباً بك في منصة عملاء الحكمة العربية</h1>
          <p>سجّل الدخول باستخدام بيانات الحساب التي زوّدتك بها إدارة الشركة.</p>
          <form novalidate>
            <div class="login-err" hidden role="alert">${H.icon('alert', 20)}<span></span></div>
            <div class="field">
              <label for="lg-user">اسم المستخدم</label>
              <div class="input-icon">${H.icon('user', 20)}<input id="lg-user" class="input" name="username" autocomplete="username" dir="ltr" style="text-align:right" placeholder="مثال: customer1" required></div>
            </div>
            <div class="field">
              <label for="lg-pass">كلمة المرور</label>
              <div class="input-icon">${H.icon('lock', 20)}
                <input id="lg-pass" class="input" type="password" name="password" autocomplete="current-password" dir="ltr" style="text-align:right" placeholder="••••••" required>
                <button type="button" class="reveal" aria-label="إظهار كلمة المرور" data-reveal>${H.icon('eye', 20)}</button>
              </div>
            </div>
            <button class="btn btn-primary btn-lg btn-block" type="submit">${H.icon('lock', 20)}<span>تسجيل الدخول</span></button>
            <p class="muted" style="font-size:13px;text-align:center">لا يمكن إنشاء حساب ذاتياً — الحسابات تُنشأ من إدارة الشركة فقط.</p>
          </form>

          <div class="demo-accounts">
            <h4>${H.icon('sparkle', 16)} حسابات تجريبية — اضغط للتعبئة</h4>
            <div class="demo-acc">
              ${demo.map((d, i) => `<button type="button" data-demo="${i}"><span class="da-ic ${d.tone}">${H.icon(d.icon, 18)}</span><span><b>${d.label}</b><small>${d.u} / ${d.p}</small></span></button>`).join('')}
            </div>
          </div>
        </div>
      </section>
    </div>`;

  const form = view.querySelector('form');
  const err = view.querySelector('.login-err');
  const pass = form.querySelector('[name=password]');
  const user = form.querySelector('[name=username]');

  view.querySelector('[data-reveal]').onclick = (e) => {
    const show = pass.type === 'password';
    pass.type = show ? 'text' : 'password';
    e.currentTarget.innerHTML = H.icon(show ? 'eyeOff' : 'eye', 20);
    e.currentTarget.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
  };

  H.on(view, 'click', '[data-demo]', (e, b) => {
    const d = demo[Number(b.dataset.demo)];
    user.value = d.u; pass.value = d.p; err.hidden = true;
    form.querySelector('[type=submit]').focus();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true;
    const restore = H.ui.busy(form.querySelector('[type=submit]'), 'جارٍ التحقق…');
    try {
      const u = await H.auth.login(user.value, pass.value);
      H.ui.toast(u.role === 'admin' ? `مرحباً ${u.name}` : `أهلاً بك، ${u.name}`, 'success', { title: 'تم تسجيل الدخول' });
      H.router.go(H.router.home(u));
    } catch (ex) {
      restore();
      err.querySelector('span').textContent = ex.message;
      err.hidden = false;
      err.style.animation = 'none'; void err.offsetWidth; err.style.animation = '';
      if (ex.code === 'invalid') { pass.select(); }
    }
  });
  setTimeout(() => user.focus(), 50);
};
