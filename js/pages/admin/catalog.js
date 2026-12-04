/** Admin: products (CRUD), inventory per branch, pricing & customer-specific prices. */
window.H = window.H || {};
H.pages = H.pages || {};

/* ------------------------------------------------------------------ product form */
H.productForm = function (product) {
  const esc = H.esc;
  const p = product || { name: '', partNumber: '', altPartNumbers: [], brand: '', category: '', imageKey: 'oil-filter', imageUrl: null, compat: [{ make: '', models: [], years: '' }], price: '', stock: { jeddah: { qty: 0, reserved: 0 }, riyadh: { qty: 0, reserved: 0 } }, description: '', active: true, isNew: true };
  const facets = H.products.facets(true);
  let imageKey = p.imageKey; let imageUrl = p.imageUrl;

  const compatRow = (c = {}) => `<div class="compat-row">
      <select class="select select-sm" data-c="make"><option value="">نوع السيارة</option>${[...H.meta.makes, 'متعدد'].map((m) => `<option ${c.make === m ? 'selected' : ''}>${m}</option>`).join('')}</select>
      <input class="input input-sm" data-c="models" placeholder="الموديلات (افصل بفاصلة)" value="${esc((c.models || []).join('، '))}">
      <input class="input input-sm" data-c="years" placeholder="سنوات الصنع" value="${esc(c.years || '')}">
      <button type="button" class="icon-btn sm danger" data-del-compat aria-label="حذف">${H.icon('trash', 16)}</button></div>`;

  return H.ui.modal({
    title: product ? 'تعديل المنتج' : 'إضافة منتج جديد', icon: product ? 'edit' : 'plus', size: 'lg',
    subtitle: product ? `<span class="ltr">${esc(p.partNumber)}</span>` : 'أدخل بيانات القطعة كما ستظهر للعملاء',
    body: `
      <form class="form-grid" novalidate onsubmit="return false">
        <div class="field span-2"><label>صورة المنتج</label>
          <div class="prod-form-img"><div class="preview"><img id="pf-prev" src="${H.productImage(p)}" alt=""></div>
            <div style="flex:1;min-width:0">
              <div class="img-picker">${H.partImageKeys.map((k) => `<button type="button" data-img="${k}" class="${!imageUrl && imageKey === k ? 'sel' : ''}" title="${k}"><img src="${H.partImage(k)}" alt=""></button>`).join('')}</div>
              <label class="btn btn-ghost btn-xs" style="margin-top:8px">${H.icon('upload', 14)}<span>رفع صورة من الجهاز</span><input type="file" accept="image/*" id="pf-file" hidden></label>
            </div></div></div>
        <div class="field"><label>اسم القطعة *</label><input class="input" name="name" value="${esc(p.name)}"></div>
        <div class="field"><label>التصنيف *</label><select class="select" name="category"><option value="">اختر التصنيف</option>${H.meta.categories.map((c) => `<option value="${c.id}" ${p.category === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
        <div class="field"><label>رقم القطعة (Part Number) *</label><input class="input" name="partNumber" dir="ltr" value="${esc(p.partNumber)}"></div>
        <div class="field"><label>الأرقام البديلة</label><input class="input" name="alt" dir="ltr" value="${esc(p.altPartNumbers.join(', '))}" placeholder="افصل بفاصلة"></div>
        <div class="field"><label>الشركة المصنعة *</label><input class="input" name="brand" list="pf-brands" value="${esc(p.brand)}"><datalist id="pf-brands">${facets.brands.map((b) => `<option value="${esc(b)}">`).join('')}</datalist></div>
        <div class="field"><label>سعر الجملة (ر.س) *</label><input class="input" name="price" type="number" min="0" step="0.01" dir="ltr" value="${p.price}"></div>
        ${H.meta.branches.map((b) => `<div class="field"><label>الكمية في ${b.name}</label><input class="input" name="stock_${b.id}" type="number" min="0" step="1" dir="ltr" value="${p.stock[b.id].qty}">${p.stock[b.id].reserved ? `<span class="hint">محجوز لطلبات مفتوحة: ${p.stock[b.id].reserved}</span>` : ''}</div>`).join('')}
        <div class="field span-2"><label>الوصف</label><textarea class="textarea" name="description" style="min-height:70px">${esc(p.description)}</textarea></div>
        <div class="field span-2"><label>التوافق مع السيارات</label><div class="compat-rows" id="pf-compat">${(p.compat.length ? p.compat : [{}]).map(compatRow).join('')}</div>
          <button type="button" class="link" data-add-compat style="margin-top:6px;font-size:14px">${H.icon('plus', 16)}إضافة توافق</button></div>
        <div class="span-2" style="display:flex;gap:24px;flex-wrap:wrap">
          <label class="switch"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}><span class="track"></span>ظاهر للعملاء</label>
          <label class="switch"><input type="checkbox" name="isNew" ${p.isNew ? 'checked' : ''}><span class="track"></span>وسم «جديد»</label>
        </div>
      </form>`,
    onOpen(m) {
      const prev = m.querySelector('#pf-prev');
      H.on(m, 'click', '[data-img]', (e, b) => {
        imageKey = b.dataset.img; imageUrl = null; prev.src = H.partImage(imageKey);
        m.querySelectorAll('[data-img]').forEach((x) => x.classList.toggle('sel', x === b));
      });
      m.querySelector('#pf-file').onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 600 * 1024) { H.ui.toast('حجم الصورة كبير — الحد الأقصى في النسخة التجريبية 600 كيلوبايت.', 'error'); return; }
        const r = new FileReader();
        r.onload = () => { imageUrl = r.result; prev.src = imageUrl; m.querySelectorAll('[data-img]').forEach((x) => x.classList.remove('sel')); };
        r.readAsDataURL(file);
      };
      H.on(m, 'click', '[data-add-compat]', () => m.querySelector('#pf-compat').insertAdjacentHTML('beforeend', compatRow()));
      H.on(m, 'click', '[data-del-compat]', (e, b) => { if (m.querySelectorAll('.compat-row').length > 1) b.parentElement.remove(); });
    },
    actions: [{ label: 'إلغاء', kind: 'ghost', value: null }, {
      label: product ? 'حفظ التعديلات' : 'إضافة المنتج', kind: 'primary', icon: 'check',
      onClick: async (m, btn) => {
        const form = m.querySelector('form');
        const d = H.ui.formData(form);
        const payload = {
          id: product && product.id, name: d.name, partNumber: d.partNumber, brand: d.brand, category: d.category, price: d.price,
          altPartNumbers: d.alt.split(/[,،]/), description: d.description, active: d.active, isNew: d.isNew, imageKey, imageUrl,
          stock: Object.fromEntries(H.meta.branches.map((b) => [b.id, d['stock_' + b.id]])),
          compat: [...m.querySelectorAll('.compat-row')].map((r) => ({
            make: r.querySelector('[data-c=make]').value,
            models: r.querySelector('[data-c=models]').value.split(/[,،]/).map((s) => s.trim()).filter(Boolean),
            years: r.querySelector('[data-c=years]').value.trim(),
          })),
        };
        const restore = H.ui.busy(btn, 'جارٍ الحفظ…');
        try { const saved = await H.products.save(payload); return saved; }
        catch (ex) { restore(); H.ui.toast(ex.message, 'error'); if (ex.details) H.ui.showFieldErrors(form, ex.details); return false; }
      },
    }],
  });
};

/* ------------------------------------------------------------------ products */
H.pages.adminProducts = async function ({ view, query, isCurrent }) {
  const esc = H.esc;
  H.shell.setTitle('إدارة المنتجات', 'إضافة وتعديل قطع الغيار وإظهارها أو إخفاؤها');
  const facets = H.products.facets(true);
  const f = { q: query.q || '', category: query.category || '', brand: query.brand || '', status: query.status || '', availability: query.availability || '', page: Number(query.page) || 1, sort: query.sort || 'name' };

  view.innerHTML = `
    <div class="page-head" style="margin-top:0">
      <div><p>إجمالي المنتجات: <b id="p-total">—</b></p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" data-export>${H.icon('download', 16)}<span>تصدير Excel</span></button>
        <button class="btn btn-primary" data-new>${H.icon('plus', 18)}<span>إضافة منتج</span></button>
      </div>
    </div>
    <div class="card">
      <div class="filters-bar">
        <div class="search-inline">${H.icon('search', 18)}<input class="input" type="search" id="p-q" placeholder="الاسم، رقم القطعة، الشركة…" value="${esc(f.q)}"></div>
        <select class="select" data-f="category"><option value="">كل التصنيفات</option>${facets.categories.map((c) => `<option value="${c.id}" ${f.category === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select>
        <select class="select" data-f="brand"><option value="">كل الشركات</option>${facets.brands.map((b) => `<option ${f.brand === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>
        <select class="select" data-f="status"><option value="">كل الحالات</option><option value="active" ${f.status === 'active' ? 'selected' : ''}>ظاهر</option><option value="hidden" ${f.status === 'hidden' ? 'selected' : ''}>مخفي</option></select>
        <select class="select" data-f="availability"><option value="">كل المخزون</option><option value="in" ${f.availability === 'in' ? 'selected' : ''}>متوفر</option><option value="low" ${f.availability === 'low' ? 'selected' : ''}>كمية محدودة</option><option value="out" ${f.availability === 'out' ? 'selected' : ''}>نافد</option></select>
      </div>
      <div id="p-list">${H.ui.skeletonRows(8)}</div>
    </div>`;
  const list = view.querySelector('#p-list');
  let reqId = 0;

  async function load() {
    const my = ++reqId;
    H.router.setQuery({ ...f, page: f.page > 1 ? f.page : '', sort: f.sort === 'name' ? '' : f.sort });
    list.style.opacity = '.55';
    const res = await H.products.adminList(f);
    if (my !== reqId || !isCurrent()) return;
    list.style.opacity = '';
    view.querySelector('#p-total').textContent = res.total;
    if (!res.items.length) { list.innerHTML = H.ui.empty({ icon: 'box', title: 'لا توجد منتجات مطابقة', action: '<button class="btn btn-primary" data-new>إضافة منتج</button>' }); return; }
    list.innerHTML = `<div class="table-wrap"><table class="table table-cards">
      <thead><tr><th>المنتج</th><th>التصنيف</th><th class="num">سعر الجملة</th>${H.meta.branches.map((b) => `<th class="num">${b.short} (متاح)</th>`).join('')}<th>ظاهر</th><th></th></tr></thead>
      <tbody>${res.items.map((p) => `<tr data-id="${p.id}">
        <td class="full"><div class="t-prod">${H.ui.img(p)}<div><b>${esc(p.name)}${p.isNew ? ' <span class="badge tone-info" style="height:20px;font-size:11px">جديد</span>' : ''}</b><small><span class="ltr">${esc(p.partNumber)}</span> · ${esc(p.brand)}</small></div></div></td>
        <td data-label="التصنيف">${esc((H.meta.categories.find((c) => c.id === p.category) || {}).name)}</td>
        <td class="num strong" data-label="السعر">${H.fmt.money(p.price)}</td>
        ${H.meta.branches.map((b) => { const a = p.available[b.id]; return `<td class="num" data-label="${b.short}"><span style="color:${a <= 0 ? 'var(--danger)' : a <= H.products.LOW_STOCK ? 'var(--warn)' : 'inherit'};font-weight:600">${H.fmt.num(a)}</span>${p.stock[b.id].reserved ? ` <small class="muted">(+${p.stock[b.id].reserved} محجوز)</small>` : ''}</td>`; }).join('')}
        <td data-label="ظاهر"><label class="switch"><input type="checkbox" data-toggle ${p.active ? 'checked' : ''}><span class="track"></span></label></td>
        <td><div class="row-actions"><button class="icon-btn sm" data-edit title="تعديل">${H.icon('edit', 18)}</button><button class="icon-btn sm danger" data-del title="حذف">${H.icon('trash', 18)}</button></div></td>
      </tr>`).join('')}</tbody></table></div><div style="padding:0 18px 18px">${H.ui.pagination(res.page, res.pages)}</div>`;
  }

  const qInput = view.querySelector('#p-q');
  qInput.addEventListener('input', H.debounce(() => { f.q = qInput.value.trim(); f.page = 1; load(); }, 250));
  H.on(view, 'change', '[data-f]', (e, s) => { f[s.dataset.f] = s.value; f.page = 1; load(); });
  H.on(view, 'click', '[data-page]', (e, b) => { f.page = Number(b.dataset.page); load(); });
  H.on(view, 'click', '[data-new]', async () => { const r = await H.productForm(null); if (r) { H.ui.toast(`تمت إضافة «${r.name}» وأصبح ظاهراً للعملاء`, 'success'); load(); } });
  H.on(view, 'click', '[data-edit]', async (e, b) => {
    const p = await H.products.adminGet(b.closest('tr').dataset.id);
    const r = await H.productForm(p);
    if (r) { H.ui.toast('تم حفظ التعديلات', 'success'); load(); }
  });
  H.on(view, 'change', '[data-toggle]', async (e, el) => {
    try { await H.products.setActive(el.closest('tr').dataset.id, el.checked); H.ui.toast(el.checked ? 'المنتج ظاهر للعملاء الآن' : 'تم إخفاء المنتج عن العملاء', 'info'); }
    catch (ex) { el.checked = !el.checked; H.ui.toast(ex.message, 'error'); }
  });
  H.on(view, 'click', '[data-del]', async (e, b) => {
    const tr = b.closest('tr'); const name = tr.querySelector('.t-prod b').textContent;
    if (!(await H.ui.confirm({ title: 'حذف المنتج', message: `هل تريد حذف «${esc(name)}» نهائياً من الكتالوج؟ تبقى الطلبات السابقة محفوظة.`, confirmLabel: 'حذف', kind: 'danger', icon: 'trash' }))) return;
    try { await H.products.remove(tr.dataset.id); H.ui.toast('تم حذف المنتج', 'success'); load(); } catch (ex) { H.ui.toast(ex.message, 'error'); }
  });
  H.on(view, 'click', '[data-export]', async () => {
    const res = await H.products.adminList({ ...f, page: 1, pageSize: 100000 });
    H.downloadCSV(`products-${H.fmt.isoDate(new Date())}.csv`,
      ['رقم القطعة', 'الأرقام البديلة', 'الاسم', 'الشركة المصنعة', 'التصنيف', 'سعر الجملة', ...H.meta.branches.flatMap((b) => [`${b.name} - المخزون`, `${b.name} - المحجوز`]), 'ظاهر'],
      res.items.map((p) => [p.partNumber, p.altPartNumbers.join(' | '), p.name, p.brand, (H.meta.categories.find((c) => c.id === p.category) || {}).name, p.price, ...H.meta.branches.flatMap((b) => [p.stock[b.id].qty, p.stock[b.id].reserved]), p.active ? 'نعم' : 'لا']));
    H.ui.toast(`تم تصدير ${res.items.length} منتج`, 'success');
  });
  await load();
};

/* ------------------------------------------------------------------ inventory */
H.pages.adminInventory = async function ({ view, query, isCurrent }) {
  const esc = H.esc;
  H.shell.setTitle('المخزون والفروع', 'كميات فرعي جدة والرياض — المحجوز للطلبات المفتوحة والمتبقي');
  const f = { q: query.q || '', availability: query.availability || '', category: query.category || '', page: 1, pageSize: 20, sort: 'stock' };
  view.innerHTML = `<div class="inv-cards" id="inv-sum">${'<div class="card shimmer" style="height:200px"></div>'.repeat(2)}</div>
    <div class="card" style="margin-top:18px">
      <div class="card-head"><h3>${H.icon('warehouse', 18)}تفاصيل المخزون</h3><small>عدّل الكمية مباشرة واضغط Enter أو انتقل للحقل التالي للحفظ</small></div>
      <div class="filters-bar">
        <div class="search-inline">${H.icon('search', 18)}<input class="input" type="search" id="i-q" placeholder="ابحث برقم القطعة أو الاسم…"></div>
        <select class="select" data-f="category"><option value="">كل التصنيفات</option>${H.meta.categories.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}</select>
        <select class="select" data-f="availability"><option value="">كل الحالات</option><option value="low">كمية محدودة</option><option value="out">نافد في أحد الفروع</option></select>
      </div>
      <div id="i-list">${H.ui.skeletonRows(8)}</div>
    </div>`;

  async function summary() {
    const s = await H.products.inventorySummary();
    if (!isCurrent()) return;
    view.querySelector('#inv-sum').innerHTML = s.map((b, i) => `
      <div class="card inv-card">
        <h3><span class="ic-wrap" style="background:${i ? '#e8ecf8' : ''};color:${H.charts.SERIES[i]}">${H.icon('warehouse', 20)}</span>${esc(b.branch.name)}<small class="muted" style="font-weight:500;font-size:13px;margin-inline-start:auto">قيمة المخزون ${H.fmt.compact(b.value)} ر.س</small></h3>
        <div class="inv-metrics">
          <div><small>الكمية الحالية</small><b>${H.fmt.num(b.qty)}</b></div>
          <div><small>المحجوزة للطلبات</small><b style="color:var(--violet)">${H.fmt.num(b.reserved)}</b></div>
          <div><small>المتبقية المتاحة</small><b style="color:var(--success)">${H.fmt.num(b.available)}</b></div>
        </div>
        <div class="meter"><i style="width:${(b.available / Math.max(1, b.qty)) * 100}%;background:${H.charts.SERIES[i]}"></i><i style="width:${(b.reserved / Math.max(1, b.qty)) * 100}%;background:#b9a7f0"></i></div>
        <div class="meter-legend"><span><i style="background:${H.charts.SERIES[i]}"></i>متاح</span><span><i style="background:#b9a7f0"></i>محجوز</span><span>${H.icon('box', 14)}${b.products} منتج</span><span style="color:var(--warn)">${H.icon('alert', 14)}محدود: ${b.low}</span><span style="color:var(--danger)">${H.icon('ban', 14)}نافد: ${b.out}</span></div>
      </div>`).join('');
  }

  async function load() {
    const list = view.querySelector('#i-list');
    const params = { ...f };
    if (f.availability === 'out') { delete params.availability; }
    let res = await H.products.adminList({ ...params, pageSize: 1000 });
    if (!isCurrent()) return;
    let items = res.items;
    if (f.availability === 'out') items = items.filter((p) => H.meta.branches.some((b) => p.available[b.id] <= 0));
    if (f.availability === 'low') items = items.filter((p) => H.meta.branches.some((b) => p.available[b.id] > 0 && p.available[b.id] <= H.products.LOW_STOCK));
    items.sort((a, b) => Math.min(...H.meta.branches.map((x) => a.available[x.id])) - Math.min(...H.meta.branches.map((x) => b.available[x.id])));
    if (!items.length) { list.innerHTML = H.ui.empty({ icon: 'warehouse', title: 'لا توجد منتجات مطابقة' }); return; }
    list.innerHTML = `<div class="table-wrap"><table class="table">
      <thead><tr><th rowspan="2">المنتج</th>${H.meta.branches.map((b) => `<th colspan="3" style="text-align:center;border-bottom:1px solid var(--line-2)">${b.name}</th>`).join('')}</tr>
      <tr>${H.meta.branches.map(() => '<th class="num">الكمية الحالية</th><th class="num">المحجوزة</th><th class="num">المتبقية</th>').join('')}</tr></thead>
      <tbody>${items.map((p) => `<tr data-id="${p.id}">
        <td><div class="t-prod">${H.ui.img(p)}<div><b>${esc(p.name)}</b><small><span class="ltr">${esc(p.partNumber)}</span> · ${esc(p.brand)}</small></div></div></td>
        ${H.meta.branches.map((b) => { const s = p.stock[b.id]; const a = s.qty - s.reserved; return `
          <td class="num"><input class="mini-input" type="number" min="${s.reserved}" value="${s.qty}" data-branch="${b.id}" data-orig="${s.qty}" aria-label="كمية ${b.name}"></td>
          <td class="num" style="color:var(--violet);font-weight:600">${H.fmt.num(s.reserved)}</td>
          <td class="num strong" data-avail="${b.id}" style="color:${a <= 0 ? 'var(--danger)' : a <= H.products.LOW_STOCK ? 'var(--warn)' : 'var(--success)'}">${H.fmt.num(a)}</td>`; }).join('')}
      </tr>`).join('')}</tbody></table></div>`;
  }

  async function save(input) {
    if (input.value === input.dataset.orig) return;
    const tr = input.closest('tr');
    try {
      const r = await H.products.setStock(tr.dataset.id, input.dataset.branch, input.value);
      input.dataset.orig = String(r.qty);
      input.classList.add('saved'); setTimeout(() => input.classList.remove('saved'), 1200);
      const cell = tr.querySelector(`[data-avail=${input.dataset.branch}]`);
      cell.textContent = H.fmt.num(r.available);
      cell.style.color = r.available <= 0 ? 'var(--danger)' : r.available <= H.products.LOW_STOCK ? 'var(--warn)' : 'var(--success)';
      H.ui.toast(`تم تحديث مخزون ${H.orders.branchName(input.dataset.branch)}`, 'success', { duration: 1800 });
      summary();
    } catch (ex) {
      input.classList.add('err'); setTimeout(() => input.classList.remove('err'), 1600);
      input.value = input.dataset.orig; H.ui.toast(ex.message, 'error');
    }
  }

  H.on(view, 'change', '.mini-input', (e, el) => save(el));
  H.on(view, 'keydown', '.mini-input', (e, el) => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
  const qInput = view.querySelector('#i-q');
  qInput.addEventListener('input', H.debounce(() => { f.q = qInput.value.trim(); load(); }, 250));
  H.on(view, 'change', '[data-f]', (e, s) => { f[s.dataset.f] = s.value; load(); });
  await Promise.all([summary(), load()]);
};

/* ------------------------------------------------------------------ pricing */
H.pages.adminPricing = async function ({ view, isCurrent }) {
  const esc = H.esc;
  H.shell.setTitle('إدارة الأسعار', 'أسعار الجملة العامة والأسعار الخاصة لكل عميل');
  const [customers, all] = await Promise.all([H.customers.list({}), H.products.adminList({ pageSize: 100000, sort: 'name' })]);
  if (!isCurrent()) return;
  const allProducts = all.items;
  const f = { q: '', category: '', page: 1, pageSize: 12 };
  let custId = customers[0] && customers[0].id;

  view.innerHTML = `
    <div class="notice info" style="margin-bottom:18px">${H.icon('shield', 20)}<div><b>قواعد التسعير</b>السعر الخاص للعميل له الأولوية، وإلا يُطبَّق سعر الجملة العام بعد خصم العميل العام. تُحسب جميع الأسعار عند تأكيد الطلب من بيانات النظام — لا يمكن للعميل تعديلها من المتصفح.</div></div>
    <div class="dash-grid" style="margin-top:0">
      <div class="card span-7">
        <div class="card-head"><h3>${H.icon('tag', 18)}أسعار الجملة العامة</h3><small>عدّل السعر واضغط Enter للحفظ</small></div>
        <div class="filters-bar">
          <div class="search-inline">${H.icon('search', 18)}<input class="input" type="search" id="pr-q" placeholder="ابحث عن منتج…"></div>
          <select class="select" id="pr-cat"><option value="">كل التصنيفات</option>${H.meta.categories.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}</select>
        </div>
        <div id="pr-list">${H.ui.skeletonRows(6)}</div>
      </div>
      <div class="card span-5">
        <div class="card-head"><h3>${H.icon('users', 18)}الأسعار الخاصة بالعملاء</h3></div>
        <div class="card-body stack" style="gap:14px">
          <div class="field"><label>العميل</label><select class="select" id="sp-cust">${customers.map((c) => `<option value="${c.id}">${esc(c.company)} (${c.customerNo})</option>`).join('')}</select></div>
          <div id="sp-box"></div>
        </div>
      </div>
    </div>`;

  async function loadPrices() {
    const box = view.querySelector('#pr-list');
    const res = await H.products.adminList(f);
    if (!isCurrent()) return;
    box.innerHTML = res.items.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>المنتج</th><th class="num">سعر الجملة (ر.س)</th></tr></thead>
      <tbody>${res.items.map((p) => `<tr data-id="${p.id}"><td><div class="t-prod">${H.ui.img(p)}<div><b>${esc(p.name)}</b><small><span class="ltr">${esc(p.partNumber)}</span> · ${esc(p.brand)}</small></div></div></td>
      <td class="num"><input class="mini-input" type="number" min="0.01" step="0.01" value="${p.price}" data-orig="${p.price}" data-price></td></tr>`).join('')}</tbody></table></div>
      <div style="padding:0 18px 18px">${H.ui.pagination(res.page, res.pages)}</div>` : H.ui.empty({ icon: 'tag', title: 'لا توجد منتجات' });
  }

  async function loadSpecial() {
    const box = view.querySelector('#sp-box');
    box.innerHTML = H.ui.skeletonRows(3);
    const d = await H.customers.get(custId);
    if (!isCurrent()) return;
    const c = d.customer;
    box.innerHTML = `
      <div class="kv"><div><small>الخصم العام</small><b>${c.discountPct}%</b></div><div><small>أسعار خاصة</small><b>${d.special.length}</b></div></div>
      ${d.special.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>المنتج</th><th class="num">العام</th><th class="num">الخاص</th><th></th></tr></thead><tbody>
        ${d.special.map((s) => `<tr><td><b style="font-size:13.5px">${esc(s.name)}</b><br><small class="muted ltr">${esc(s.partNumber)}</small></td><td class="num muted">${H.fmt.money(s.listPrice)}</td><td class="num strong" style="color:var(--success)">${H.fmt.money(s.price)}</td>
        <td><button class="icon-btn sm danger" data-rm-sp="${s.productId}" title="إزالة">${H.icon('trash', 16)}</button></td></tr>`).join('')}</tbody></table></div>`
        : '<p class="muted" style="font-size:14px">لا توجد أسعار خاصة لهذا العميل — يُطبَّق الخصم العام.</p>'}
      <form class="stack" style="gap:10px;border-top:1px solid var(--line-2);padding-top:14px" id="sp-form" onsubmit="return false">
        <b style="font-size:14px">إضافة / تعديل سعر خاص</b>
        <div class="field"><select class="select select-sm" name="productId">${allProducts.map((p) => `<option value="${p.id}">${esc(p.name)} — ${esc(p.partNumber)} (${H.fmt.moneyText(p.price)})</option>`).join('')}</select></div>
        <div style="display:flex;gap:8px"><div class="field" style="flex:1"><input class="input input-sm" name="price" type="number" min="0" step="0.01" placeholder="السعر الخاص (ر.س)" dir="ltr"></div>
        <button class="btn btn-primary btn-sm" data-add-sp>${H.icon('plus', 16)}<span>حفظ</span></button></div>
      </form>`;
  }

  H.on(view, 'change', '[data-price]', async (e, el) => {
    if (el.value === el.dataset.orig) return;
    try { const v = await H.products.setPrice(el.closest('tr').dataset.id, el.value); el.dataset.orig = String(v); el.classList.add('saved'); setTimeout(() => el.classList.remove('saved'), 1200); H.ui.toast('تم تحديث السعر — يظهر للعملاء فوراً', 'success', { duration: 2000 }); loadSpecial(); }
    catch (ex) { el.value = el.dataset.orig; el.classList.add('err'); setTimeout(() => el.classList.remove('err'), 1500); H.ui.toast(ex.message, 'error'); }
  });
  H.on(view, 'keydown', '[data-price]', (e, el) => { if (e.key === 'Enter') el.blur(); });
  view.querySelector('#pr-q').addEventListener('input', H.debounce((e) => { f.q = e.target.value.trim(); f.page = 1; loadPrices(); }, 250));
  view.querySelector('#pr-cat').onchange = (e) => { f.category = e.target.value; f.page = 1; loadPrices(); };
  H.on(view, 'click', '[data-page]', (e, b) => { f.page = Number(b.dataset.page); loadPrices(); });
  view.querySelector('#sp-cust').onchange = (e) => { custId = e.target.value; loadSpecial(); };
  H.on(view, 'click', '[data-add-sp]', async (e, b) => {
    const form = view.querySelector('#sp-form');
    const d = H.ui.formData(form);
    if (!(Number(d.price) > 0)) return H.ui.showFieldErrors(form, { price: 'أدخل سعراً صحيحاً' });
    const restore = H.ui.busy(b);
    try { await H.customers.setSpecialPrice(custId, d.productId, d.price); H.ui.toast('تم حفظ السعر الخاص — يظهر للعميل عند تسجيل الدخول', 'success'); loadSpecial(); }
    catch (ex) { restore(); H.ui.toast(ex.message, 'error'); }
  });
  H.on(view, 'click', '[data-rm-sp]', async (e, b) => {
    try { await H.customers.setSpecialPrice(custId, b.dataset.rmSp, null); H.ui.toast('تمت إزالة السعر الخاص', 'info'); loadSpecial(); } catch (ex) { H.ui.toast(ex.message, 'error'); }
  });
  await Promise.all([loadPrices(), loadSpecial()]);
};
