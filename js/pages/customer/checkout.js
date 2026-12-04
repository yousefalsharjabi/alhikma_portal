/** Checkout: choose branch → review availability → notes → password confirmation → order placed. */
window.H = window.H || {};
H.pages = H.pages || {};

H.pages.checkout = async function ({ view, user, isCurrent }) {
  const esc = H.esc;
  const clientKey = H.uid(); // protects against double submission
  let cart; let branch = null; let checks = {}; // branch -> review lines

  view.innerHTML = `<div class="card">${H.ui.skeletonRows(5)}</div>`;
  try { cart = await H.cart.get(); } catch (ex) { view.innerHTML = H.ui.errorState(ex); return; }
  if (!isCurrent()) return;
  if (!cart.lines.length) {
    view.innerHTML = `<div class="card">${H.ui.empty({ icon: 'cart', title: 'السلة فارغة', text: 'أضف قطع الغيار إلى السلة أولاً ثم عُد لإتمام الطلب.', action: `<a class="btn btn-primary" href="#/catalog">تصفح قطع الغيار</a>` })}</div>`;
    return;
  }

  const allowed = user.allowedBranches;
  const results = await Promise.all(allowed.map((b) => H.orders.review(b)));
  allowed.forEach((b, i) => { checks[b] = results[i]; });
  if (!isCurrent()) return;
  // preselect the only branch or the one that can fulfil everything
  const okBranches = allowed.filter((b) => checks[b].every((l) => !l.problem));
  branch = allowed.length === 1 ? allowed[0] : okBranches.length === 1 ? okBranches[0] : null;

  const stepper = (cur) => `
    <div class="stepper">
      ${['السلة', 'الفرع والمراجعة', 'تأكيد كلمة المرور', 'تم الإرسال'].map((s, i) => `<div class="step ${i < cur ? 'done' : i === cur ? 'cur' : ''}"><span class="step-n">${i < cur ? H.icon('check', 16) : i + 1}</span><span class="step-label">${s}</span></div>`).join('')}
    </div>`;

  function render() {
    const lines = branch ? checks[branch] : null;
    const problems = lines ? lines.filter((l) => l.problem) : [];
    const byPid = lines ? Object.fromEntries(lines.map((l) => [l.productId, l])) : {};
    view.innerHTML = `
      <nav class="crumbs"><a href="#/cart">السلة</a>${H.icon('chevronLeft', 14)}<span>مراجعة الطلب</span></nav>
      ${stepper(1)}
      <div class="two-col">
        <div class="stack">
          <div class="card">
            <div class="card-head"><h3>${H.icon('store', 18)}اختر الفرع الذي سيتم تنفيذ الطلب منه</h3></div>
            <div class="card-body">
              <div class="branch-pick">
                ${H.meta.branches.map((b) => {
                  const ok = allowed.includes(b.id);
                  const pr = ok ? checks[b.id].filter((l) => l.problem).length : 0;
                  return `<label class="bopt ${branch === b.id ? 'sel' : ''} ${ok ? '' : 'disabled'}">
                    <input type="radio" name="branch" value="${b.id}" ${branch === b.id ? 'checked' : ''} ${ok ? '' : 'disabled'}>
                    <span class="bopt-ic">${H.icon('warehouse', 24)}</span>
                    <span><b>${esc(b.name)}</b><small>${esc(b.address)}</small><small>${esc(b.hours)}</small>
                      <span class="bopt-status" style="color:${!ok ? 'var(--muted)' : pr ? 'var(--warn)' : 'var(--success)'}">${H.icon(!ok ? 'ban' : pr ? 'alert' : 'done', 15)}${!ok ? 'غير متاح لحسابك' : pr ? `${pr} من القطع غير متوفرة بالكمية المطلوبة` : 'جميع القطع متوفرة'}</span>
                    </span>
                    <span class="bopt-check">${H.icon('check', 14)}</span>
                  </label>`;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-head"><h3>${H.icon('package', 18)}مراجعة القطع والكميات</h3><a class="link" href="#/cart">${H.icon('edit', 16)}تعديل السلة</a></div>
            ${problems.length ? `<div style="padding:16px 22px 0"><div class="notice danger">${H.icon('alert', 20)}<div><b>بعض القطع غير متوفرة في ${esc(H.orders.branchName(branch))}</b>عدّل الكمية من السلة، أو اختر الفرع الآخر إن كانت متوفرة فيه.</div></div></div>` : ''}
            <div class="card-body table-wrap">
              <table class="review-table">
                <tbody>
                  ${cart.lines.map((l) => {
                    const c = byPid[l.productId];
                    return `<tr class="${c && c.problem ? 'problem' : ''}">
                      <td><div class="ri">${H.ui.img(l)}<div><b>${esc(l.name)}</b><div><span class="pn">${esc(l.partNumber)}</span></div>${c && c.problem ? `<div class="row-problem">${H.icon('alert', 14)}${esc(c.problem)}</div>` : ''}</div></div></td>
                      <td class="num" style="white-space:nowrap">${H.fmt.num(l.qty)} × ${H.fmt.money(l.unitPrice)}</td>
                      <td class="num strong" style="white-space:nowrap">${H.fmt.money(l.lineTotal)}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <div class="card-head"><h3>${H.icon('note', 18)}ملاحظات إضافية <small>(اختياري)</small></h3></div>
            <div class="card-body"><textarea class="textarea" id="co-notes" maxlength="500" placeholder="مثال: اسم المندوب المستلم، أو وقت الاستلام المفضل…"></textarea></div>
          </div>
        </div>

        <aside class="card card-pad summary">
          <h3 style="font-size:18px;margin-bottom:16px">ملخص الطلب</h3>
          <div class="sum-rows">
            <div class="sum-row"><span>الفرع المختار</span><b>${branch ? esc(H.orders.branchName(branch)) : '<span style="color:var(--warn)">لم يتم الاختيار</span>'}</b></div>
            <div class="sum-row"><span>عدد المنتجات</span><b>${cart.itemsCount}</b></div>
            <div class="sum-row"><span>إجمالي الكميات</span><b>${H.fmt.num(cart.totalQty)}</b></div>
            <div class="sum-row"><span>المجموع قبل الضريبة</span><b>${H.fmt.money(cart.subtotal)}</b></div>
            <div class="sum-row"><span>ضريبة القيمة المضافة 15%</span><b>${H.fmt.money(cart.vat)}</b></div>
          </div>
          <div class="sum-total"><span>إجمالي القيمة</span><span class="v">${H.fmt.money(cart.total)}</span></div>
          <button class="btn btn-primary btn-lg btn-block" style="margin-top:18px" data-confirm ${!branch || problems.length ? 'disabled' : ''}>${H.icon('lock', 20)}<span>تأكيد الطلب</span></button>
          <p class="sum-note">${H.icon('shield', 16)}<span>${!branch ? 'اختر الفرع للمتابعة.' : problems.length ? 'عدّل القطع غير المتوفرة للمتابعة.' : 'سيُطلب منك إدخال كلمة المرور لتأكيد إرسال الطلب.'}</span></p>
          <p class="sum-note">${H.icon('info', 16)}<span>طلب تجريبي للعرض — لن يتم تنفيذ أي عملية بيع فعلية.</span></p>
        </aside>
      </div>`;
  }

  render();

  view.addEventListener('change', (e) => {
    if (e.target.name === 'branch') {
      const notes = view.querySelector('#co-notes').value;
      branch = e.target.value; render();
      view.querySelector('#co-notes').value = notes;
    }
  });

  H.on(view, 'click', '[data-confirm]', () => openPasswordStep());

  function openPasswordStep() {
    const notes = view.querySelector('#co-notes').value;
    H.ui.modal({
      title: 'تأكيد إرسال الطلب', icon: 'lock', size: 'sm',
      subtitle: 'لحماية حسابك، أدخل كلمة المرور الخاصة بك لتأكيد إرسال الطلب.',
      body: `
        <div class="pw-confirm-summary">
          <div><small>الفرع</small><b>${esc(H.orders.branchName(branch))}</b></div>
          <div><small>المنتجات</small><b>${cart.itemsCount} (${H.fmt.num(cart.totalQty)} قطعة)</b></div>
          <div><small>الإجمالي</small><b>${H.fmt.money(cart.total)}</b></div>
        </div>
        <form class="field" onsubmit="return false">
          <label for="pw-c">كلمة المرور</label>
          <div class="input-icon">${H.icon('lock', 20)}<input id="pw-c" class="input" type="password" name="password" autocomplete="current-password" dir="ltr" style="text-align:right" autofocus>
          <button type="button" class="reveal" data-reveal aria-label="إظهار">${H.icon('eye', 20)}</button></div>
        </form>`,
      actions: [
        { label: 'رجوع', kind: 'ghost', value: null },
        { label: 'تأكيد وإرسال الطلب', kind: 'primary', icon: 'send', onClick: (m, btn) => submit(m, btn, notes) },
      ],
      onOpen(m) {
        const input = m.querySelector('#pw-c');
        m.querySelector('[data-reveal]').onclick = (e) => { input.type = input.type === 'password' ? 'text' : 'password'; e.currentTarget.innerHTML = H.icon(input.type === 'password' ? 'eye' : 'eyeOff', 20); };
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') m.querySelector('.modal-foot .btn-primary').click(); });
      },
    });
  }

  async function submit(m, btn, notes) {
    const input = m.querySelector('#pw-c');
    const form = m.querySelector('form');
    if (!input.value) { H.ui.showFieldErrors(form, { password: 'يرجى إدخال كلمة المرور' }); return false; }
    const restore = H.ui.busy(btn, 'جارٍ إرسال الطلب…');
    try {
      const order = await H.orders.place({ branch, notes, password: input.value, clientKey });
      H.shell.refreshBadges();
      success(order);
      return true;
    } catch (ex) {
      restore();
      if (ex.code === 'invalid_password' || ex.code === 'validation') { H.ui.showFieldErrors(form, { password: ex.message }); input.select(); return false; }
      if (ex.code === 'stock') {
        H.ui.toast(ex.message, 'error');
        const res = await Promise.all(allowed.map((b) => H.orders.review(b)));
        allowed.forEach((b, i) => { checks[b] = res[i]; });
        cart = await H.cart.get(); render();
        return true;
      }
      H.ui.toast(ex.message, 'error');
      return false;
    }
  }

  function success(order) {
    view.innerHTML = `
      ${stepper(4)}
      <div class="card">
        <div class="success-hero">
          <div class="success-ic">${H.icon('check', 46)}</div>
          <h1>تم إرسال طلبك بنجاح</h1>
          <p class="muted">تم استلام طلبك وسيقوم فريق المبيعات بمراجعته. يمكنك متابعة حالته في أي وقت.</p>
          <div class="order-no"><small>رقم الطلب</small><span class="ltr">${esc(order.number)}</span></div>
          <p class="muted" style="font-size:13px">طلب تجريبي — ليس طلباً تجارياً فعلياً</p>
          <div class="kv kv-4" style="max-width:720px;margin:24px auto 0;text-align:start">
            <div><small>الفرع</small><b>${esc(H.orders.branchName(order.branch))}</b></div>
            <div><small>عدد المنتجات</small><b>${order.itemsCount}</b></div>
            <div><small>إجمالي الكميات</small><b>${H.fmt.num(order.totalQty)}</b></div>
            <div><small>الإجمالي</small><b>${H.fmt.money(order.total)}</b></div>
          </div>
          <div style="display:flex;gap:10px;justify-content:center;margin-top:26px;flex-wrap:wrap">
            <a class="btn btn-primary" href="#/order/${order.id}">${H.icon('eye', 18)}<span>متابعة الطلب</span></a>
            <a class="btn btn-ghost" href="#/catalog">${H.icon('grid', 18)}<span>متابعة التسوق</span></a>
          </div>
        </div>
      </div>`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};
